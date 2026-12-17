import json, unittest
from pathlib import Path
from colector.actualizar import validar
ROOT=Path(__file__).resolve().parents[1]
class Datos(unittest.TestCase):
    def test_composicion_y_fuente(self):
        data=json.loads((ROOT/"sitio/datos/estado.json").read_text())
        for p in data["productos"]:
            self.assertEqual(sum(p["materials"].values()),100)
            self.assertTrue(p["url"].startswith("https://"))
            self.assertTrue(p["price"] is None or 0<=p["price"]<=p["original"])
    def test_trm(self):
        self.assertEqual(validar([{"valor":"4200.34","vigenciadesde":"2026-12-17","vigenciahasta":"2026-12-17"}])[0]["valor"],"4200.34")
        with self.assertRaises(ValueError): validar([])
        with self.assertRaises(ValueError): validar([{"valor":"-1","vigenciadesde":"2026-12-17","vigenciahasta":"2026-12-17"}])
if __name__=="__main__":unittest.main()
