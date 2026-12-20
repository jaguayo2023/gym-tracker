'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./cargar-app');
const plano = x => JSON.parse(JSON.stringify(x));

test('fichas: reconoce ejercicios de la rutina y del historial', () => {
  const a = cargarApp();
  assert.equal(a.ficha('Curl de piernas acostado').grupo, 'Isquios');
  assert.match(a.ficha('Máquina para Fondos Sentado').musculos, /tr[ií]ceps/i);
  assert.equal(a.ficha('Sentadilla búlgara').grupo, a.ficha('Sentadilla Búlgara').grupo);
  assert.ok(a.ficha('Press de banca plano'));
  assert.equal(a.ficha('xyz inventado'), null);
});

test('ficha sin coincidencia ofrece búsqueda en YouTube', () => {
  const a = cargarApp();
  const h = a.htmlFicha('xyz inventado', 0);
  assert.match(h, /youtube\.com\/results/);
});

test('inicio guiado: pregunta energía y después qué hacer', () => {
  const a = cargarApp();
  a.WZ = { paso: 0, energia: null };
  a.renderInicio();
  a.WZ = { paso: 1, energia: 4 };
  a.renderInicio();
  a.nuevaSesion('torsoA');
  assert.equal(a.C.energia, 4);
  assert.equal(a.WZ.paso, 0, 'el asistente se reinicia');
});

test('sesión libre con foco guarda título y foco', () => {
  const a = cargarApp();
  a.nuevaSesion('', 'Pecho');
  assert.equal(a.C.titulo, 'Sesión libre · Pecho');
  assert.equal(a.C.foco, 'Pecho');
  assert.equal(a.C.rutina, null);
  assert.ok(Array.isArray(plano(a.sugeridosFoco('Pecho'))));
});

test('energía sola no hace que una sesión cuente como hecha', () => {
  const a = cargarApp();
  a.nuevaSesion('piernaA');
  a.C.energia = 3; a.C.sueno = 7;
  assert.equal(a.vacia(a.C), true);
});
