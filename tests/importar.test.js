'use strict';
// El importador de la app debe dar lo mismo que scripts/importar_hevy.py.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const { cargarApp } = require('./cargar-app');

const CSV = path.join(__dirname, 'hevy_ejemplo.csv');

test('CSV con comillas, comas y saltos de línea dentro de un campo', () => {
  const a = cargarApp();
  const f = JSON.parse(JSON.stringify(a.csvFilas('a,b\n"x, y","línea 1\nlínea 2"\n"con ""comillas""",2\n')));
  assert.deepEqual(f, [{ a: 'x, y', b: 'línea 1\nlínea 2' }, { a: 'con "comillas"', b: '2' }]);
});

test('fechas de Hevy en español, inglés e ISO', () => {
  const a = cargarApp();
  assert.deepEqual([...a.hevyFecha('20 oct 2026, 18:30')], ['2026-10-20', '18:30']);
  assert.deepEqual([...a.hevyFecha('3 Dec 2026, 7:05')], ['2026-12-03', '07:05']);
  assert.deepEqual([...a.hevyFecha('2026-12-03 07:05:00')], ['2026-12-03', '07:05']);
  assert.equal(a.hevyFecha('basura'), null);
});

test('mismo resultado que el script de Python', () => {
  const a = cargarApp();
  const js = Object.fromEntries(JSON.parse(JSON.stringify(a.hevySesiones(a.csvFilas(fs.readFileSync(CSV, 'utf8'))))));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hevy-'));
  execFileSync('python3', [path.join(__dirname, '..', 'scripts', 'importar_hevy.py'), CSV, dir]);
  const ids = JSON.parse(fs.readFileSync(path.join(dir, 'import-ids.json'), 'utf8'));
  assert.deepEqual(Object.keys(js).sort(), ids.slice().sort());
  for (const id of ids) {
    const py = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    assert.deepEqual(js[id], py, id);
  }
});
