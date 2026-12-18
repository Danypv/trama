import json, unittest, datetime as dt
from pathlib import Path
from colector.actualizar import validar, recortar_trm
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
    def test_retencion_quince_dias(self):
        hoy=dt.date(2026,12,17)
        filas=[{"valor":"4000","vigenciadesde":(hoy-dt.timedelta(days=i)).isoformat(),"vigenciahasta":(hoy-dt.timedelta(days=i)).isoformat()} for i in range(25)]
        estado={"trm":{"registros":filas}}
        recortar_trm(estado,hoy)
        self.assertEqual(len(estado["trm"]["registros"]),15)
        self.assertEqual(estado["retencion"]["desde"],"2026-12-03")
        self.assertFalse(estado["trm"]["ultima_valida_vencida"])
        recortar_trm(estado,hoy+dt.timedelta(days=16))
        self.assertEqual(estado["trm"]["registros"],[])
        self.assertTrue(estado["trm"]["ultima_valida_vencida"])
        self.assertEqual(estado["trm"]["ultima_valida"]["vigenciadesde"],"2026-12-17")
    def test_retencion_respeta_vigencia(self):
        estado={"trm":{"registros":[{"valor":"4000","vigenciadesde":"2026-12-01","vigenciahasta":"2026-12-03"}]}}
        recortar_trm(estado,dt.date(2026,12,17))
        self.assertEqual(len(estado["trm"]["registros"]),1)
if __name__=="__main__":unittest.main()
