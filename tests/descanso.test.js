'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { cargarApp } = require('./cargar-app');

test('descanso por defecto según el grupo muscular', () => {
  const a = cargarApp();
  const grande = Object.values(a.RUT).flatMap(r => r.ej).find(e => ['Cuádriceps', 'Pecho', 'Espalda'].includes(a.grupo(e[0])));
  assert.strictEqual(a.descDef(grande[0]), 150);
  assert.strictEqual(a.descDef('Ejercicio inventado'), 105);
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
