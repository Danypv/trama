"""Piloto VTEX: transforma lotes estructurados autorizados sin publicarlos.
No descubre endpoints ni elude restricciones; usa una lista explícita de URLs aprobadas.
"""
import argparse
import datetime as dt
import json
import time
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser
from zoneinfo import ZoneInfo
from .importar_catalogo import normalizar_lote, dominio, CONFIG

UA = "Trama-DE+Lab/0.2 (https://somosdemas.com/)"
MAX_BYTES = 5 * 1024 * 1024
MAX_PAGES = 10

def fuente_aprobada(config, marca):
    f = next((x for x in config["catalogos"] if x["marca"] == marca), None)
    a = (f or {}).get("piloto_vtex", {})
    if not f or f.get("importacion_autorizada") is not True or a.get("mercado_moneda_confirmados") != "CO/COP" or not a.get("permiso_ref"):
        raise ValueError("Fuente sin autorización y alcance CO/COP documentados")
    return f, a

def entero_cop(n):
    if isinstance(n, (int, float)) and not isinstance(n, bool) and 0 <= n < 10**9 and int(n) == n:
        return int(n)
    return None

def convertir(payloads, marca, config, fecha, hoy=None):
    f, a = fuente_aprobada(config, marca)
    rows = {}
    errores = {}
    total = 0
    duplicados = 0
    conflictos = set()
    for lote in payloads:
        productos = lote.get("products") if isinstance(lote, dict) else lote
        if not isinstance(productos, list):
            raise ValueError("Respuesta sin lista de productos")
        for p in productos:
            total += 1
            try:
                if p["brand"].casefold() != marca.casefold():
                    raise ValueError("marca distinta")
                ref = p["productReference"]
                if not isinstance(ref, str) or not ref.strip():
                    raise ValueError("referencia ausente")
                link = urljoin(f["url"], p["link"])
                if dominio(link) != dominio(f["url"]):
                    raise ValueError("enlace fuera de dominio")
                categorias = p["categories"]
                if not isinstance(categorias, list) or not categorias or not all(isinstance(c, str) for c in categorias):
                    raise ValueError("categoría ausente")
                categoria = max(categorias, key=lambda c: c.count("/")).strip("/")
                items = p["items"]
                if not isinstance(items, list) or not items:
                    raise ValueError("SKU ausente")
                for sku in items:
                    try:
                        sid = sku["itemId"]
                        if not isinstance(sid, (str, int)) or isinstance(sid, bool) or not str(sid).strip():
                            raise ValueError("id SKU inválido")
                        sellers = [s for s in sku.get("sellers", []) if s.get("sellerDefault") is True]
                        offer = sellers[0].get("commertialOffer", {}) if len(sellers) == 1 else {}
                        # No usar inventario como ventas ni precios de vendedores ambiguos.
                        disponible = offer.get("IsAvailable")
                        qty = offer.get("AvailableQuantity")
                        if disponible is not True and disponible is not False:
                            disponible = qty > 0 if isinstance(qty, int) and not isinstance(qty, bool) and qty >= 0 else None
                        price = entero_cop(offer.get("Price")) if disponible is True else None
                        original = entero_cop(offer.get("ListPrice")) if price is not None else None
                        if original is not None and original < price:
                            original = None
                        row = {"brand": marca, "ref": ref, "name": p["productName"], "category": categoria,
                               "url": link, "date": fecha, "channel": "web oficial", "currency": "COP",
                               "variant": str(sid), "price": price, "original": original,
                               "availability": "disponible" if disponible is True else "no disponible" if disponible is False else None}
                        # Validación individual: errores no invalidan toda la cosecha ni se ocultan.
                        normalizar_lote({"version":1,"mercado":"CO","marca":marca,"productos":[row]}, config, hoy)
                        key = (ref, str(sid))
                        if key in conflictos:
                            duplicados += 1
                        elif key in rows:
                            duplicados += 1
                            if row != rows[key]:
                                conflictos.add(key)
                                del rows[key]
                        else:
                            rows[key] = row
                    except (ValueError, KeyError, TypeError, AttributeError):
                        errores["SKU inválido"] = errores.get("SKU inválido", 0) + 1
            except (ValueError, KeyError, TypeError, AttributeError):
                errores["producto inválido"] = errores.get("producto inválido", 0) + 1
    salida = {"version":1,"mercado":"CO","marca":marca,"productos":list(rows.values())}
    if rows:
        normalizar_lote(salida, config, hoy)
    resumen = {"marca":marca,"productos_leidos":total,"referencias_unicas":len({k[0] for k in rows}),
               "variantes_validas":len(rows),"duplicados":duplicados,"conflictos_descartados":len(conflictos),
               "con_precio":sum(r["price"] is not None for r in rows.values()),
               "errores":errores,"publicado":False,"cobertura_total_verificada":False}
    return salida, resumen

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def descargar(url):
    req = Request(url, headers={"User-Agent":UA,"Accept":"application/json, text/plain"})
    with build_opener(NoRedirect()).open(req, timeout=20) as resp:
        contenido = resp.read(MAX_BYTES + 1)
        if len(contenido) > MAX_BYTES:
            raise ValueError("Respuesta supera límite")
        return contenido

