"""Coordina el piloto de 150 referencias. Sin publicación ni escritura en el repo.

La muestra documental sirve para diagnosticar cobertura, nunca para certificar
precios vigentes. La cosecha operativa solo usa adaptadores autorizados.
"""
import argparse
import csv
import datetime as dt
import json
from pathlib import Path
from zoneinfo import ZoneInfo
from . import catalogo_vtex as vtex, feeds_catalogo as feeds
from .importar_catalogo import CONFIG, ROOT, dominio, normalizar_lote

MARCAS = ("Chevignon", "Americanino", "Levi's")
CUOTA = 50
MAX_DOC = 5 * 1024 * 1024

def fecha_hoy():
    return dt.datetime.now(ZoneInfo("America/Bogota")).date()

def fuentes(cfg):
    if set(cfg.get("piloto_comercial", {}).get("marcas", [])) != set(MARCAS):
        raise ValueError("El piloto requiere exactamente las tres marcas acordadas")
    resultado = {}
    for marca in MARCAS:
        items = [f for f in cfg["catalogos"] if f["marca"] == marca]
        if len(items) != 1:
            raise ValueError("Configuración de marca ausente o duplicada")
        resultado[marca] = items[0]
    return resultado

def marca_documental(value):
    return value.replace("’", "'").strip()

def diagnostico_documental(path, cfg, hoy):
    """Lee CSV de investigación sin convertirlo en catálogo operativo."""
    datos = {m: set() for m in MARCAS}
    variantes = {m: set() for m in MARCAS}
    descartados = 0
    if not path:
        return datos, variantes, descartados
    if path.stat().st_size > MAX_DOC:
        raise ValueError("CSV documental demasiado grande")
    fs = fuentes(cfg)
    with path.open(encoding="utf-8-sig", newline="") as h:
        reader = csv.DictReader(h)
        required = {"marca","referencia","codigo_variante_observado","url_oficial",
                    "fecha_consulta","estado_precio","publicado_en_trama",
                    "mercado","precio_observado_COP","antiguedad_indice_reportada"}
        if not required <= set(reader.fieldnames or []):
            raise ValueError("CSV documental incompatible")
        for r in reader:
            try:
                m = marca_documental(r["marca"])
                if m not in fs or r["mercado"] != "CO":
                    raise ValueError()
                if dominio(r["url_oficial"]) != dominio(fs[m]["url"]):
                    raise ValueError()
                fecha = dt.date.fromisoformat(r["fecha_consulta"])
                if not hoy-dt.timedelta(days=14) <= fecha <= hoy:
                    raise ValueError()
                # Criterio conservador: solo edades conocidas, máximo una semana
                # y consulta lo bastante reciente para que la copia quepa en 15 días.
                edad = r["antiguedad_indice_reportada"]
                dias = {"hoy":0,"ayer":1,"última semana":7}.get(edad)
                if dias is None:
                    if not edad.startswith("hace ") or not edad.endswith(" días"):
                        raise ValueError()
                    dias = int(edad.split()[1])
                if not 0 <= dias <= 7 or (hoy-fecha).days+dias > 14:
                    raise ValueError()
                ref, var = r["referencia"].strip(), r["codigo_variante_observado"].strip()
                if not ref or not var or int(r["precio_observado_COP"]) <= 0:
                    raise ValueError()
                if r["estado_precio"] != "indexado_no_confirmado_en_vivo" or r["publicado_en_trama"] != "no":
                    raise ValueError()
                datos[m].add(ref)
                variantes[m].add((ref, var))
            except (ValueError, TypeError, KeyError, AttributeError):
                descartados += 1
    return datos, variantes, descartados

def opciones(f, cfg):
    disponibles = []
    marca = f["marca"]
    try:
        _, a = vtex.fuente_aprobada(cfg, marca)
        urls = a.get("urls_aprobadas", [])
        if a.get("automatizacion_autorizada") is True and isinstance(urls, list) and 1 <= len(urls) <= vtex.MAX_PAGES:
            disponibles.append("vtex")
    except ValueError:
        pass
    for fmt in ("csv", "tsv", "rss"):
        try:
            feeds.permiso(cfg, marca, fmt)
            disponibles.append(fmt)
        except ValueError:
            pass
    return disponibles

