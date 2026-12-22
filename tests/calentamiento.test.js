'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./cargar-app');
const plano = x => JSON.parse(JSON.stringify(x));

test('calentamiento de torso: general + pecho, espalda y hombro, sin repetir', () => {
  const a = cargarApp();
  a.nuevaSesion('torsoA');
  const l = plano(a.calentamiento(a.C));
  const ks = l.map(x => x.k);
  assert.equal(ks[0], 'cardio');
  assert.ok(ks.includes('rotext') && ks.includes('brect') && ks.includes('latp'));
  assert.ok(!ks.includes('birddog'), 'sin core lumbar en torso');
  assert.equal(new Set(ks).size, ks.length);
  assert.ok(l.length <= 6);
});

test('calentamiento de pierna incluye core sin carga lumbar', () => {
  const a = cargarApp();
  a.nuevaSesion('piernaA');
  const ks = plano(a.calentamiento(a.C)).map(x => x.k);
  assert.ok(ks.includes('birddog'));
  assert.ok(ks.includes('goblet'));
});

test('series de aproximación: 50, 70 y 85% redondeado al incremento', () => {
  const a = cargarApp();
  const ap = plano(a.aproximacion({ nombre: 'Press de piernas', series: [{ kg: 110, tipo: 'normal' }] }));
  assert.deepEqual(ap, [{ kg: 55, reps: 10 }, { kg: 75, reps: 5 }, { kg: 95, reps: 3 }]);
  const m = plano(a.aproximacion({ nombre: 'Press inclinado con mancuernas (c/u)', series: [{ kg: 28, tipo: 'normal' }] }));
  assert.deepEqual(m.map(x => x.kg), [14, 20, 24]);
  assert.deepEqual(plano(a.aproximacion({ nombre: 'X', series: [{ kg: null }] })), []);
});

test('marcar el calentamiento no cuenta como sesión con contenido', () => {
  const a = cargarApp();
  a.nuevaSesion('torsoB');
  a.C.calentamiento = ['cardio'];
  assert.ok(a.vacia(a.C));
  assert.match(a.cardCal(), /class="card warm"/);
});

test('audio del descanso: WAV válido del largo pedido, con pitidos al final', async () => {
  const a = cargarApp();
  const blob = a.wavDescanso(90);
  const b = new Uint8Array(await blob.arrayBuffer());
  assert.equal(String.fromCharCode(...b.slice(0, 4)), 'RIFF');
  const n = b.length - 44;
  assert.equal(n, Math.round(8000 * 91.3));
  assert.equal(b[44 + 8000 * 45], 128, 'silencio a mitad del descanso');
  const fin = b.slice(44 + 8000 * 90, 44 + 8000 * 90 + 1500);
  assert.ok(fin.some(x => Math.abs(x - 128) > 50), 'pitido al terminar');
});
