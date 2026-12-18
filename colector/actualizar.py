"""Primera integración: conjunto público de TRM de la Superfinanciera.
Las fuentes comerciales siguen pendientes de revisión; no simula precios.
"""
import argparse
import datetime as dt
import json
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
from html import escape

ROOT = Path(__file__).resolve().parents[1]
SITIO = ROOT / "sitio"
PATH = SITIO / "datos/estado.json"
FUENTE = "https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3"
ENDPOINT = "https://www.datos.gov.co/resource/32sa-8pi3.json"
def stamp():
    return dt.datetime.now(ZoneInfo("America/Bogota")).isoformat(timespec="seconds")

def validar(filas):
    if not isinstance(filas,list) or not filas: raise ValueError("Respuesta vacía")
    registros=[]
    for fila in filas:
        v=Decimal(str(fila["valor"]))
        if not v.is_finite() or not 0<v<100000: raise ValueError("TRM inválida")
        inicio=dt.date.fromisoformat(fila["vigenciadesde"][:10])
        fin=dt.date.fromisoformat(fila["vigenciahasta"][:10])
        if fin<inicio: raise ValueError("Vigencia inválida")
        registros.append({"valor":str(v),"vigenciadesde":inicio.isoformat(),"vigenciahasta":fin.isoformat()})
    return registros

def hoy_colombia():
    return dt.datetime.now(ZoneInfo("America/Bogota")).date()

def recortar_trm(estado, hoy=None):
    """Ventana inclusiva de quince fechas locales; conserva la última válida aparte."""
    hoy = hoy or hoy_colombia()
    corte = hoy - dt.timedelta(days=14)
    estado["retencion"] = {"dias":15,"desde":corte.isoformat(),"hasta":hoy.isoformat(),"zona":"America/Bogota"}
    trm = estado.get("trm")
    if not trm:
        return estado
    registros = trm.get("registros", [])
    candidatos = registros + ([trm["ultima_valida"]] if trm.get("ultima_valida") else [])
    if candidatos:
        ultima = max(candidatos, key=lambda x:x["vigenciadesde"])
        trm["ultima_valida"] = ultima
        trm["ultima_valida_vencida"] = dt.date.fromisoformat(ultima["vigenciahasta"]) < hoy
    trm["registros"] = [x for x in registros if dt.date.fromisoformat(x["vigenciahasta"]) >= corte and dt.date.fromisoformat(x["vigenciadesde"]) <= hoy]
    return estado

def recolectar(estado):
    query=urlencode({"$select":"valor,vigenciadesde,vigenciahasta","$order":"vigenciadesde DESC","$limit":30})
    req=Request(ENDPOINT+"?"+query,headers={"User-Agent":"Trama-DE+Lab/0.1 (https://somosdemas.com/lab/trama/; contact: https://somosdemas.com/)"})
    try:
        with urlopen(req,timeout=25) as resp:
            filas=json.loads(resp.read(1024*1024))
        nuevos=validar(filas)
        anterior=(estado.get("trm") or {}).get("registros",[])
        registros={x["vigenciadesde"]:x for x in anterior}
        registros.update({x["vigenciadesde"]:x for x in nuevos})
        estado["trm"]={"registros":sorted(registros.values(),key=lambda x:x["vigenciadesde"],reverse=True),"consultado":stamp(),"fuente":FUENTE,"unidad":"COP/USD"}
        estado["ultimo_intento"]={"fecha":stamp(),"estado":"correcto"}
    except Exception as e:
        estado["ultimo_intento"]={"fecha":stamp(),"estado":"error","tipo":type(e).__name__}
        print("Advertencia: se conserva última observación válida:",type(e).__name__)
    return recortar_trm(estado)

def publicar(estado, informe=False):
    recortar_trm(estado)
    texto=json.dumps(estado,ensure_ascii=False,indent=2)
    PATH.write_text(texto+"\n",encoding="utf-8")
    (PATH.parent/"estado.js").write_text("const TRAMA = "+texto+";\n",encoding="utf-8")
    report=SITIO/"informe.html"
    if not informe and report.exists(): return
    trm=estado.get("trm")
    if trm and (trm.get("registros") or trm.get("ultima_valida")):
        ultimo=trm.get("ultima_valida") or trm["registros"][0]
        vigencia = "Dato vencido; se conserva como referencia, no como cotización actual." if trm.get("ultima_valida_vencida") else "Consultar vigencia indicada."
        dato=f'<p>Última TRM observada: {escape(ultimo["valor"])} COP/USD, vigente desde {escape(ultimo["vigenciadesde"])} hasta {escape(ultimo["vigenciahasta"])}. Consulta válida: {escape(trm["consultado"])}. {vigencia}</p>'
    else:
        dato="<p>Sin observación válida automatizada todavía.</p>"
    fuentes="".join(f'<li><a href="{escape(p["url"],quote=True)}">{escape(p["brand"])} · {escape(p["ref"])}</a> — {escape(p["date"])}</li>' for p in estado["productos"])
    report.write_text(f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Informe semanal · Trama</title><link rel="canonical" href="https://somosdemas.com/lab/trama/informe.html"><link rel="stylesheet" href="estilo.css"></head><body><header class="top"><div class="wrap"><div class="brand"><a class="de" href="/lab/"><img width="72" height="57" src="marca/isotipo-blanco-amarillo.svg" alt="DE+"></a><small>Lab</small></div><nav><a href="./">Volver a Trama</a></nav></div></header><main class="wrap block"><h1 class="section-title">Informe semanal</h1><p>Generado: {stamp()}. Versión inicial, no representativa del mercado.</p><article class="report"><h2>Radar económico</h2>{dato}<p><a href="{FUENTE}">Fuente oficial de TRM</a></p></article><article class="report"><h2>Referencias de muestra</h2><p>No hay cosecha automática de catálogos en esta versión. Estas fichas no constituyen un estudio semanal ni permiten inferir tendencias.</p><ul>{fuentes}</ul></article><article class="report"><h2>Cobertura y calidad</h2><p>Estado del último intento: {escape(str((estado.get("ultimo_intento") or {}).get("estado","pendiente")))}. Sin datos de ventas, costos privados o inventarios reales.</p></article></main></body></html>""",encoding="utf-8")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--sin-red",action="store_true")
    parser.add_argument("--informe",action="store_true")
    args=parser.parse_args()
    estado=json.loads(PATH.read_text())
    if not args.sin_red: estado=recolectar(estado)
    publicar(estado,args.informe)
