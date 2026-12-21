import unittest
from colector.reglas_robots import Robots
from colector.mapas_catalogo import analizar,resumen
HOST="https://example.com"
NS="http://www.sitemaps.org/schemas/sitemap/0.9"
def mapa(tipo,entrada,urls):
    return (f'<{tipo} xmlns="{NS}">'+''.join(f'<{entrada}><loc>{u}</loc></{entrada}>' for u in urls)+f'</{tipo}>').encode()

class Pruebas(unittest.TestCase):
    def test_grupos_repetidos(self):
        r=Robots("User-agent: *\nDisallow: /secure/\n\nUser-agent: *\nDisallow: /*?\nAllow: /*?page=\n")
        self.assertFalse(r.permite(HOST+"/secure/"))
        self.assertFalse(r.permite(HOST+"/api?q=camisa"))
        self.assertTrue(r.permite(HOST+"/camisa/p"))
        self.assertTrue(r.permite(HOST+"/camisas?page=2"))
    def test_fin_y_agente(self):
        r=Robots("User-agent: *\nDisallow: /\nUser-agent: Trama-DE-Lab\nAllow: /\nDisallow: /*.aspx$\n")
        self.assertTrue(r.permite(HOST+"/camisa/p"))
        self.assertFalse(r.permite(HOST+"/test.aspx"))
        self.assertTrue(r.permite(HOST+"/test.aspx/p"))
    def test_empate(self):
        self.assertTrue(Robots("User-agent: *\nDisallow: /a\nAllow: /a\n").permite(HOST+"/a"))
    def test_mapa(self):
        a=analizar(mapa("sitemapindex","sitemap",[HOST+"/sitemap/product-0.xml",HOST+"/sitemap/category-0.xml"]),HOST)
        self.assertEqual(a["links"],{HOST+"/sitemap/product-0.xml"})
    def test_dedup(self):
        a=mapa("urlset","url",[HOST+"/camisa/p",HOST+"/camisa/p","https://other.example/p",HOST+"/categoria"])
        b=mapa("urlset","url",[HOST+"/camisa/p",HOST+"/jean/p"])
        r,links=resumen([a,b],HOST)
        self.assertEqual(r["entradas_fichas"],6)
        self.assertEqual(r["enlaces_unicos"],2)
        self.assertEqual(r["duplicados"],2)
        self.assertEqual(r["fuera_origen"],1)
        self.assertFalse(r["referencias_reales_verificadas"])
    def test_xml_entidades(self):
        with self.assertRaises(ValueError): analizar(b'<!DOCTYPE xml [<!ENTITY a "x">]><xml/>',HOST)