def cosecha_autorizada(config, marca, fetch=descargar, espera=time.sleep):
    f, a = fuente_aprobada(config, marca)
    urls = a.get("urls_aprobadas", [])
    if a.get("automatizacion_autorizada") is not True or not isinstance(urls, list) or not 1 <= len(urls) <= MAX_PAGES:
        raise ValueError("Automatización o páginas sin permiso registrado")
    if len(set(urls)) != len(urls):
        raise ValueError("Páginas duplicadas")
    base = urlsplit(f["url"])
    origen = base.scheme + "://" + base.netloc
    for url in urls:
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc != base.netloc or parsed.fragment or parsed.username or parsed.password:
            raise ValueError("URL aprobada fuera del origen HTTPS")
    robots = RobotFileParser()
    # Fallar cerrado si robots.txt no puede leerse, no es texto válido o prohíbe el acceso.
    robot_text = fetch(origen + "/robots.txt").decode("utf-8")
    if not any(line.lower().startswith("user-agent:") for line in robot_text.splitlines()):
        raise ValueError("robots.txt sin reglas reconocibles; revisar fuente")
    robots.parse(robot_text.splitlines())
    if not all(robots.can_fetch(UA, url) for url in urls):
        raise ValueError("robots.txt no permite la consulta")
    espera(max(2, robots.crawl_delay(UA) or 0))
    payloads = []
    for url in urls:
        payloads.append(json.loads(fetch(url)))
        espera(max(2, robots.crawl_delay(UA) or 0))
    return payloads

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("marca")
    modo = parser.add_mutually_exclusive_group(required=True)
    modo.add_argument("--archivo", type=Path, nargs="+", help="Exportación JSON autorizada, guardada fuera del repo")
    modo.add_argument("--red", action="store_true", help="Solo URLs y automatización autorizadas en configuración")
    parser.add_argument("--fecha", required=True, help="Fecha real de observación, AAAA-MM-DD")
    parser.add_argument("--salida", type=Path, required=True, help="Lote local para revisión; no usar sitio/datos")
    args = parser.parse_args()
    try:
        cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
        fuente_aprobada(cfg, args.marca)
        hoy = dt.datetime.now(ZoneInfo("America/Bogota")).date()
        fecha = dt.date.fromisoformat(args.fecha)
        if not hoy-dt.timedelta(days=14) <= fecha <= hoy or (args.red and fecha != hoy):
            raise ValueError("Fecha de observación fuera de ventana o distinta de hoy en modo red")
        if args.salida.resolve().is_relative_to(CONFIG.parent.parent.resolve()):
            raise ValueError("Guardar el lote fuera del repositorio público")
        partes = cosecha_autorizada(cfg,args.marca) if args.red else [json.loads(p.read_text(encoding="utf-8")) for p in args.archivo]
        lote, resumen = convertir(partes,args.marca,cfg,args.fecha,hoy)
        print(json.dumps(resumen,ensure_ascii=False))
        if not lote["productos"]:
            raise ValueError("Sin variantes válidas; no se genera lote")
        with args.salida.open("x", encoding="utf-8") as archivo:
            json.dump(lote,archivo,ensure_ascii=False,indent=2)
    except (ValueError, OSError, KeyError, TypeError) as e:
        parser.exit(2, f"Piloto detenido: {e}\n")

if __name__ == "__main__":
    main()
