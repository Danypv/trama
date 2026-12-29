"""Ingesta local de feeds autorizados de productos; no consulta red ni publica.
Formatos: CSV/TSV con contrato TRAMA o RSS 2.0 Merchant con namespace g.
"""
import argparse
import csv
import datetime as dt
import io
import json
import re
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo
from .importar_catalogo import CONFIG, CAMPOS, OBLIGATORIOS, normalizar_lote, verificar_alcance_piloto

MAX_BYTES=25*1024*1024
G="{http://base.google.com/ns/1.0}"

def permiso(config,marca,formato):
    verificar_alcance_piloto(config, marca)
    f=next((f for f in config["catalogos"] if f["marca"]==marca),None)
    a=(f or {}).get("feed_autorizado",{})
    if not f or f.get("importacion_autorizada") is not True or formato not in a.get("formatos",[]) or not a.get("permiso_ref") or a.get("mercado_moneda")!="CO/COP" or a.get("alcance_publicacion")!="campos_publicos_autorizados":
        raise ValueError("Feed sin autorización expresa de importación, mercado y reutilización de campos públicos")
    return f

def cop(valor,moneda=False):
    if valor is None or not valor.strip(): return None
    patron=r"(\d+)(?:\.0{1,2})? COP" if moneda else r"(\d+)(?:\.0{1,2})?"
    m=re.fullmatch(patron,valor.strip())
    if not m: raise ValueError("Precio no entero COP o moneda distinta")
    return int(m.group(1))

def tabular(raw,delimitador):
    reader=csv.DictReader(io.StringIO(raw.decode("utf-8-sig"),newline=""),delimiter=delimitador)
    cols=reader.fieldnames or []
    if len(set(cols))!=len(cols) or not OBLIGATORIOS <= set(cols) or not set(cols)<=CAMPOS:
        raise ValueError("Encabezado incompatible; consultar plantilla oficial")
    for i,r in enumerate(reader,2):
        if None in r or None in r.values(): raise ValueError(f"Fila {i}: columnas incompletas/sobrantes")
        try:
            row={k:(v.strip() or None) for k,v in r.items()}
            for k in ("price","original"):
                row[k]=cop(row.get(k))
            row["materials"]=json.loads(row["materials"]) if row.get("materials") else None
            yield row
        except (ValueError,TypeError) as e: raise ValueError(f"Fila {i}: {e}") from e

def rss(raw,marca,fecha):
    if re.search(br"<!\s*(DOCTYPE|ENTITY)\b",raw,re.I) or b"\x00" in raw:
        raise ValueError("XML con declaración o codificación no admitida")
    root=ET.fromstring(raw)
    if root.tag!="rss" or root.get("version")!="2.0" or root.find("channel") is None:
        raise ValueError("Se requiere RSS 2.0 Merchant")
    for i,item in enumerate(root.findall("channel/item"),1):
        def get(k):
            val=item.findtext(G+k)
            if val is None and k in ("title","link"): val=item.findtext(k)
            return (val or "").strip() or None
        try:
            sku=get("id")
            ref=get("item_group_id") or sku
            if not sku: raise ValueError("id de catálogo ausente")
            regular=cop(get("price"),True)
            oferta=cop(get("sale_price"),True)
            # No se infiere vigencia de oferta si hay un intervalo programado.
            programada=bool(get("sale_price_effective_date"))
            if oferta is not None and regular is None: raise ValueError("Oferta sin precio base")
            yield {"brand":get("brand"),"ref":ref,"variant":sku,"name":get("title"),
                   "category":get("product_type") or get("google_product_category"),
                   "url":get("link"),"date":fecha,"channel":"web oficial","currency":"COP",
                   "price":None if programada else oferta if oferta is not None else regular,
                   "original":regular if programada or oferta is not None else None,
                   "color":get("color"),"size":get("size"),"gender":get("gender"),
                   "availability":get("availability")}
        except ValueError as e: raise ValueError(f"Elemento RSS {i}: {e}") from e

def importar(raw,formato,marca,config,fecha,hoy=None):
    permiso(config,marca,formato)
    if formato not in {"csv","tsv","rss"} or len(raw)>MAX_BYTES: raise ValueError("Formato o tamaño no admitido")
    hoy=hoy or dt.datetime.now(ZoneInfo("America/Bogota")).date()
    observada=dt.date.fromisoformat(fecha)
    if not hoy-dt.timedelta(days=14)<=observada<=hoy: raise ValueError("Fecha del feed fuera de ventana")
    origen=rss(raw,marca,fecha) if formato=="rss" else tabular(raw,"," if formato=="csv" else "\t")
    unicos={}
    repetidos=0
    for i,row in enumerate(origen,1):
        if row.get("date")!=fecha: raise ValueError(f"Registro {i}: fecha distinta de la observación declarada")
        # Normalizar cada registro antes de comparar duplicados. Un conflicto detiene el lote.
        lote={"version":1,"mercado":"CO","marca":marca,"productos":[row]}
        try: normal=normalizar_lote(lote,config,hoy)["productos"][0]
        except (ValueError,TypeError,AttributeError,KeyError) as e: raise ValueError(f"Registro {i}: {e}") from e
        key=(normal["ref"],normal["channel"],normal["variant"])
        if key in unicos:
            if unicos[key]!=normal: raise ValueError(f"Registro {i}: conflicto en referencia/variante/canal")
            repetidos+=1
        else: unicos[key]=normal
    if not unicos: raise ValueError("Feed sin productos")
    productos=list(unicos.values())
    lote={"version":1,"mercado":"CO","marca":marca,"productos":[{k:v for k,v in row.items() if k in CAMPOS} for row in productos]}
    normalizar_lote(lote,config,hoy)
    resumen={"marca":marca,"fecha":fecha,"formato":formato,"observaciones":len(productos),
             "referencias_de_catalogo":len({r["ref"] for r in productos}),"duplicados_identicos":repetidos,
             "categorias":dict(Counter(r["category"] for r in productos)),
             "con_precio":sum(r["price"] is not None for r in productos),
             "con_color":sum(bool(r["color"]) for r in productos),"con_talla":sum(bool(r["size"]) for r in productos),
             "con_composicion":sum(bool(r["materials"]) for r in productos),"publicado":False}
    return lote,resumen

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("marca")
    p.add_argument("archivo",type=Path)
    p.add_argument("--formato",required=True,choices=["csv","tsv","rss"])
    p.add_argument("--fecha",required=True,help="Fecha real del catálogo, no la fecha de importación")
    p.add_argument("--salida",type=Path,help="Lote revisable fuera del repositorio; omitido: solo resumen")
    a=p.parse_args()
    try:
        cfg=json.loads(CONFIG.read_text(encoding="utf8"))
        permiso(cfg,a.marca,a.formato)
        with a.archivo.open("rb") as h: raw=h.read(MAX_BYTES+1)
        lote,res=importar(raw,a.formato,a.marca,cfg,a.fecha)
        if a.salida:
            if a.salida.resolve().is_relative_to(CONFIG.parent.parent.resolve()):
                raise ValueError("Lote debe quedar fuera del repositorio público")
            with a.salida.open("x",encoding="utf8") as h: json.dump(lote,h,ensure_ascii=False,indent=2)
        print(json.dumps(res,ensure_ascii=False))
    except (ValueError,KeyError,TypeError,OSError,ET.ParseError) as e: p.exit(2,f"Feed rechazado: {e}\n")

if __name__=="__main__": main()
