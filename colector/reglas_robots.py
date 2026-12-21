"""Reglas conservadoras para grupos repetidos, comodines y fin de URL."""
import re
from urllib.parse import urlsplit, quote

def normalizar(v):
    v=quote(v,safe="/?:@!$&'()*+,;=-._~%")
    def repl(m):
        c=chr(int(m.group(1),16))
        return c if re.fullmatch(r"[A-Za-z0-9._~-]",c) else "%"+m.group(1).upper()
    return re.sub(r"%([0-9a-fA-F]{2})",repl,v)


class Robots:
    def __init__(self, texto):
        grupos=[]
        agentes, reglas, delays = [], [], []
        for linea in texto.splitlines():
            clave, sep, valor = linea.split("#",1)[0].partition(":")
            if not sep: continue
            clave,valor=clave.strip().lower(),valor.strip()
            if clave=="user-agent":
                if reglas or delays:
                    grupos.append((agentes,reglas,delays))
                    agentes,reglas,delays=[],[],[]
                agentes.append(valor.lower())
            elif agentes and clave in ("allow","disallow"):
                reglas.append((clave=="allow",valor))
            elif agentes and clave=="crawl-delay":
                n=float(valor)
                if not 0<=n<=3600: raise ValueError("crawl-delay no interpretable")
                delays.append(n)
        if agentes: grupos.append((agentes,reglas,delays))
        if not grupos: raise ValueError("robots.txt sin grupos reconocibles")
        exactos=[(r,d) for a,r,d in grupos if "trama-de-lab" in a]
        seleccion=exactos or [(r,d) for a,r,d in grupos if "*" in a]
        self.reglas=[(p,v) for r,_ in seleccion for p,v in r if v]
        self.delay=max([2]+[n for _,d in seleccion for n in d])

    def permite(self,url):
        p=urlsplit(url)
        ruta=normalizar((p.path or "/")+("?" + p.query if p.query else ""))
        coincidencias=[]
        for permite,patron in self.reglas:
            patron=normalizar(patron)
            if len(patron)>2048 or patron.count("*")>12:
                raise ValueError("Regla compleja: requiere revisión manual")
            fin=patron.endswith("$")
            cuerpo=patron[:-1] if fin else patron
            exp="^"+".*".join(re.escape(x) for x in cuerpo.split("*"))+("$" if fin else "")
            if re.search(exp,ruta):
                coincidencias.append((len(cuerpo.replace("*","").encode("utf8")),permite))
        return max(coincidencias,default=(0,True))[1]
