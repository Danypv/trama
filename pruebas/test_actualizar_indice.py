import datetime as dt
import unittest
from colector.indice_web import transformar
from colector.actualizar_indice import actualizar
A=dt.date(2026,12,29)
B=dt.date(2027,1,5)
E={"url":"https://www.chevignon.com.co/jean-slim-fit-para-hombre-339g004-azu154020/p","age":"today","h":"Jean Slim Fit para Hombre","p":"$349.900$174.950","ref":"REF: 339G004","mat":"98% Algodon 2% Elastano"}
class Actualizar(unittest.TestCase):
    def test_precio_nuevo_posterior(self):
        rows,r=actualizar([transformar(E,A)],[{**E,"p":"$349.900$199.450"}],B)
        self.assertEqual(rows[0]["precio_observado_COP"],199450)
        self.assertEqual(r["cambios_indexados"][0]["variacion_COP"],24500)
        self.assertEqual(r["precios_en_vivo_confirmados"],0)
    def test_solapamiento_no_reescribe(self):
        rows,r=actualizar([transformar(E,A)],[{**E,"age":"last week","p":"$349.900$199.450"}],B)
        self.assertEqual(rows[0]["precio_observado_COP"],174950)
        self.assertEqual(r["metricas"]["antiguedad_solapada_no_comparada"],1)
    def test_vencida_no_renovada(self):
        rows,r=actualizar([transformar(E,A)],[],A+dt.timedelta(days=15))
        self.assertEqual(rows,[])
        self.assertEqual(r["metricas"]["variantes_vencidas"],1)
    def test_conflicto_no_actualiza(self):
        rows,r=actualizar([transformar(E,A)],[E,{**E,"p":"$349.900$199.450"}],B)
        self.assertEqual(r["metricas"]["variantes_en_conflicto"],1)
        self.assertEqual(rows[0]["fecha_consulta"],A.isoformat())
    def test_precio_igual_refrescado(self):
        rows,r=actualizar([transformar(E,A)],[E],B)
        self.assertEqual(rows[0]["fecha_consulta"],B.isoformat())
        self.assertEqual(r["metricas"]["precio_indexado_sin_cambio"],1)