def ejecutar(cfg, hoy, documental=None, manifiesto=None, red=False, fetch=None):
    fs = fuentes(cfg)
    manifiesto = {} if manifiesto is None else manifiesto
    if not isinstance(manifiesto, dict) or set(manifiesto)-set(MARCAS):
        raise ValueError("Manifiesto fuera de las tres marcas")
    docs, vars_doc, descartados = diagnostico_documental(documental, cfg, hoy)
    reportes, lotes = [], {}
    for marca, f in fs.items():
        vias = opciones(f, cfg)
        info = {"marca":marca, "meta":CUOTA, "referencias_documentales":len(docs[marca]),
                "variantes_documentales":len(vars_doc[marca]), "referencias_operativas_con_precio":0,
                "variantes_operativas_con_precio":0, "vias_autorizadas":vias,
                "estado":"sin_fuente_autorizada" if not vias else "pendiente_de_ejecucion"}
        entrada = manifiesto.get(marca)
        try:
            lote = None
            if entrada is not None:
                if not isinstance(entrada, dict) or set(entrada) != {"formato","archivo","fecha"}:
                    raise ValueError("Entrada de manifiesto inválida")
                fmt = entrada["formato"]
                if fmt not in vias or fmt == "vtex":
                    raise ValueError("Feed no autorizado")
                with Path(entrada["archivo"]).open("rb") as h:
                    raw = h.read(feeds.MAX_BYTES+1)
                lote, _ = feeds.importar(raw, fmt, marca, cfg, entrada["fecha"], hoy)
            elif red and "vtex" in vias:
                partes = vtex.cosecha_autorizada(cfg, marca, **({"fetch":fetch} if fetch else {}))
                lote, _ = vtex.convertir(partes, marca, cfg, hoy.isoformat(), hoy)
            if lote is not None:
                if not lote["productos"]:
                    info["estado"] = "sin_variantes_validas"
                else:
                    normal = normalizar_lote(lote, cfg, hoy)
                    con_precio = [p for p in normal["productos"] if (p.get("price") or 0)>0]
                    refs = {p["ref"] for p in con_precio}
                    info.update(referencias_operativas_con_precio=len(refs),
                                variantes_operativas_con_precio=len(con_precio),
                                referencias_operativas_totales=len({p["ref"] for p in normal["productos"]}),
                                estado="meta_alcanzada" if len(refs)>=CUOTA else "cosecha_parcial")
                    lotes[marca] = lote
        except (ValueError, OSError, TypeError, KeyError, AttributeError, feeds.ET.ParseError):
            # No volcar respuestas, rutas de archivos, credenciales ni precios al informe.
            info["estado"] = "fuente_rechazada_o_no_disponible"
        info["faltantes_documentales"] = max(0, CUOTA-info["referencias_documentales"])
        info["faltantes_operativos"] = max(0, CUOTA-info["referencias_operativas_con_precio"])
        reportes.append(info)
    return {"fecha":hoy.isoformat(), "meta_total":CUOTA*len(MARCAS),
            "referencias_documentales":sum(r["referencias_documentales"] for r in reportes),
            "referencias_operativas":sum(r["referencias_operativas_con_precio"] for r in reportes),
            "faltantes_documentales_por_cuota":sum(r["faltantes_documentales"] for r in reportes),
            "faltantes_operativos_por_cuota":sum(r["faltantes_operativos"] for r in reportes),
            "meta_operativa_alcanzada":all(not r["faltantes_operativos"] for r in reportes),
            "filas_documentales_descartadas":descartados, "publicado":False,
            "marcas":reportes}, lotes

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--documental", type=Path, help="CSV privado de fichas indexadas")
    parser.add_argument("--manifiesto", type=Path, help="JSON privado de feeds autorizados")
    parser.add_argument("--red", action="store_true", help="Solo VTEX expresamente autorizado")
    parser.add_argument("--salida", type=Path, help="Directorio nuevo fuera del repo")
    args = parser.parse_args()
    try:
        if (args.red or args.manifiesto) and not args.salida:
            raise ValueError("La cosecha requiere un directorio privado de salida")
        if args.salida and args.salida.resolve().is_relative_to(ROOT):
            raise ValueError("La salida no puede estar dentro del repositorio público")
        if args.salida and args.salida.exists():
            raise ValueError("El directorio de salida debe ser nuevo")
        cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
        manifest = json.loads(args.manifiesto.read_text(encoding="utf-8")) if args.manifiesto else None
        report, lotes = ejecutar(cfg, fecha_hoy(), args.documental, manifest, args.red)
        if args.salida:
            args.salida.mkdir(mode=0o700, parents=False)
            for marca, lote in lotes.items():
                path = args.salida / (marca.replace("'", "").lower()+".json")
                with path.open("x", encoding="utf-8") as h:
                    json.dump(lote,h,ensure_ascii=False)
                path.chmod(0o600)
            (args.salida/"informe.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        print(json.dumps(report,ensure_ascii=False,indent=2))
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.exit(2, f"Piloto detenido: {exc}\n")

if __name__ == "__main__":
    main()
