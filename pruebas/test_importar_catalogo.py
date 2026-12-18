import datetime as dt
import unittest
from copy import deepcopy
from colector.importar_catalogo import normalizar_lote

class Importar(unittest.TestCase):
    def setUp(self):
        self.hoy=dt.date(2026,12,17)
        self.config={"catalogos":[{"marca":"Prueba","url":"https://example.com","importacion_autorizada":True}]}
        self.lote={"version":1,"mercado":"CO","marca":"Prueba","productos":[{"brand":"Prueba","ref":"TEST-001","name":"Prenda de prueba","category":"Prueba","url":"https://example.com/ficha","date":"2026-12-17","channel":"Tienda oficial","currency":"COP","price":100,"original":120,"materials":{"Algodón":80}}]}
    def validar(self):
        return normalizar_lote(self.lote,self.config,self.hoy)
    def test_admite_composicion_parcial_sin_inventar(self):
        p=self.validar()["productos"][0]
        self.assertEqual(p["materials"],{"Algodón":80})
        self.assertFalse(p["composicion_completa"])
    def test_fuente_no_autorizada(self):
        self.config["catalogos"][0]["importacion_autorizada"]=False
        with self.assertRaises(ValueError): self.validar()
    def test_fecha_fuera_de_ventana(self):
        self.lote["productos"][0]["date"]="2026-12-02"
        with self.assertRaises(ValueError): self.validar()
    def test_url_externa(self):
        self.lote["productos"][0]["url"]="https://other.example/ficha"
        with self.assertRaises(ValueError): self.validar()
    def test_duplicado(self):
        self.lote["productos"].append(deepcopy(self.lote["productos"][0]))
        with self.assertRaises(ValueError): self.validar()
    def test_sin_precio_y_materiales(self):
        self.lote["productos"][0]["price"]=None
        self.lote["productos"][0]["materials"]=None
        p=self.validar()["productos"][0]
        self.assertIsNone(p["price"])
        self.assertEqual(p["materials"],{})
    def test_no_publicar_texto_html(self):
        self.lote["productos"][0]["name"]="<script>"
        with self.assertRaises(ValueError): self.validar()
