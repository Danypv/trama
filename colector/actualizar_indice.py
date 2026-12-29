"""Actualización privada de precios indexados, nunca publicación ni precios en vivo."""
import argparse
import csv
import datetime as dt
import json
import re
from collections import Counter
from pathlib import Path
from .indice_web import CAMPOS, MAX_BYTES, HOSTS, transformar
from .importar_catalogo import ROOT
from .piloto_150 import fecha_hoy

def clave(r):
    return (r["marca"],r["referencia"],r["codigo_variante_observado"])

def intervalo(r):
    """Intervalo conservador de fecha de la copia. No inventa un día exacto."""
    d=dt.date.fromisoformat(r["fecha_consulta"])
    age=r["antiguedad_indice_reportada"]
    if age=="hoy": return d,d
    if age=="ayer": return d-dt.timedelta(days=1),d-dt.timedelta(days=1)
    if age=="última semana": return d-dt.timedelta(days=7),d
    m=re.fullmatch(r"hace ([2-7]) días",age)
    if not m: raise ValueError("Antigüedad desconocida")
    day=d-dt.timedelta(days=int(m[1]))
    return day,day

def actualizar(base,evidencias,hoy):
    prev={}
    for r in base:
        if r.get("marca") not in HOSTS.values() or r.get("estado_precio")!="indexado_no_confirmado_en_vivo" or r.get("publicado_en_trama")!="no":
            raise ValueError("Base documental incompatible")
        k=clave(r)
        if k in prev: raise ValueError("Clave duplicada en base")
        start,end=intervalo(r)
        if end>hoy: raise ValueError("Fecha futura en base")
        prev[k]={field:r.get(field,"") for field in CAMPOS}
    nuevas={}; conflictos=set(); conteo=Counter(); cambios=[]
    for evidence in evidencias:
        try: row=transformar(evidence,hoy)
        except (ValueError,KeyError,TypeError,AttributeError):
            conteo["evidencias_rechazadas"]+=1
            continue
        k=clave(row)
        if k in conflictos: continue
        if k in nuevas:
            other=nuevas[k]
            if row!=other:
                conflictos.add(k);nuevas.pop(k)
            else: conteo["evidencias_identicas"]+=1
        else: nuevas[k]=row
    conteo["variantes_en_conflicto"]=len(conflictos)
    salida=dict(prev)
    for k,row in nuevas.items():
        old=prev.get(k)
        if old is None:
            salida[k]=row;conteo["variantes_nuevas"]+=1
            continue
        if old["url_oficial"]!=row["url_oficial"]:
            conteo["url_distinta_no_comparada"]+=1;continue
        new_start,_=intervalo(row)
        _,old_end=intervalo(old)
        if new_start<=old_end:
            conteo["antiguedad_solapada_no_comparada"]+=1;continue
        antes,despues=int(old["precio_observado_COP"]),int(row["precio_observado_COP"])
        salida[k]=row;conteo["variantes_renovadas"]+=1
        if antes!=despues:
            cambios.append({"marca":k[0],"referencia":k[1],"variante":k[2],
                "url":row["url_oficial"],"anterior_COP":antes,"nuevo_COP":despues,
                "variacion_COP":despues-antes,"fecha_consulta_anterior":old["fecha_consulta"],
                "fecha_consulta_nueva":row["fecha_consulta"],"estado":"cambio_en_indice_no_confirmado_en_vivo"})
        else: conteo["precio_indexado_sin_cambio"]+=1
    corte=hoy-dt.timedelta(days=14)
    activos={k:r for k,r in salida.items() if intervalo(r)[0]>=corte}
    conteo["variantes_vencidas"]=len(salida)-len(activos)
    conteo["cambios_precio_indexado"]=len(cambios)
    conteo["variantes_no_renovadas_activas"]=sum(k in prev and r==prev[k] for k,r in activos.items())
    resumen={"fecha":hoy.isoformat(),"variantes_activas":len(activos),
        "referencias_activas":len({k[:2] for k in activos}),
        "metricas":dict(conteo),"precios_en_vivo_confirmados":0,"publicado":False,
        "cambios_indexados":cambios}
    return [activos[k] for k in sorted(activos)],resumen

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--base",type=Path,required=True)
    p.add_argument("--evidencia",type=Path,required=True)
    p.add_argument("--salida",type=Path,required=True)
    p.add_argument("--informe",type=Path,required=True)
    args=p.parse_args()
    try:
        for path in (args.salida,args.informe):
            if path.exists() or path.resolve().is_relative_to(ROOT): raise ValueError("Salida nueva fuera del repositorio público")
        if args.salida.resolve()==args.informe.resolve(): raise ValueError("Salidas distintas")
        for path in (args.base,args.evidencia):
            if path.stat().st_size>MAX_BYTES: raise ValueError("Entrada demasiado grande")
        with args.base.open(encoding="utf-8-sig",newline="") as f: base=list(csv.DictReader(f))
        evidencia=json.loads(args.evidencia.read_text(encoding="utf8"))
        if not isinstance(evidencia,list): raise ValueError("Evidencia debe ser una lista")
        rows,report=actualizar(base,evidencia,fecha_hoy())
        with args.salida.open("x",encoding="utf-8-sig",newline="") as f:
            w=csv.DictWriter(f,fieldnames=CAMPOS);w.writeheader();w.writerows(rows)
        args.salida.chmod(0o600)
        with args.informe.open("x",encoding="utf-8") as f: json.dump(report,f,ensure_ascii=False,indent=2)
        args.informe.chmod(0o600)
        # El informe detallado permanece privado; imprimir solo los recuentos.
        print(json.dumps({k:v for k,v in report.items() if k!="cambios_indexados"},ensure_ascii=False))
    except (OSError,ValueError,KeyError,TypeError) as e: p.exit(2,f"Actualización detenida: {e}\n")
if __name__=="__main__":main()
