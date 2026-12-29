"""Importa evidencia factual de un proveedor de índice web, sin rastrear tiendas.

Entrada JSON: lista de fichas con url, age (etiqueta de antigüedad del índice),
h (título), p (línea de precio principal), ref (referencia declarada), mat y col
(opcionales), y confirmaciones explícitas si faltan género o silueta en título.
No es una fuente de precio en tiempo real ni autoriza publicación.
"""
import argparse
import csv
import datetime as dt
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from .importar_catalogo import ROOT
from .piloto_150 import fecha_hoy

HOSTS={"www.chevignon.com.co":"Chevignon","www.americanino.com":"Americanino","www.levi.com.co":"Levi’s"}
CAMPOS=["marca","referencia","codigo_variante_observado","categoria","silueta",
        "precio_observado_COP","precio_base_mostrado_COP","color_declarado","composicion_declarada",
        "antiguedad_indice_reportada","url_oficial","fecha_consulta","mercado","genero",
        "estado_precio","publicado_en_trama","nota_control_calidad"]
EDAD={"today":"hoy","yesterday":"ayer","last week":"última semana"}
MAX_BYTES=10*1024*1024

def limpiar(s):
    return re.sub(r"^L\d+:\s*","",s or "").strip()

def transformar(x,fecha):
    url=x["url"]; parts=urlsplit(url)
    if parts.scheme!="https" or parts.netloc not in HOSTS or parts.query or parts.fragment or not parts.path.endswith("/p"):
        raise ValueError("URL fuera del catálogo piloto")
    marca=HOSTS[parts.netloc]
    age=x["age"]
    if age in EDAD: edad=EDAD[age]
    elif re.fullmatch(r"[2-7] days ago",age): edad="hace "+age.split()[0]+" días"
    else: raise ValueError("copia sin antigüedad suficientemente reciente")
    title=limpiar(x.get("h")).removeprefix("# ").strip().lower()
    if not title: raise ValueError("ficha incompleta")
    if not re.search(r"\bhombre\b",title) and x.get("genero_confirmado")!="Hombre":
        raise ValueError("género no confirmado")
    # No tomar precios de envío, financiación, recomendaciones o cupones.
    precio=limpiar(x.get("p"))
    if not re.fullmatch(r"(?:\$\s*\d{1,3}(?:\.\d{3})+){1,2}",precio):
        raise ValueError("precio principal no verificable")
    prices=[int(n.replace(".","")) for n in re.findall(r"\d{1,3}(?:\.\d{3})+",precio)]
    if min(prices)<=0: raise ValueError("precio no positivo")
    raw=limpiar(x.get("ref"))
    if marca=="Chevignon":
        m=re.fullmatch(r"REF:\s*([A-Z0-9]{5,14})",raw,re.I)
        v=re.search(r"-([a-z]{3}\d{6})(?:-\d+)?/p$",parts.path,re.I)
        if not m or not v: raise ValueError("referencia o variante no declarada")
        ref=m[1].upper();var=v[1].upper()
    elif marca=="Americanino":
        m=re.fullmatch(r"([0-9]{3}[A-Z][0-9]{3})-([A-Z]{3}\d{6})",raw,re.I)
        if not m: raise ValueError("referencia no declarada")
        ref=m[1].upper();var=raw.upper()
    else:
        m=re.fullmatch(r"Estilo\s*#\s*([A-Z0-9]{5,14}(?:-[A-Z0-9]{4,8})?)",raw,re.I)
        if not m: raise ValueError("estilo no declarado")
        ref=var=m[1].upper()
    if "polo" in title: cat="Polos"
    elif title.startswith("camiseta"): cat="Camisetas"
    elif title.startswith("camisa"): cat="Camisas manga larga" if "manga larga" in title or x.get("sleeve_confirmed") is True else "Camisas"
    elif title.startswith(("jean","levi's")): cat="Jeans"
    elif title.startswith("chaqueta"): cat="Chaquetas"
    else: raise ValueError("categoría no admitida")
    # Solo la silueta explícita del título, URL o confirmación documentada.
    fit="No declarada"
    tokens=title+" "+parts.path.lower().replace("-"," ")
    for term,label in [("slim and straight","Slim and Straight"),("slim straight","Slim and Straight"),("oversize","Oversize"),("slim","Slim"),("straight","Straight"),("regular","Regular"),("relaxed","Relaxed"),("standard","Standard"),("classic","Classic")]:
        if re.search(r"\b"+term+r"\b",tokens):
            fit=label;break
    if fit=="No declarada" and x.get("fit_confirmado") in {"Classic","Slim","Regular","Straight","Relaxed","Standard","Oversize"}:
        fit=x["fit_confirmado"]
    material=limpiar(x.get("mat"))
    mat=re.search(r"\d+%.*",material)
    material=mat[0].split(".")[0].lower().replace(",","") if mat else ""
    for a,b in {"algodon":"algodón","poliester":"poliéster","elastomultiester":"elastomultiéster","elastomero":"elastómero","organico":"orgánico"}.items():
        material=re.sub(r"\b"+a+r"\b",b,material)
    material=re.sub(r"\s+(?=\d+%)","; ",material)
    if material and sum(map(int,re.findall(r"(\d+)%",material)))!=100: material=""
    color=limpiar(x.get("col"))
    color=color.removeprefix("Color:").strip() if color.startswith("Color:") else ""
    note="Estilo publicado como identificador numérico; comprobar equivalencia." if marca=="Levi’s" and ref.isdigit() else ""
    return dict(zip(CAMPOS,[marca,ref,var,cat,fit,min(prices),max(prices) if len(prices)==2 else "",
        color,material,edad,url,fecha.isoformat(),"CO","Hombre","indexado_no_confirmado_en_vivo","no",note]))

