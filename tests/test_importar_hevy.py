"""Tests del importador de Hevy con un CSV de ejemplo inventado (no son tus datos)."""
import csv, json, os, sys, tempfile, unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'scripts'))
import importar_hevy as ih  # noqa: E402

EJEMPLO = os.path.join(AQUI, 'hevy_ejemplo.csv')


def sesiones():
    with open(EJEMPLO, encoding='utf-8') as fh:
        return dict(ih.convertir(list(csv.DictReader(fh))))


class Importador(unittest.TestCase):
    def test_fechas_e_ids(self):
        s = sesiones()
        self.assertEqual(sorted(s), ['hevy-20260303-1000', 'hevy-20261020-1830'])
        t = s['hevy-20261020-1830']
        self.assertEqual((t['fecha'], t['inicio'], t['fin']), ('2026-10-20', '2026-10-20T18:30', '2026-10-20T19:40'))
        self.assertEqual(s['hevy-20260303-1000']['fin'], '2026-03-03T10:00', 'sin hora de término usa la de inicio')

    def test_nombres_tipos_y_gimnasio(self):
        t = sesiones()['hevy-20261020-1830']
        self.assertEqual(t['ejercicios'][0]['nombre'], 'Press inclinado con mancuernas (c/u)')
        self.assertEqual(t['ejercicios'][0]['series'][0]['tipo'], 'calentamiento')
        self.assertEqual(t['gimnasio'], 'Smartfit Centro')
        p = sesiones()['hevy-20260303-1000']
        self.assertEqual(p['gimnasio'], 'Prieto Norte', 'gimnasio desde la nota del ejercicio')
        self.assertEqual(p['ejercicios'][1]['series'][0]['tipo'], 'drop')
        self.assertEqual(p['ejercicios'][0]['series'][0]['km'], 1.2)

    def test_mancuerna_total_se_divide(self):
        st = sesiones()['hevy-20261020-1830']['ejercicios'][0]['series'][1]
        self.assertEqual(st['kg'], 32)
        self.assertIn('nota', st)

    def test_mancuerna_sin_parentesis_tambien_se_divide(self):
        remo = sesiones()['hevy-20261020-1830']['ejercicios'][1]
        self.assertEqual(remo['nombre'], 'Remo con Mancuerna')
        self.assertEqual(remo['series'][0]['kg'], 32)

    def test_rir_desde_rpe(self):
        self.assertEqual([ih.rir_desde_rpe(x) for x in (10, 9.5, 9, 8.5, 8, 7.5, 6, None)], [0, 1, 1, 2, 2, 3, 4, None])
        t = sesiones()['hevy-20261020-1830']['ejercicios']
        self.assertEqual(t[0]['series'][1]['rir'], 2)  # RPE 8,5
        self.assertEqual(t[1]['series'][0]['rir'], 1)  # RPE 9,5

    def test_peso_corporal_queda_sin_kg(self):
        dom = sesiones()['hevy-20261020-1830']['ejercicios'][2]
        self.assertEqual(dom['nombre'], 'Dominada')
        self.assertIsNone(dom['series'][0]['kg'])
        self.assertEqual(dom['series'][0]['tipo'], 'fallo')

    def test_main_escribe_archivos_en_la_carpeta_de_salida(self):
        with tempfile.TemporaryDirectory() as d:
            ih.main(EJEMPLO, d)
            ids = json.load(open(os.path.join(d, 'import-ids.json')))
            self.assertEqual(len(ids), 2)
            for i in ids:
                self.assertTrue(os.path.exists(os.path.join(d, i + '.json')))


if __name__ == '__main__':
    unittest.main()
