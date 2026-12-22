'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./cargar-app');

test('rutina con el plan del informe: curl sentado y gemelos de pie', () => {
  const a = cargarApp();
  const pa = a.RUT.piernaA.ej.map(e => e[0]), pb = a.RUT.piernaB.ej.map(e => e[0]);
  assert.ok(pa.includes('Curl de piernas sentado') && !pa.includes('Curl de piernas acostado'));
  assert.ok(pa.includes('Elevación de gemelos de pie') && pb.includes('Elevación de gemelos de pie'));
  assert.equal(a.RUT.piernaB.ej.find(e => e[0] === 'Curl de piernas acostado')[1], 4);
});

test('FST-7 solo en aislamientos y uno por sesión', () => {
  const a = cargarApp();
  assert.ok(a.fstOk('Elevación lateral en polea'));
  assert.ok(!a.fstOk('Press de piernas'));
  a.nuevaSesion('torsoB');
  const i = a.C.ejercicios.findIndex(e => e.nombre === 'Elevación lateral en polea');
  const j = a.C.ejercicios.findIndex(e => e.nombre === 'Mariposa (pec deck)');
  assert.match(a.fstBox(i), /data-act="fst"/);
  assert.match(a.fstBox(i), /Recomendado/);
  a.C.ejercicios[i].series.push({ kg: 8, reps: 14, rir: 1, tipo: 'normal', ok: true, fst: 1 });
  assert.match(a.fstBox(i), /FST-7 en curso/);
  assert.equal(a.fstBox(j), '', 'otro ejercicio ya tiene FST-7');
});

test('series FST-7 suman volumen pero no progresión', () => {
  const a = cargarApp();
  const s = { kg: 8, reps: 14, rir: 1, tipo: 'normal', ok: true, fst: 1 };
  assert.equal(a.cuenta(s), true);
  assert.equal(a.efect(s), false);
});

test('tips: técnica de la ficha, intensidad y parciales donde sirven', () => {
  const a = cargarApp();
  const t = a.tipsEj({ nombre: 'Extensión de pierna', series: [] });
  assert.match(t, /Técnica 1 de/);
  assert.match(t, /medias reps en la parte estirada/);
  assert.doesNotMatch(a.tipsEj({ nombre: 'Press inclinado en Smith', series: [] }), /medias reps/);
  assert.match(a.tipsEj({ nombre: 'Press inclinado en Smith', series: [] }), /1 o 2 reps del fallo/);
  assert.match(a.tipsEj({ nombre: 'xyz', series: [] }), /Técnica/);
});

test('aviso de RIR 0 antes de la última serie de un compuesto', () => {
  const a = cargarApp();
  a.nuevaSesion('torsoA');
  const ex = { nombre: 'Press de pecho (máquina)', series: [{ kg: 60, reps: 10, rir: 0, ok: true, tipo: 'normal' }, { kg: 60, reps: null, ok: false, tipo: 'normal' }, { kg: 60, reps: null, ok: false, tipo: 'normal' }] };
  const fb = a.fbSerie(ex, ex.series[0], '2027-01-05');
  assert.match(fb[1], /antes de la última serie/);
  const ult = a.fbSerie(ex, ex.series[2], '2027-01-05');
  assert.equal(ult, null);
});
