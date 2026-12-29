import unittest
from colector.importar_catalogo import verificar_alcance_piloto
from colector.catalogo_vtex import cosecha_autorizada
from colector.feeds_catalogo import permiso
from unittest.mock import Mock

class Alcance(unittest.TestCase):
    def setUp(self):
        self.cfg={"piloto_comercial":{"marcas":["Chevignon","Levi's","Americanino"]},"catalogos":[]}

    def test_tres_marcas(self):
        for m in self.cfg["piloto_comercial"]["marcas"]: verificar_alcance_piloto(self.cfg,m)
        with self.assertRaises(ValueError): verificar_alcance_piloto(self.cfg,"Vélez")

    def test_sin_red_fuera_piloto(self):
        fetch=Mock()
        with self.assertRaisesRegex(ValueError,"fuera del piloto"): cosecha_autorizada(self.cfg,"Vélez",fetch)
        fetch.assert_not_called()

    def test_feed_fuera_piloto(self):
        with self.assertRaisesRegex(ValueError,"fuera del piloto"): permiso(self.cfg,"Mango","csv")
