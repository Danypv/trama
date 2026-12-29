import datetime as dt
import unittest
from colector.indice_web import transformar, merge

HOY=dt.date(2026,12,29)
BASE={"url":"https://www.chevignon.com.co/jean-slim-fit-para-hombre-339g004-azu154020/p",
      "age":"today","h":"L172: # Jean Slim Fit para Hombre","p":"L176: $ 349.900$ 174.950",
      "ref":"L174: REF: 339G004","mat":"L123: Prenda: 98% Algodon 2% Elastano"}

class Indice(unittest.TestCase):
    def test_precio_referencia_y_estado(self):
        r=transformar(BASE,HOY)
        self.assertEqual((r["referencia"],r["codigo_variante_observado"],r["precio_observado_COP"],r["precio_base_mostrado_COP"]),("339G004","AZU154020",174950,349900))
        self.assertEqual(r["estado_precio"],"indexado_no_confirmado_en_vivo")
        self.assertEqual(r["publicado_en_trama"],"no")
    def test_edad_dominio_y_precio_rechazados(self):
        for field,value in [("age","last month"),("url","https://otra.example.com/x/p"),("p","Envío gratis desde $ 399.900"),("p","$ 0"),("p","$ 349.900,50")]:
            with self.subTest(field=field,value=value),self.assertRaises(ValueError): transformar({**BASE,field:value},HOY)
    def test_genero_no_inferido(self):
        with self.assertRaises(ValueError): transformar({**BASE,"h":"L172: # Jean Slim Fit"},HOY)
    def test_variantes_no_referencias(self):
        segunda={**BASE,"url":BASE["url"].replace("azu154020","neg194004")}
        rows,report=merge([BASE,segunda,BASE],HOY,[])
        self.assertEqual(report["variantes_acumuladas"],2)
        self.assertEqual(report["referencias_acumuladas"],1)
        self.assertEqual(report["duplicadas"],1)
    def test_marca_distinta_y_copia_vieja(self):
        rows,report=merge([BASE,{**BASE,"age":"last month"},{**BASE,"url":"https://www.velez.com.co/x/p"}],HOY,[])
        self.assertEqual(len(rows),1)
        self.assertEqual(sum(report["rechazos"].values()),2)
    def test_polo_no_camiseta(self):
        r=transformar({**BASE,"h":"L172: # Camiseta Polo para Hombre"},HOY)
        self.assertEqual(r["categoria"],"Polos")
    def test_material_incompleto_no_se_inventa(self):
        r=transformar({**BASE,"mat":"L123: Prenda: 95% Algodon"},HOY)
        self.assertEqual(r["composicion_declarada"],"")
