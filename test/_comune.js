/* Strumenti comuni delle prove automatiche (banco su http://localhost:8899, Firestore finto in memoria). */
const L = require('../netlify/functions/lib/logica');
const B = 'http://localhost:8899';
let fails = 0;
const api = (p) => fetch(B + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }).then((r) => r.json());
const store = () => fetch(B + '/__store').then((r) => r.json());
const patch = (col, id, mod) => fetch(B + '/__patch', { method: 'POST', body: JSON.stringify({ col, id, mod }) });
const ck = (l, c, x) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l + (x !== undefined ? ' → ' + (typeof x === 'string' ? x : JSON.stringify(x)) : '')); };
const iso = (ms) => new Date(ms).toISOString();
const ora = (ms) => iso(Date.now() + ms);
const GIORNO = 86400000;
/* avvio: dati di prova, codice del prof. Cerrato, alunni e termini come elenchi */
async function avvio() {
  await api({ azione: 'setup', chiave: 'chiave-prova' });
  const st = await store();
  const cer = st.config.main.docenti.find((d) => d.admin || /Cerrato/.test(d.nome)).codice;
  const alunni = Object.entries(st.alunni).map(([id, a]) => Object.assign({ id }, a));
  return { st, cer, alunni };
}
/* scritto aperto adesso (partenza ieri, scadenza fra 5 giorni) */
const apriScritto = (cer, giorni) => api({ azione: 'impostazioni', codice: cer, partenza: ora(-GIORNO), scadenzaIt: ora((giorni || 5) * GIORNO) });
/* quiz aperto per 3E e 3F */
const apriQuiz = (cer, extra) => api({ azione: 'impostazioni', codice: cer, quiz: Object.assign({ scadenze: { '3E': ora(5 * GIORNO), '3F': ora(5 * GIORNO) } }, extra || {}) });
/* lettera giusta / sbagliata per un termine (dati grezzi del banco) */
async function lettera(id, giusta, l) {
  const st = await store(), t = Object.assign({ id }, st.termini[id]);
  const opz = require('../netlify/functions/lib/logica');
  // opzioni(t,l)[i] = indice della definizione mostrata alla lettera i
  for (let i = 0; i < 8; i++) { const ok = opzioniDi(t, l || 'it')[i] === opz.giusta(t); if (ok === !!giusta) return L.LETTERE[i]; }
  return 'A';
}
function opzioniDi(t, l) { return require('../netlify/functions/lib/logica').opzioniPerProva(t, l); }
const corrente = async (id) => (await store()).alunni[id].quiz.corrente;
/* browser */
async function browser() { const { chromium } = require('playwright'); return chromium.launch(); }
async function entraApp(br, codice, opz) {
  const p = await (await br.newContext(Object.assign({ viewport: { width: 1300, height: 900 } }, opz || {}))).newPage();
  p._err = []; p.on('pageerror', (e) => p._err.push(e.message));
  await p.goto(B + '/'); await p.fill('#cod', codice); await p.click('#bentra'); await p.waitForFunction(() => window.S && S.d && S.d.utente, null, { timeout: 15000 }); await p.waitForTimeout(200);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); });
  return p;
}
const fine = () => { console.log(fails ? fails + ' FALLITI' : 'TUTTO OK'); process.exit(fails ? 1 : 0); };
const errore = (e) => { console.error(e); process.exit(1); };
module.exports = { B, api, store, patch, ck, iso, ora, GIORNO, avvio, apriScritto, apriQuiz, lettera, corrente, browser, entraApp, fine, errore };
