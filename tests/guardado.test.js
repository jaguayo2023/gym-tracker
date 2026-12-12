'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp } = require('./cargar-app');

// Base de datos falsa en memoria: cada escritura queda pendiente hasta liberarla.
function dbFalsa() {
  const docs = new Map(), colas = [];
  return {
    docs, colas,
    doc: ruta => ({
      set: d => new Promise(ok => colas.push(() => { docs.set(ruta, JSON.parse(JSON.stringify(d))); ok(); })),
      delete: () => { docs.delete(ruta); return Promise.resolve(); },
    }),
    liberar: async () => { while (colas.length) { colas.shift()(); await new Promise(r => setTimeout(r, 0)); } },
  };
}

test('no se pierde el último cambio si se cierra la sesión mientras se guarda', async () => {
  const a = cargarApp();
  const db = dbFalsa();
  a.db = db;
  a.C = { id: 'app-1', fecha: '2027-01-04', inicio: '2027-01-04T18:00', estado: 'en curso', ejercicios: [], notas: 'v1' };
  a.flush();                 // primer guardado, queda en curso
  a.C.notas = 'v2';
  a.flush();                 // queda pendiente
  const ultimo = a.C;
  a.C = null;                // el usuario aprieta "Salir"
  await db.liberar();
  await db.liberar();
  assert.equal(db.docs.get('sesiones/app-1').notas, 'v2');
  assert.ok(ultimo);
});

test('lo guardado en memoria es una copia, no la sesión que se sigue editando', async () => {
  const a = cargarApp();
  const db = dbFalsa();
  a.db = db;
  a.C = { id: 'app-2', fecha: '2027-01-04', inicio: '2027-01-04T18:00', estado: 'en curso', ejercicios: [{ nombre: 'Mariposa (pec deck)', series: [] }] };
  const p = a.flush();
  await db.liberar(); await p;
  a.C.ejercicios[0].series.push({ kg: 70, reps: 10, tipo: 'normal', ok: true });
  assert.equal(a.SES.get('app-2').ejercicios[0].series.length, 0);
});

test('borrar una sesión en curso también borra su borrador local', async () => {
  const borrador = { id: 'app-3', fecha: '2027-01-04', inicio: '2027-01-04T18:00', estado: 'en curso', ejercicios: [] };
  const a = cargarApp({ localStorage: { 'entreno-borrador': JSON.stringify(borrador) } });
  await new Promise(r => setTimeout(r, 0));
  assert.ok(a.SES.has('app-3'), 'el borrador se carga al abrir');
  const db = dbFalsa();
  a.db = db;
  await a.borrarSesion('app-3');
  assert.ok(!a.SES.has('app-3'));
  assert.equal(a.localStorage.get('entreno-borrador'), undefined);
  const b = cargarApp({ localStorage: Object.fromEntries(a.localStorage) });
  await new Promise(r => setTimeout(r, 0));
  assert.ok(!b.SES.has('app-3'), 'no reaparece al recargar');
});

test('tocar dos veces la misma rutina no crea dos sesiones', () => {
  const a = cargarApp();
  a.nuevaSesion('torsoA');
  const primera = a.C.id;
  a.SES.set(primera, (({ id, ...r }) => r)(JSON.parse(JSON.stringify(a.C))));
  a.C = null;
  a.nuevaSesion('torsoA');
  assert.equal(a.C.id, primera);
  a.C = null;
  a.nuevaSesion('piernaA');
  assert.notEqual(a.C.id, primera, 'otra rutina sí crea sesión nueva');
});
