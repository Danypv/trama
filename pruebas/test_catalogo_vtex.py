import datetime as dt
import unittest
from copy import deepcopy
from unittest.mock import Mock
from colector.catalogo_vtex import convertir, cosecha_autorizada

HOY = dt.date(2026,12,21)
FECHA = HOY.isoformat()
CONFIG = {"catalogos":[{"marca":"Ejemplo","url":"https://example.com/","importacion_autorizada":True,
    "piloto_vtex":{"mercado_moneda_confirmados":"CO/COP","permiso_ref":"fixture-sintetica",
    "automatizacion_autorizada":True,"urls_aprobadas":["https://example.com/api/catalogo?pagina=1"]}}]}
PRODUCTO = {"brand":"Ejemplo","productReference":"R1","productName":"Camisa","link":"/camisa/p",
    "categories":["/Hombre/","/Hombre/Camisas/"],"items":[{"itemId":"11","sellers":[{"sellerDefault":True,
    "commertialOffer":{"Price":100000,"ListPrice":120000,"AvailableQuantity":1}}]},
    {"itemId":"12","sellers":[{"sellerDefault":True,"commertialOffer":{"Price":100000,"AvailableQuantity":0}}]}]}

class Piloto(unittest.TestCase):
    def convertir(self, payloads, config=CONFIG):
        return convertir(payloads,"Ejemplo",config,FECHA,HOY)

    def test_variantes_y_duplicados(self):
        lote, res = self.convertir([{"products":[PRODUCTO]}, [PRODUCTO]])
        self.assertEqual(res["referencias_unicas"],1)
        self.assertEqual(res["variantes_validas"],2)
        self.assertEqual(res["duplicados"],2)
        self.assertEqual(lote["productos"][0]["price"],100000)
        self.assertIsNone(lote["productos"][1]["price"])
        self.assertEqual(lote["productos"][0]["category"],"Hombre/Camisas")
        self.assertFalse(res["publicado"])

    def test_conflicto_no_elegido_arbitrariamente(self):
        p = deepcopy(PRODUCTO)
        p["items"][0]["sellers"][0]["commertialOffer"]["Price"] = 90000
        lote,res=self.convertir([[PRODUCTO,p]])
        self.assertEqual(res["conflictos_descartados"],1)
        self.assertEqual(len(lote["productos"]),1)

    def test_sin_autorizacion(self):
        config=deepcopy(CONFIG)
        config["catalogos"][0]["importacion_autorizada"]=False
        fetch=Mock()
        with self.assertRaises(ValueError):
            cosecha_autorizada(config,"Ejemplo",fetch)
        fetch.assert_not_called()

    def test_robots_bloquea_sin_consultar_api(self):
        fetch=Mock(return_value=b"User-agent: *\nDisallow: /api/")
        with self.assertRaises(ValueError):
            cosecha_autorizada(CONFIG,"Ejemplo",fetch,lambda _:None)
        self.assertEqual(fetch.call_count,1)

    def test_red_aprobada(self):
        fetch=Mock(side_effect=[b"User-agent: *\nAllow: /",b'{"products":[]}'])
        self.assertEqual(cosecha_autorizada(CONFIG,"Ejemplo",fetch,lambda _:None),[{"products":[]}])
        self.assertEqual(fetch.call_count,2)

    def test_rechaza_dominio_ajeno(self):
        p=deepcopy(PRODUCTO)
        p["link"]="https://otro.example/camisa/p"
        lote,res=self.convertir([[p]])
        self.assertEqual(lote["productos"],[])
        self.assertEqual(res["errores"]["producto inválido"],1)

    def test_sin_moneda_confirmada(self):
        cfg=deepcopy(CONFIG)
        cfg["catalogos"][0]["piloto_vtex"]["mercado_moneda_confirmados"]=None
        with self.assertRaises(ValueError):
            self.convertir([[PRODUCTO]],cfg)
