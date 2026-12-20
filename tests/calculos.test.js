'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarApp, S } = require('./cargar-app');

const plano = x => JSON.parse(JSON.stringify(x));

test('la app carga sin errores fuera de claude.ai', () => {
  const a = cargarApp();
  assert.match(a.status(), /Sin base de datos|Conectando/);
});

test('series efectivas: excluye calentamiento y no confirmadas', () => {
  const { efect } = cargarApp();
  assert.ok(efect(S(50, 10)));
  assert.ok(efect(S(50, 10, { tipo: 'fallo' })));
  assert.ok(efect(S(50, 10, { tipo: 'drop' })));
  assert.ok(efect({ kg: 50, reps: 10, tipo: 'normal' }), 'Hevy no trae ok: cuenta como hecha');
  assert.ok(!efect(S(50, 10, { tipo: 'calentamiento' })));
  assert.ok(!efect(S(50, 10, { ok: false })));
  assert.ok(!efect(S(50, null)));
  assert.ok(!efect(S(50, 0)));
});

test('1RM estimado con Epley', () => {
  const { e1 } = cargarApp();
  assert.equal(e1(100, 10), 100 * (1 + 10 / 30));
  assert.equal(Math.round(e1(60, 8)), 76);
  assert.equal(e1(100, 1), 100, 'una repetición = el peso levantado');
});

test('meta de peso: arranque en semanas 1-2, +10% y subidas después', () => {
  const { meta, RUT } = cargarApp();
  const prensa = RUT.piernaA.ej[0]; // 110 kg, sube 10 cada 2 semanas
  assert.equal(meta(prensa, '2026-12-14'), 110);
  assert.equal(meta(prensa, '2026-12-27'), 110);
  assert.equal(meta(prensa, '2026-12-28'), 120); // sem 3: 110/0,9 = 122 → 120
  assert.equal(meta(prensa, '2027-01-04'), 120); // sem 4
  assert.equal(meta(prensa, '2027-01-11'), 130); // sem 5
  const smith = RUT.torsoB.ej[0]; // 65, sube 2,5 cada 3 semanas
  assert.equal(meta(smith, '2026-12-28'), 72.5);
  assert.equal(meta(smith, '2027-01-18'), 75); // sem 6
});

test('grupo muscular de los ejercicios de la rutina', () => {
  const { grupo, RUT } = cargarApp();
  const esperado = {
    'Press de piernas': 'Cuádriceps', 'Extensión de pierna': 'Cuádriceps', 'Curl de piernas acostado': 'Isquios',
    'Empuje de cadera (máquina)': 'Glúteos', 'Elevación de gemelos sentado': 'Gemelos', 'Curl de piernas sentado': 'Isquios', 'Elevación de gemelos de pie': 'Gemelos', 'Vuelos posteriores (polea)': 'Hombro posterior',
    'Press inclinado en Smith': 'Pecho', 'Mariposa (pec deck)': 'Pecho', 'Jalón al pecho agarre cerrado': 'Espalda',
    'Remo con apoyo de pecho (mancuernas, c/u)': 'Espalda', 'Elevación lateral en polea': 'Hombro lateral',
    'Extensión de tríceps sobre la cabeza (polea)': 'Tríceps', 'Curl predicador (barra)': 'Bíceps', 'Sentadilla en máquina': 'Cuádriceps',
    'Abducción de cadera (máquina)': 'Glúteos', 'Press inclinado con mancuernas (c/u)': 'Pecho', 'Press de pecho (máquina)': 'Pecho',
    'Jalón al pecho (polea)': 'Espalda', 'Remo sentado (máquina)': 'Espalda', 'Extensión de tríceps a un brazo (polea)': 'Tríceps',
    'Curl martillo en polea': 'Bíceps', 'Vuelos posteriores (máquina)': 'Hombro posterior', 'Elevación lateral con mancuerna (c/u)': 'Hombro lateral',
  };
  for (const k of Object.keys(RUT)) for (const e of RUT[k].ej) assert.equal(grupo(e[0]), esperado[e[0]], e[0]);
  // nombres que vienen de Hevy
  assert.equal(grupo('Jalón de tríceps con cuerda'), 'Tríceps');
  assert.equal(grupo('Máquina para Fondos Sentado'), 'Tríceps');
  assert.equal(grupo('Remo Alto Iso-Lateral'), 'Hombro lateral');
  assert.equal(grupo('Press de Hombros (Mancuerna)'), 'Hombro frontal');
  assert.equal(grupo('Curl por detrás de la espalda (Polea)'), 'Bíceps');
  assert.equal(grupo('Caminar'), null);
});

