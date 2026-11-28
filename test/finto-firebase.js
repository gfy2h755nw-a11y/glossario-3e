/* Firestore finto, in memoria, per le prove in locale (sostituisce firebase-admin).
   Implementa solo quello che usa netlify/functions/lib/firestore.js. Caricato con: node -r ./test/finto-firebase.js */
const Module = require('module');
const DB = new Map(); // collezione → Map(id → dati)
const clona = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const col = (n) => { if (!DB.has(n)) DB.set(n, new Map()); return DB.get(n); };
function unisci(a, b) {
  const o = Object.assign({}, a || {});
  Object.keys(b || {}).forEach((k) => {
    const v = b[k];
    if (v === undefined) return;
    o[k] = v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? unisci(o[k], v) : clona(v);
  });
  return o;
}
const togliUndef = (x) => clona(x);
function snapDoc(c, id) { const d = col(c).get(id); return { id, exists: d !== undefined, data: () => clona(d), ref: ref(c, id) }; }
function ref(c, id) {
  return {
    id, _c: c, _id: id,
    async get() { return snapDoc(c, id); },
    async set(dati, o) { col(c).set(id, o && o.merge ? unisci(col(c).get(id), dati) : togliUndef(dati)); },
    async update(dati) { if (!col(c).has(id)) throw new Error('NOT_FOUND: ' + c + '/' + id); col(c).set(id, Object.assign({}, col(c).get(id), togliUndef(dati))); },
    async delete() { col(c).delete(id); }
  };
}
function query(c, filtri, lim) {
  return {
    _q: true,
    where(campo, op, val) { return query(c, filtri.concat([[campo, op, val]]), lim); },
    limit(n) { return query(c, filtri, n); },
    doc(id) { return ref(c, id == null ? Math.random().toString(36).slice(2, 12) : String(id)); },
    async get() {
      let ids = [...col(c).keys()].filter((id) => filtri.every(([k, op, v]) => {
        const x = (col(c).get(id) || {})[k];
        return op === '==' ? x === v : op === '>=' ? x >= v : op === '>' ? x > v : op === '<=' ? x <= v : op === '<' ? x < v : op === 'in' ? v.indexOf(x) >= 0 : false;
      }));
      if (lim) ids = ids.slice(0, lim);
      const docs = ids.map((id) => snapDoc(c, id));
      return { docs, empty: !docs.length, size: docs.length, forEach: (f) => docs.forEach(f) };
    }
  };
}
const fs = {
  collection: (n) => query(n, [], 0),
  settings() {},
  batch() { const op = []; return { set: (r, d, o) => op.push(() => r.set(d, o)), update: (r, d) => op.push(() => r.update(d)), delete: (r) => op.push(() => r.delete()), commit: async () => { for (const f of op) await f(); } }; },
  async runTransaction(fn) {
    const op = [];
    const tx = { get: (r) => r.get(), set: (r, d, o) => op.push(() => r.set(d, o)), update: (r, d) => op.push(() => r.update(d)), delete: (r) => op.push(() => r.delete()) };
    const out = await fn(tx); for (const f of op) await f(); return out;
  }
};
const admin = { apps: [1], initializeApp() {}, credential: { cert: () => ({}) }, firestore: () => fs };
const orig = Module._load;
Module._load = function (req, parent, isMain) { if (req === 'firebase-admin') return admin; return orig.apply(this, arguments); };
process.env.FIREBASE_SERVICE_ACCOUNT = process.env.FIREBASE_SERVICE_ACCOUNT || '{}';
global.__DB_FINTO = DB;
module.exports = { DB };
