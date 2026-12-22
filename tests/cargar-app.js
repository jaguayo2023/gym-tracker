// Carga el <script> de index.html en Node con un DOM mínimo de mentira,
// para probar los cálculos sin navegador y sin dependencias externas.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const SCRIPT = HTML.match(/<script>([\s\S]*?)<\/script>/)[1];

function elemento() {
  const clases = new Set();
  return {
    innerHTML: '', textContent: '', value: '', style: {}, dataset: {},
    classList: {
      add: c => clases.add(c), remove: c => clases.delete(c),
      toggle: (c, on) => (on ?? !clases.has(c)) ? clases.add(c) : clases.delete(c),
      contains: c => clases.has(c),
    },
    addEventListener() {}, removeEventListener() {}, focus() {}, scrollIntoView() {}, appendChild() {}, remove() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
    setAttribute() {}, querySelector: () => elemento(), closest: () => null,
    set onclick(f) {}, set onchange(f) {},
  };
}

// opciones: { localStorage: objeto inicial, claude: objeto global `claude` }
function cargarApp(opciones = {}) {
  const els = new Map();
  const store = new Map(Object.entries(opciones.localStorage || {}));
  let api = null;
  const ctx = {
    console, Date, Math, JSON, Map, Set, Promise, Number, String, Array, Object, RegExp, Error,
    Blob, Uint8Array, DataView, URL,
    setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout, setInterval: () => 0, clearInterval() {},
    document: { addEventListener() {}, hidden: false, getElementById: id => { if (!els.has(id)) els.set(id, elemento()); return els.get(id); }, activeElement: null, body: elemento(), createElement: () => elemento() },
    matchMedia: () => ({ matches: true }), // "reducir movimiento": sin animaciones en los tests
    navigator: {}, requestAnimationFrame: f => setTimeout(f, 0),
    location: { hash: '' },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    addEventListener() {}, scrollTo() {},
    ResizeObserver: class { observe() {} disconnect() {} },
    __ENTRENO_TEST__: a => { api = a; },
  };
  if (opciones.claude) ctx.claude = opciones.claude;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(SCRIPT, ctx, { filename: 'index.html' });
  if (!api) throw new Error('index.html no expuso el gancho de tests');
  api.localStorage = store;
  api.el = id => ctx.document.getElementById(id);
  return api;
}

// Serie de ejemplo
const S = (kg, reps, extra = {}) => ({ kg, reps, rir: null, tipo: 'normal', ok: true, ...extra });

module.exports = { cargarApp, S, SCRIPT };