test('retroalimentación por serie: reentrada y doble progresión', () => {
  const { fbSerie } = cargarApp();
  const ex = { nombre: 'Press inclinado en Smith', series: [] };
  assert.equal(fbSerie(ex, S(60, 10, { rir: 2 }), '2026-12-15')[0], 'g');
  assert.equal(fbSerie(ex, S(60, 10, { rir: 1 }), '2026-12-15')[0], 'w');
  assert.equal(fbSerie(ex, S(60, 7, { rir: 1 }), '2027-01-05')[0], 'x');
  assert.match(fbSerie(ex, S(60, 13, { rir: 2 }), '2027-01-05')[1], /Pasaste el tope/);
  assert.equal(fbSerie(ex, S(60, 10, { tipo: 'calentamiento' }), '2027-01-05'), null);
});

function sesion(id, fecha, ejercicios, extra = {}) {
  return [id, { fecha, inicio: fecha + 'T18:00', estado: 'terminada', origen: 'app', rutina: null, ejercicios, ...extra }];
}

test('doble progresión: sube cuando todas las series llegan al tope', () => {
  const a = cargarApp();
  const ex = { nombre: 'Press inclinado en Smith', series: [S(70, 12, { rir: 1 }), S(70, 12, { rir: 2 }), S(70, 12, { rir: 1 })] };
  assert.match(a.fbEjercicio(ex, '2027-01-05', 'x')[1], /Sube 2,5 kg/);
  const ex2 = { nombre: 'Press inclinado en Smith', series: [S(70, 12), S(70, 10), S(70, 9)] };
  assert.match(a.fbEjercicio(ex2, '2027-01-05', 'x')[1], /Repite 70 kg y suma reps/);
});

test('volumen semanal por músculo y sesiones por semana', () => {
  const a = cargarApp();
  a.SES.set(...sesion('s1', '2027-01-04', [
    { nombre: 'Press de pecho (máquina)', series: [S(60, 10), S(60, 10), S(40, 10, { tipo: 'calentamiento' })] },
    { nombre: 'Jalón al pecho (polea)', series: [S(70, 10), S(70, 10, { ok: false })] },
  ]));
  a.SES.set(...sesion('s2', '2027-01-10', [{ nombre: 'Mariposa (pec deck)', series: [S(70, 10)] }]));
  a.SES.set(...sesion('s3', '2027-01-11', [{ nombre: 'Mariposa (pec deck)', series: [S(70, 10)] }]));
  const v = plano(a.volumen('2027-01-04'));
  assert.equal(v['Pecho'], 3);
  assert.equal(v['Espalda'], 1);
  assert.equal(a.sesSemana('2027-01-06').length, 2);
});

test('series sin peso (dominadas, fondos) cuentan para el volumen pero no para el 1RM', () => {
  const a = cargarApp();
  a.SES.set(...sesion('s1', '2027-01-04', [
    { nombre: 'Dominada', series: [{ kg: null, reps: 8, tipo: 'normal' }, { kg: null, reps: 6, tipo: 'normal' }] },
    { nombre: 'Fondo de Tríceps', series: [{ kg: null, reps: 12, tipo: 'normal' }] },
  ]));
  const v = plano(a.volumen('2027-01-04'));
  assert.equal(v['Espalda'], 2);
  assert.equal(v['Tríceps'], 1);
  assert.equal(a.sesSemana('2027-01-04').length, 1);
  assert.ok(a.cuenta({ kg: null, reps: 8, tipo: 'normal' }));
  assert.ok(!a.efect({ kg: null, reps: 8, tipo: 'normal' }));
  assert.equal(a.serieE1('Dominada', '').length, 0);
});

test('grupo muscular: casos que antes caían en el músculo equivocado', () => {
  const { grupo } = cargarApp();
  assert.equal(grupo('Patada de Tríceps (Mancuerna)'), 'Tríceps');
  assert.equal(grupo('Patada de Glúteo (Máquina)'), 'Glúteos');
  assert.equal(grupo('Remo al Mentón (Barra)'), 'Hombro lateral');
  assert.equal(grupo('Aducción de Cadera (Máquina)'), null, 'aductores no son glúteos');
  assert.equal(grupo('Abducción de cadera (máquina)'), 'Glúteos');
});

test('validación de números ingresados', () => {
  const { numCampo } = cargarApp();
  assert.equal(numCampo('kg', '62.5'), 62.5);
  assert.equal(numCampo('kg', '0'), 0, 'peso corporal');
  assert.equal(numCampo('kg', '-5'), null);
  assert.equal(numCampo('kg', ''), null);
  assert.equal(numCampo('reps', '10'), 10);
  assert.equal(numCampo('reps', '8.5'), null);
  assert.equal(numCampo('reps', '-1'), null);
  assert.equal(numCampo('sueno', '7.5'), 7.5);
  assert.equal(numCampo('sueno', '30'), null);
  assert.equal(numCampo('kg', 'abc'), null);
});

