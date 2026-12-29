"""Validador de lotes de catálogo autorizado. No descarga ni publica datos.
Ejecutar: python -m colector.importar_catalogo lote.json
"""
import argparse
import datetime as dt
import json
import math
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "config/fuentes.json"
CAMPOS = {"brand","ref","name","category","fit","rise","price","original","materials","url","date","channel","variant","currency","availability","concept","collection","color","size","gender"}
OBLIGATORIOS = {"brand","ref","name","category","url","date","channel","currency"}

def texto(value, field, required=False):
    if value is None and not required: return None
    if not isinstance(value,str) or not value.strip() or len(value)>500:
        raise ValueError(f"Campo inválido: {field}")
    if any(ord(c)<32 for c in value) or any(c in value for c in ("<",">")):
        raise ValueError(f"Texto no permitido: {field}")
    return value.strip()

def precio(value, field):
    if value is None: return None
    if isinstance(value,bool) or not isinstance(value,int) or value<0:
        raise ValueError(f"{field}: debe ser un entero COP no negativo o nulo")
    return value

def dominio(url):
    p=urlsplit(url)
    if p.scheme!="https" or not p.hostname or p.username or p.password or p.fragment:
        raise ValueError("La fuente requiere una URL HTTPS pública y sin credenciales")
    return p.hostname.lower().removeprefix("www.")

def verificar_alcance_piloto(config, marca):
    piloto = config.get("piloto_comercial")
    if piloto is not None and marca not in piloto.get("marcas", []):
        raise ValueError("Marca fuera del piloto comercial activo")

def normalizar_lote(lote, config, hoy=None):
    hoy=hoy or dt.datetime.now(ZoneInfo("America/Bogota")).date()
    corte=hoy-dt.timedelta(days=14)
    if not isinstance(lote,dict) or lote.get("mercado")!="CO" or lote.get("version")!=1:
        raise ValueError("Formato o mercado no válido")
    marca=texto(lote.get("marca"),"marca",True)
    verificar_alcance_piloto(config, marca)
    fuente=next((b for b in config["catalogos"] if b["marca"]==marca),None)
    if not fuente or fuente.get("importacion_autorizada") is not True:
        raise ValueError("Fuente sin autorización de importación y reutilización pública registrada")
    if not fuente.get("url"): raise ValueError("Fuente sin dominio oficial")
    if not isinstance(lote.get("productos"),list) or not lote["productos"]:
        raise ValueError("Lote sin productos")
    fuente_host=dominio(fuente["url"])
    salida=[]; vistos=set()
    for row in lote["productos"]:
        if not isinstance(row,dict) or not OBLIGATORIOS<=row.keys() or not row.keys()<=CAMPOS:
            raise ValueError("Campos de producto incompletos o no admitidos")
        if row["brand"]!=marca or row["currency"]!="COP":
            raise ValueError("Marca o moneda inconsistente")
        if dominio(row["url"])!=fuente_host:
            raise ValueError("URL ajena al dominio registrado")
        fecha=dt.date.fromisoformat(row["date"])
        if not corte<=fecha<=hoy: raise ValueError("Observación fuera de los últimos 15 días")
        p={k:texto(row.get(k),k,k in OBLIGATORIOS) for k in CAMPOS-{"price","original","materials"}}
        p["price"]=precio(row.get("price"),"price")
        p["original"]=precio(row.get("original"),"original")
        if p["original"] is not None and p["price"] is not None and p["price"]>p["original"]:
            raise ValueError("Precio observado mayor al precio base declarado")
        materials=row.get("materials")
        if materials is None: materials={}
        if not isinstance(materials,dict): raise ValueError("Composición inválida")
        for k,v in materials.items():
            texto(k,"material",True)
            if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not 0<=v<=100:
                raise ValueError("Porcentaje de composición inválido")
        if sum(materials.values())>100.01:
            raise ValueError("Composición mayor al 100 %")
        p["materials"]=materials
        p["composicion_completa"]=bool(materials) and abs(sum(materials.values())-100)<0.01
        key=(marca,p["ref"],p["channel"],p["variant"])
        if key in vistos: raise ValueError("Referencia y variante duplicadas en el canal")
        vistos.add(key);salida.append(p)
    return {"marca":marca,"mercado":"CO","observaciones":len(salida),"productos":salida}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lote",type=Path)
    args=parser.parse_args()
    try:
        resultado=normalizar_lote(json.loads(args.lote.read_text(encoding="utf-8")),json.loads(CONFIG.read_text(encoding="utf-8")))
        print(json.dumps({"marca":resultado["marca"],"observaciones_validadas":resultado["observaciones"],"publicado":False},ensure_ascii=False))
    except (ValueError,KeyError,TypeError,AttributeError,OSError) as exc:
        parser.exit(2,f"Lote rechazado: {exc}\n")
