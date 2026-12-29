import csv
import datetime as dt
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock

from colector.piloto_150 import ejecutar, MARCAS

HOY=dt.date(2026,12,29)

def config(permitidas=()):
    return {"piloto_comercial":{"marcas":list(MARCAS)},"catalogos":[
        {"marca":m,"url":f"https://{i}.example.com/","importacion_autorizada":m in permitidas,
         "feed_autorizado":{"formatos":["csv"],"permiso_ref":"fixture",
                            "mercado_moneda":"CO/COP","alcance_publicacion":"campos_publicos_autorizados"}}
        for i,m in enumerate(MARCAS)]}

def feed(path, marca, host, n=50, positivo=True):
    with path.open("w",encoding="utf8",newline="") as f:
        w=csv.writer(f)
        w.writerow(["brand","ref","name","category","url","date","channel","currency","variant","price"])
        for i in range(n):
            w.writerow([marca,str(i),"Jean de prueba","Jeans",host+"producto/p",HOY.isoformat(),"web oficial","COP","a",100000 if positivo else 0])
        w.writerow([marca,"0","Jean de prueba","Jeans",host+"producto/p",HOY.isoformat(),"web oficial","COP","b",100000 if positivo else 0])
    return {"formato":"csv","archivo":str(path),"fecha":HOY.isoformat()}

class Piloto(unittest.TestCase):
    def test_bloqueado_no_descarga(self):
        fetch=Mock()
        r,l=ejecutar(config(),HOY,red=True,fetch=fetch)
        fetch.assert_not_called()
        self.assertEqual(r["faltantes_operativos_por_cuota"],150)
        self.assertFalse(r["meta_operativa_alcanzada"])
        self.assertFalse(r["publicado"])
        self.assertEqual(l,{})
    def test_cuota_y_variantes(self):
        with tempfile.TemporaryDirectory() as d:
            cfg=config(MARCAS)
            manifest={m:feed(Path(d)/f"{i}.csv",m,cfg["catalogos"][i]["url"]) for i,m in enumerate(MARCAS)}
            r,l=ejecutar(cfg,HOY,manifiesto=manifest)
            self.assertTrue(r["meta_operativa_alcanzada"])
            self.assertEqual(r["referencias_operativas"],150)
            self.assertEqual(sum(x["variantes_operativas_con_precio"] for x in r["marcas"]),153)
            self.assertEqual(len(l),3)
    def test_exceso_una_marca_no_compensa(self):
        with tempfile.TemporaryDirectory() as d:
            cfg=config(MARCAS)
            manifest={m:feed(Path(d)/f"{i}.csv",m,cfg["catalogos"][i]["url"],n=n) for i,(m,n) in enumerate(zip(MARCAS,[60,40,50]))}
            r,_=ejecutar(cfg,HOY,manifiesto=manifest)
            self.assertEqual(r["referencias_operativas"],150)
            self.assertFalse(r["meta_operativa_alcanzada"])
            self.assertEqual(r["faltantes_operativos_por_cuota"],10)
    def test_feed_rechazado_no_impide_otro(self):
        with tempfile.TemporaryDirectory() as d:
            cfg=config([MARCAS[0]])
            m={marca:feed(Path(d)/f"{i}.csv",marca,cfg["catalogos"][i]["url"]) for i,marca in enumerate(MARCAS[:2])}
            r,l=ejecutar(cfg,HOY,manifiesto=m)
            self.assertEqual(r["referencias_operativas"],50)
            self.assertEqual(len(l),1)
            self.assertEqual(r["marcas"][1]["estado"],"fuente_rechazada_o_no_disponible")
    def test_sin_precio_no_cuenta_meta(self):
        with tempfile.TemporaryDirectory() as d:
            cfg=config(MARCAS)
            m={MARCAS[0]:feed(Path(d)/"feed.csv",MARCAS[0],cfg["catalogos"][0]["url"],positivo=False)}
            r,_=ejecutar(cfg,HOY,manifiesto=m)
            self.assertEqual(r["referencias_operativas"],0)
    def test_documental_no_operativo_y_vencimiento(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"doc.csv"
            fields=["marca","referencia","codigo_variante_observado","url_oficial","fecha_consulta",
                    "estado_precio","publicado_en_trama","mercado","precio_observado_COP","antiguedad_indice_reportada"]
            with p.open("w",newline="",encoding="utf8") as f:
                w=csv.writer(f);w.writerow(fields)
                for variant,date,age in [("a","2026-12-29","hoy"),("b","2026-12-29","hoy"),("c","2026-12-15","última semana")]:
                    w.writerow(["Chevignon","1",variant,"https://0.example.com/p",date,
                                "indexado_no_confirmado_en_vivo","no","CO","10000",age])
            r,_=ejecutar(config(),HOY,documental=p)
            self.assertEqual(r["referencias_documentales"],1)
            self.assertEqual(r["marcas"][0]["variantes_documentales"],2)
            self.assertEqual(r["filas_documentales_descartadas"],1)
            self.assertEqual(r["referencias_operativas"],0)
    def test_marcas_fuera_alcance(self):
        with self.assertRaises(ValueError):
            ejecutar(config(),HOY,manifiesto={"Vélez":{}})
        cfg=config();cfg["piloto_comercial"]["marcas"].append("Vélez")
        with self.assertRaises(ValueError): ejecutar(cfg,HOY)