test('documentos incompletos no rompen las vistas', () => {
  const a = cargarApp();
  const malos = [
    { fecha: '2027-01-04' },                                   // sin ejercicios
    { inicio: '2027-01-05T10:00', ejercicios: [{ nombre: 'Mariposa (pec deck)' }] }, // sin fecha ni series
    { fecha: '2027-01-06', ejercicios: [null, { series: [null, { kg: 50, reps: 10 }] }] },
    { titulo: 'sin fecha' },
  ];
  malos.forEach((d, i) => { const n = a.normSes(d); if (n) a.SES.set('m' + i, n); });
  assert.equal(a.SES.size, 3, 'el documento sin fecha se ignora');
  assert.equal(a.SES.get('m1').fecha, '2027-01-05');
  assert.doesNotThrow(() => a.lista());
  assert.doesNotThrow(() => a.volumen('2027-01-04'));
  assert.doesNotThrow(() => a.renderHist());
  assert.doesNotThrow(() => a.renderProgreso());
});

test('el texto guardado se escapa al mostrarlo', () => {
  const a = cargarApp();
  a.SES.set('x', a.normSes({ fecha: '2027-01-04', energia: '<img src=x onerror=alert(1)>', ejercicios: [{ nombre: 'Mariposa (pec deck)', dolor: '<b>7</b>', zona: 'Hombro', series: [] }] }));
  a.renderProgreso();
  assert.ok(!a.el('v-progreso').innerHTML.includes('<b>7</b>'));
});

test('el promedio de constancia no cuenta la semana en curso (incompleta)', () => {
  const a = cargarApp();
  const l0 = a.lunes(a.hoy());
  for (let k = 1; k <= 8; k++) for (let d = 0; d < 4; d++) {
    const f = a.addD(l0, -7 * k + d);
    a.SES.set(`w${k}d${d}`, a.normSes({ fecha: f, ejercicios: [{ nombre: 'Mariposa (pec deck)', series: [{ kg: 70, reps: 10, tipo: 'normal' }] }] }));
  }
  a.renderProgreso();
  assert.match(a.el('v-progreso').innerHTML, /Vas en ritmo: 4 sesiones por semana/);
});

test('alerta de dolor: cuenta repeticiones por zona y pide la zona si falta', () => {
  const a = cargarApp();
  a.SES.set('p1', a.normSes({ fecha: '2027-01-04', ejercicios: [{ nombre: 'Mariposa (pec deck)', dolor: 3, zona: 'Hombro', series: [] }] }));
  a.SES.set('p2', a.normSes({ fecha: '2027-01-05', ejercicios: [{ nombre: 'Remo sentado (máquina)', dolor: 2, zona: '', series: [] }] }));
  assert.match(a.fbDolor({ dolor: 4, zona: 'Hombro' }, 'nueva')[1], /2ª vez que anotas molestia en hombro/);
  const sinZona = a.fbDolor({ dolor: 2, zona: '' }, 'nueva')[1];
  assert.doesNotMatch(sinZona, /molestia en \./);
  assert.match(sinZona, /Marca la zona/);
  assert.equal(a.fbDolor({ dolor: 2, zona: 'Espalda baja' }, 'nueva')[0], 'x');
});

test('lista() se actualiza al agregar o borrar sesiones', () => {
  const a = cargarApp();
  a.SES.set('a', a.normSes({ fecha: '2027-01-04', ejercicios: [] }));
  assert.equal(a.lista().length, 1);
  assert.equal(a.lista(), a.lista(), 'sin cambios reutiliza la misma lista');
  a.SES.set('b', a.normSes({ fecha: '2027-01-06', ejercicios: [] }));
  assert.deepEqual(plano(a.lista().map(s => s.id)), ['b', 'a']);
  a.SES.delete('b');
  assert.deepEqual(plano(a.lista().map(s => s.id)), ['a']);
});

test('récord: supera el mejor 1RM estimado previo del ejercicio', () => {
  const a = cargarApp();
  a.SES.set(...sesion('v', '2026-12-01', [{ nombre: 'Press de pecho (máquina)', series: [S(60, 10), S(60, 8)] }]));
  const ex = { nombre: 'Press de pecho (máquina)', series: [S(60, 10), S(62.5, 10), S(62.5, 9)] };
  assert.equal(a.esRecord(ex, 0, 'hoy'), false, 'igualar no es récord');
  assert.equal(a.esRecord(ex, 1, 'hoy'), true);
  ex.series[1].pr = true;
  assert.equal(a.esRecord(ex, 2, 'hoy'), false, 'peor que la serie récord de hoy');
  assert.equal(a.esRecord({ nombre: 'Nuevo', series: [S(20, 10)] }, 0, 'hoy'), false, 'sin historial no hay récord');
  assert.equal(a.esRecord({ nombre: 'Press de pecho (máquina)', series: [S(80, 10, { tipo: 'calentamiento' })] }, 0, 'hoy'), false);
});
