"""Analiza mapas XML de catálogo autorizados sin descargar fichas ni publicarlas."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from .importar_catalogo import CONFIG, verificar_alcance_piloto

NS="{http://www.sitemaps.org/schemas/sitemap/0.9}"

def origen(url):
    p=urlsplit(url)
    if p.scheme!="https" or not p.hostname or p.username or p.password or p.fragment:
        raise ValueError("URL inválida")
    return p.scheme,p.netloc

def analizar(xml,sitio):
    if len(xml)>10*1024*1024 or re.search(br"<!\s*(DOCTYPE|ENTITY)\b",xml,re.I):
        raise ValueError("XML excesivo o declaración no admitida")
    raiz=ET.fromstring(xml)
    if raiz.tag==NS+"sitemapindex":
        tipo,etiqueta="indice",NS+"sitemap"
    elif raiz.tag==NS+"urlset":
        tipo,etiqueta="fichas",NS+"url"
    else: raise ValueError("No es un mapa XML estándar")
    links=set()
    fuera=duplicados=no_producto=total=0
    for entrada in raiz.findall(etiqueta):
        total+=1
        loc=(entrada.findtext(NS+"loc") or "").strip()
        try:
            if origen(loc)!=origen(sitio): raise ValueError("otro origen")
        except ValueError:
            fuera+=1
            continue
        path=urlsplit(loc).path
        es_producto=bool(re.fullmatch(r"/sitemap/product-\d+\.xml",path)) if tipo=="indice" else path.rstrip("/").endswith("/p")
        if not es_producto:
            no_producto+=1
            continue
        if loc in links: duplicados+=1
        links.add(loc)
    return {"tipo":tipo,"entradas":total,"links":links,"fuera_origen":fuera,"no_producto":no_producto,"duplicados":duplicados}

def resumen(archivos,sitio):
    links=set()
    mapas=set()
    entradas=duplicados=fuera=no_producto=0
    for xml in archivos:
        a=analizar(xml,sitio)
        if a["tipo"]=="indice": mapas.update(a["links"])
        else:
            entradas+=a["entradas"]
            duplicados+=len(links & a["links"])+a["duplicados"]
            links.update(a["links"])
        fuera+=a["fuera_origen"]
        no_producto+=a["no_producto"]
    return {"mapas_producto":len(mapas),"entradas_fichas":entradas,"enlaces_unicos":len(links),
        "duplicados":duplicados,"fuera_origen":fuera,"no_producto":no_producto,
        "referencias_reales_verificadas":False,"publicado":False},sorted(links)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("marca")
    p.add_argument("xml",nargs="+",type=Path)
    p.add_argument("--salida",type=Path)
    args=p.parse_args()
    try:
        cfg=json.loads(CONFIG.read_text(encoding="utf8"))
        verificar_alcance_piloto(cfg, args.marca)
        fuente=next(x for x in cfg["catalogos"] if x["marca"]==args.marca)
        if fuente.get("importacion_autorizada") is not True:
            raise ValueError("Requiere autorización de importación registrada")
        res, links=resumen([x.read_bytes() for x in args.xml],fuente["url"])
        if args.salida:
            if args.salida.resolve().is_relative_to(CONFIG.parent.parent.resolve()):
                raise ValueError("Guardar lista fuera del repositorio")
            with args.salida.open("x",encoding="utf8") as archivo: json.dump(links,archivo,ensure_ascii=False)
        print(json.dumps(res,ensure_ascii=False))
    except (OSError,ValueError,ET.ParseError,StopIteration) as e:
        p.exit(2,f"Mapa rechazado: {e}\n")
if __name__=="__main__": main()
