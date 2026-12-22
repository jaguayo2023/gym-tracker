'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./cargar-app');

const ses = (a, id, fecha, origen, ej) => a.SES.set(id, a.normSes({ fecha, origen, ejercicios: ej }));

test('kilos: peso por reps, sin calentamiento, mancuernas c/u por dos', () => {
  const a = cargarApp();
  assert.equal(a.kilosEj({ nombre: 'Press de piernas', series: [{ kg: 100, reps: 10, tipo: 'normal' }, { kg: 50, reps: 10, tipo: 'calentamiento' }] }), 1000);
  assert.equal(a.kilosEj({ nombre: 'Press inclinado con mancuernas (c/u)', series: [{ kg: 20, reps: 10, tipo: 'normal' }] }), 400);
  assert.equal(a.kilosEj({ nombre: 'Press de piernas', series: [{ kg: 100, reps: 10, tipo: 'normal', ok: false }] }), 0);
});

test('Progreso cuenta solo la app; Hevy queda fuera del filtro', () => {
  const a = cargarApp();
  const l = a.lunes(a.hoy());
  ses(a, 'hevy-1', a.addD(l, -14), 'hevy', [{ nombre: 'Press de piernas', series: [{ kg: 100, reps: 10, tipo: 'normal' }] }]);
  ses(a, 'app-1', l, 'app', [{ nombre: 'Press de piernas', series: [{ kg: 110, reps: 10, tipo: 'normal' }] }]);
  assert.equal(a.inicioApp(), l);
  assert.equal(a.conFiltro(() => a.kilosSemana(a.addD(l, -14)).total), 0);
  assert.equal(a.kilosSemana(a.addD(l, -14)).total, 1000, 'sin filtro sigue en el historial');
  a.renderProgreso();
  const h = a.el('v-progreso').innerHTML;
  assert.match(h, /Volumen en kilos/);
  assert.match(h, /Semana en curso/);
});

test('veredicto: mal con menos de 5 series y pocas sesiones', () => {
  const a = cargarApp();
  const l = a.addD(a.lunes(a.hoy()), -7);
  const vol = {}; for (const m of ['Pecho','Espalda','Hombro lateral','Hombro frontal','Hombro posterior','Bíceps','Tríceps','Cuádriceps','Isquios','Glúteos','Gemelos']) vol[m] = 3;
  const v = a.veredicto([{ l, n: 1 }], l, vol);
  assert.equal(v.tit[0], 'x');
  for (const m in vol) vol[m] = 12;
  assert.equal(a.veredicto([{ l, n: 4 }], l, vol).tit[0], 'g');
});
