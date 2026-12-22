'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { cargarApp } = require('./cargar-app');

test('descanso por defecto: 2:30 en compuestos y 1:30 en aislamientos', () => {
  const a = cargarApp();
  for (const n of ['Press de piernas', 'Press inclinado en Smith', 'Jalón al pecho (polea)', 'Remo sentado (máquina)', 'Sentadilla en máquina'])
    assert.strictEqual(a.descDef(n), 150, n);
  for (const n of ['Mariposa (pec deck)', 'Extensión de pierna', 'Curl de piernas sentado', 'Extensión de tríceps sobre la cabeza (polea)', 'Elevación de gemelos de pie', 'Ejercicio inventado'])
    assert.strictEqual(a.descDef(n), 90, n);
});

test('el descanso elegido se recuerda por ejercicio, incluido apagado', () => {
  const a = cargarApp();
  a.guardaDesc('Curl', 90);
  a.guardaDesc('Plancha', 0);
  assert.strictEqual(a.descDef('Curl'), 90);
  assert.strictEqual(a.descDef('Plancha'), 0);
  assert.strictEqual(a.descEj({ nombre: 'Curl' }), 90);
  assert.strictEqual(a.descEj({ nombre: 'Curl', descanso: 45 }), 45);
});