def merge(evidence,fecha,existing):
    registros={}; rechazos=Counter(); nuevos=0; repetidos=0
    def key(r): return r["marca"].replace("’","'"),r["referencia"],r["codigo_variante_observado"]
    for r in existing:
        if r.get("estado_precio")!="indexado_no_confirmado_en_vivo" or r.get("publicado_en_trama")!="no" or r.get("marca") not in HOSTS.values():
            raise ValueError("Base documental incompatible")
        k=key(r)
        if k in registros: raise ValueError("Duplicado en base documental")
        registros[k]={c:r.get(c,"") for c in CAMPOS}
    for x in evidence:
        try:
            r=transformar(x,fecha)
            k=key(r)
            if k in registros:
                repetidos+=1
                continue
            registros[k]=r;nuevos+=1
        except (KeyError,TypeError,AttributeError,ValueError) as ex:
            # No reproducir contenidos del proveedor en logs.
            rechazos[str(ex) if isinstance(ex,ValueError) else "evidencia inválida"]+=1
    rows=sorted(registros.values(),key=key)
    report={"recibidas":len(evidence),"nuevas_variantes":nuevos,"duplicadas":repetidos,
            "rechazos":dict(rechazos),"variantes_acumuladas":len(rows),"referencias_acumuladas":len({key(r)[:2] for r in rows}),
            "referencias_por_marca":dict(Counter(m for m,_ in {key(r)[:2] for r in rows})),
            "publicado":False,"precios_en_vivo_confirmados":0}
    return rows,report

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("evidencia",type=Path)
    ap.add_argument("--base",type=Path)
    ap.add_argument("--salida",type=Path,required=True)
    a=ap.parse_args()
    try:
        if a.salida.resolve().is_relative_to(ROOT) or a.salida.exists():
            raise ValueError("La salida debe ser nueva y estar fuera del repositorio público")
        for p in (a.evidencia,a.base):
            if p and p.stat().st_size>MAX_BYTES: raise ValueError("Entrada demasiado grande")
        evidence=json.loads(a.evidencia.read_text(encoding="utf8"))
        if not isinstance(evidence,list): raise ValueError("Evidencia debe ser una lista")
        base=[]
        if a.base:
            with a.base.open(encoding="utf-8-sig",newline="") as f: base=list(csv.DictReader(f))
        rows,report=merge(evidence,fecha_hoy(),base)
        with a.salida.open("x",encoding="utf-8-sig",newline="") as f:
            w=csv.DictWriter(f,fieldnames=CAMPOS);w.writeheader();w.writerows(rows)
        a.salida.chmod(0o600)
        print(json.dumps(report,ensure_ascii=False,indent=2))
    except (OSError,ValueError,KeyError,TypeError) as e: ap.exit(2,f"Índice detenido: {e}\n")
if __name__=="__main__":main()
