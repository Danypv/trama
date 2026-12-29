import datetime as dt
import unittest
from copy import deepcopy
from colector.feeds_catalogo import importar

HOY=dt.date(2026,12,29)
FECHA=HOY.isoformat()
CONFIG={"catalogos":[{"marca":"Ejemplo","url":"https://example.com/","importacion_autorizada":True,
 "feed_autorizado":{"formatos":["csv","tsv","rss"],"permiso_ref":"prueba-sintetica","mercado_moneda":"CO/COP","alcance_publicacion":"campos_publicos_autorizados"}}]}
CAB="brand,ref,variant,name,category,url,date,channel,currency,price,original,color,size,gender,materials\n"
FILA=f'Ejemplo,R1,S1,Camisa,Hombre/Camisas,https://example.com/p,{FECHA},web oficial,COP,80000,100000,Azul,M,Hombre,"{{""Algodón"":100}}"\n'
RSS=b'''<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><item>
<g:id>S1</g:id><g:item_group_id>R1</g:item_group_id><g:brand>Ejemplo</g:brand><title>Camisa</title>
<link>https://example.com/p</link><g:product_type>Hombre / Camisas</g:product_type><g:price>100000 COP</g:price>
<g:sale_price>80000 COP</g:sale_price><g:color>Azul</g:color><g:size>M</g:size></item></channel></rss>'''

class Feeds(unittest.TestCase):
    def imp(self,raw,fmt="csv",cfg=CONFIG):
        return importar(raw,fmt,"Ejemplo",cfg,FECHA,HOY)
    def test_csv_variantes_calidad(self):
        lote,res=self.imp((CAB+FILA+FILA+FILA.replace("S1","S2").replace(",M,",",L,")).encode())
        self.assertEqual(res["observaciones"],2)
        self.assertEqual(res["referencias_de_catalogo"],1)
        self.assertEqual(res["duplicados_identicos"],1)
        self.assertEqual(res["con_composicion"],2)
        self.assertFalse(res["publicado"])
        self.assertEqual(lote["productos"][0]["color"],"Azul")
    def test_conflicto(self):
        with self.assertRaises(ValueError): self.imp((CAB+FILA+FILA.replace("80000","70000")).encode())
    def test_rss(self):
        lote,res=self.imp(RSS,"rss")
        self.assertEqual(lote["productos"][0]["ref"],"R1")
        self.assertEqual(lote["productos"][0]["variant"],"S1")
        self.assertEqual(lote["productos"][0]["price"],80000)
        self.assertEqual(lote["productos"][0]["original"],100000)
    def test_rss_programada(self):
        raw=RSS.replace(b"</item>",b"<g:sale_price_effective_date>2026-12-31</g:sale_price_effective_date></item>")
        self.assertIsNone(self.imp(raw,"rss")[0]["productos"][0]["price"])
    def test_moneda(self):
        with self.assertRaises(ValueError): self.imp(RSS.replace(b"COP",b"USD"),"rss")
    def test_fecha(self):
        with self.assertRaises(ValueError): self.imp((CAB+FILA.replace(FECHA,"2026-12-20")).encode())
    def test_sin_permiso(self):
        cfg=deepcopy(CONFIG)
        cfg["catalogos"][0]["feed_autorizado"]["permiso_ref"]=None
        with self.assertRaises(ValueError): self.imp((CAB+FILA).encode(),cfg=cfg)
    def test_fuera_dominio(self):
        with self.assertRaises(ValueError): self.imp(RSS.replace(b"example.com",b"other.example"),"rss")
    def test_columnas_no_admitidas(self):
        with self.assertRaises(ValueError): self.imp((CAB.strip()+",cost\n"+FILA.strip()+",100\n").encode())
    def test_xml_entidades(self):
        with self.assertRaises(ValueError): self.imp(b'<!DOCTYPE rss [<!ENTITY a "x">]>'+RSS,"rss")
