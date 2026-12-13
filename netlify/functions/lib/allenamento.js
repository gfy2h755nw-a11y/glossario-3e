/**
 * Allenamento per l'interrogazione (pagina /allena, con il codice personale).
 * Quattro modalità: abbinamenti, scrivi il termine, parole chiave, carte; più la simulazione d'interrogazione.
 * Per ogni termine si tiene una «forza» da 0 a 5 che sale con le risposte giuste e scende con quelle sbagliate;
 * contano solo le prove controllate dall'app (le carte sono autovalutazione: decidono solo cosa riproporre).
 * Dalla forza e dai giorni passati dall'ultimo ripasso si stima la probabilità di sapere il termine, e da lì
 * la probabilità di superare l'orale (almeno 6 punti su 10 termini pescati tra quelli non suoi).
 * Tutto nel documento dell'alunno, campo «allena». Il tempo passato qui va nel registro attività (tipo «allena»).
 */
const L = require('./logica');
const CAT = require('./catalogo');
const REG = require('./regole');

const PESO = { abbina: 0.5, scrivi: 1, chiave: 1, simula: 1, parziale: 0.25 };
const MODI = ['abbina', 'scrivi', 'chiave', 'carte', 'simula'];
const P_LIV = [0.05, 0.3, 0.5, 0.68, 0.82, 0.93];
const PRONTO = 0.65;
const MAX_EVENTI = 60;
const giornoRoma = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

/* probabilità di sapere un termine: dalla forza, meno un po' per ogni giorno senza ripasso dopo i primi 2 */
function pTermine(f, now) {
  if (!f) return P_LIV[0];
  const s = Math.max(0, Math.min(5, f.s || 0)), lo = Math.floor(s), p = P_LIV[lo] + (P_LIV[Math.min(5, lo + 1)] - P_LIV[lo]) * (s - lo);
  const giorni = (now - (f.last || now)) / 86400000;
  return Math.max(0.05, p * Math.pow(0.97, Math.max(0, giorni - 2)));
}
function binom(m, n, k) {
  const C = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = r * (a - b + i) / i; return r; };
  let p = 0; for (let j = k; j <= n; j++) p += C(n, j) * Math.pow(m, j) * Math.pow(1 - m, n - j);
  return p;
}
/* stima sul bacino dell'orale (tutti i termini tranne i suoi) */
function stima(al, now, regole) {
  al = al || {}; const f = al.f || {}, miei = al.miei || {}, tot = al.pool || 0, O = (regole || REG.di({})).orale;
  let somma = 0, visti = 0, pronti = 0, sicuri = 0, fragili = 0;
  Object.keys(f).forEach((k) => { if (miei[k]) return; const p = pTermine(f[k], now); somma += p; visti++; if (p >= PRONTO) pronti++; if (p >= 0.8) sicuri++; if (p < 0.5) fragili++; });
  const media = tot ? (somma + Math.max(0, tot - visti) * P_LIV[0]) / tot : 0;
  const soglia = O.soglia != null ? O.soglia : 6, n = O.domande || 10;
  const obiettivo = Math.round(tot * 0.7);
  return { media: Math.round(media * n * 10) / 10, prob: Math.round(binom(media, n, Math.ceil(soglia)) * 100), pronti, sicuri, fragili, allenati: visti, pool: tot, obiettivo, livello: livelloDi(pronti, obiettivo) };
}
/* livelli dell'allenamento (uguali per tutti): dai termini pronti rispetto all'obiettivo (70% dei termini) */
const LIVELLI = ['Base', 'Elementare', 'Intermedio', 'Avanzato', 'Pro'], SOGLIE_LIV = [0, 0.2, 0.45, 0.7, 1];
function livelloDi(pronti, obiettivo) { const f = obiettivo ? pronti / obiettivo : 0; let i = 0; SOGLIE_LIV.forEach((x, k) => { if (f >= x) i = k; }); return i; }

/* il catalogo per lo studente: termini con definizione, quelli del suo scritto segnati (non escono all'orale) */
function catalogoPer(config, miei) {
  const cat = CAT.materializza(config).cat, aree = CAT.areeDi(config), out = []; // catalogo e aree dell'attività dello studente (3E/3F o 4E)
  Object.keys(cat).forEach((a) => cat[a].forEach((x, k) => { if (x && x[0] && x[1]) out.push({ k: a + '-' + k, a: Number(a), t: x[0], d: x[1], own: !!miei[a + '-' + k] }); }));
  return { termini: out, aree: aree.map((x, i) => ({ n: x.n != null ? x.n : i + 1, it: x.it, c: x.colore || ['#1F5FA8', '#6B4FA0', '#B4511A', '#2E7D32', '#0E7C7B', '#9A3B6B'][i % 6] })) };
}
const aperto = (config) => !!(config && config.allenamento && config.allenamento.aperto);

async function contesto(db, codice) {
  const c = String(codice == null ? '' : codice).trim().toUpperCase();
  if (!c) L.errore('Inserisci il tuo codice.');
  const config = await db.leggiConfig();
  if (!config) L.errore('Glossario non ancora configurato.');
  const a = await db.leggiAlunnoCodice(c);
  if (!a) {
    // docente: prova della pagina come uno studente (anche ad allenamento chiuso), niente viene salvato
    if ((config.docenti || []).some((d) => d.codice && String(d.codice).trim().toUpperCase() === c)) return { config, a: null, prova: true };
    L.errore('Codice non riconosciuto. Controlla di averlo scritto bene.');
  }
  if (!aperto(config)) L.errore('L\'allenamento non è ancora aperto: il professore ti dirà quando.');
  return { config, a };
}
function vista(al, now, regole) {
  al = al || {};
  const oggi = giornoRoma(now), sim = al.sim || [];
  return { f: al.f || {}, carte: al.carte || {}, stima: stima(al, now, regole), sim: sim.slice(-10), corso: al.corso || null,
    giorni: Object.keys(al.storia || {}).sort().slice(-60), oggi: al.oggi && al.oggi.g === oggi ? { giuste: al.oggi.giuste || 0 } : { giuste: 0 },
    record: sim.length ? sim.reduce((m, x) => (x.punti / (x.n || 10) > m.punti / (m.n || 10) ? x : m), sim[0]) : null };
}

async function allenaEntra(db, { codice }) {
  const { config, a, prova } = await contesto(db, codice), now = Date.now();
  if (prova) {
    const cat = catalogoPer(config, {}), st = vista({ pool: cat.termini.length }, now, REG.di(config));
    // prova del docente: «Il tuo percorso» con dati di esempio (10 giorni fa → interrogazione fra 7 giorni), così se ne vede la grafica
    const g = (k) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now + k * 86400000));
    const ob = Math.max(1, Math.round(cat.termini.length * 0.7)), fatti = [-10, -9, -7, -6, -5, -3, -2, -1], storia = {};
    fatti.forEach((k, i) => { storia[g(k)] = Math.round(ob * [0.05, 0.12, 0.2, 0.3, 0.42, 0.5, 0.62, 0.74][i]); });
    st.percorso = { dal: new Date(now - 10 * 86400000).toISOString(), orale: g(7), obiettivo: ob, giorni: fatti.map((k, i) => ({ g: g(k), min: [12, 25, 8, 30, 18, 22, 35, 15][i] })), storia, esempio: true };
    return { prova: true, nome: 'Prova del docente', classe: '', titolo: (config.edizione && config.edizione.nome) || 'Glossario', aree: cat.aree, termini: cat.termini, stato: st };
  }
  const al = Object.assign({}, a.allena || {});
  if (!al.miei) {
    const miei = {};
    (await db.terminiAlunno(a.id)).forEach((t) => { if (t.area != null) miei[t.area + '-' + L.indiceTermine(t)] = 1; });
    al.miei = miei;
  }
  const cat = catalogoPer(config, al.miei);
  const pool = cat.termini.filter((x) => !x.own).length;
  al.pool = pool;
  // «Dall'ultima volta»: lo stato all'inizio dell'accesso precedente; si salva quello di adesso per il prossimo
  const st0 = stima(al, now, REG.di(config)), prec = al.visita || null;
  al.visita = { media: st0.media, pronti: st0.pronti, prob: st0.prob, all: st0.allenati, at: new Date(now).toISOString() };
  await db.scriviAlunno(a.id, { allena: { miei: al.miei, pool: al.pool, visita: al.visita } }); // solo questi campi: il resto lo scrivono gli esiti
  const vv = vista(al, now, REG.di(config)); vv.prec = prec;
  // minuti di allenamento davvero giocati (gli stessi che vede il docente)
  let rie = null; try { rie = require('./attivita').riepilogo(await db.attivitaAlunno(a.id), now); vv.minuti = rie.minutiAllena || 0; } catch (e) { vv.minuti = 0; }
  // «Il tuo percorso» (12/12/2026): giorni di preparazione, livello di ogni giorno, data dell'interrogazione (solo il giorno)
  const sto = {}; Object.keys(al.storia || {}).forEach((g) => { sto[g] = (al.storia[g] || {}).pronti || 0; });
  vv.percorso = { dal: (config.allenamento || {}).dal || null, orale: (a.orale_piano && a.orale_piano.data) || null, obiettivo: st0.obiettivo || 0,
    giorni: ((rie && rie.giorniAllena) || []).map((x) => ({ g: x.g, min: x.min })), storia: sto };
  return { nome: L.nomePubblico(a.nome), classe: L.classeDi(a), titolo: (config.edizione && config.edizione.nome) || 'Glossario', aree: cat.aree, termini: cat.termini, stato: vv };
}

/* esiti di una serie: eventi [{ k, modo, liv (0 | 0.5 | 1), aiuto, v (carte: 0 non sapevo, 1 quasi, 2 sapevo) }],
   serie: { modo } all'inizio di una serie, sim: { punti, n } alla fine di una simulazione */
/* un lotto di risposte: { id, eventi, serie, sim, corso }; false se era già arrivato */
function applica(al, { eventi, serie, sim, id, corso }, now) {
  // lotto già arrivato (rispedito dal telefono dopo un'interruzione): non si conta due volte
  const lid = id != null ? String(id).slice(0, 40) : null;
  al.lotti = Array.isArray(al.lotti) ? al.lotti : [];
  if (lid && al.lotti.indexOf(lid) >= 0) return false;
  if (lid) { al.lotti.push(lid); if (al.lotti.length > 80) al.lotti = al.lotti.slice(-80); }
  // serie lasciata a metà: si riprende al prossimo accesso
  if (corso === null) delete al.corso;
  else if (corso && typeof corso === 'object' && MODI.indexOf(corso.modo) >= 0) {
    const c = { modo: corso.modo };
    if (Array.isArray(corso.ks)) c.ks = corso.ks.slice(0, 12).map(String).filter((k) => /^\d+-\d+$/.test(k));
    ['i', 'punti', 'giro', 'nm', 'pm', 'pc'].forEach((x) => { if (corso[x] != null && isFinite(Number(corso[x]))) c[x] = Math.max(0, Math.min(100, Number(corso[x]))); });
    al.corso = c;
  }
  al.f = al.f || {}; al.carte = al.carte || {}; al.err = al.err || {}; al.modi = al.modi || {}; al.sim = al.sim || []; al.storia = al.storia || {};
  const mod = (m) => (al.modi[m] = al.modi[m] || { sessioni: 0, prove: 0, giuste: 0, parziali: 0, aiuti: 0, sapevo: 0, quasi: 0, nonSapevo: 0 });
  if (serie && MODI.indexOf(serie.modo) >= 0) mod(serie.modo).sessioni++;
  (Array.isArray(eventi) ? eventi.slice(0, MAX_EVENTI) : []).forEach((e) => {
    if (!e || !/^\d+-\d+$/.test(String(e.k)) || MODI.indexOf(e.modo) < 0) return;
    const m = mod(e.modo);
    if (e.modo === 'carte') { const v = Number(e.v), c = al.carte[e.k] || 0; al.carte[e.k] = v === 2 ? Math.min(5, c + 1) : v === 1 ? c : 0; m.prove++; if (v === 2) m.sapevo++; else if (v === 1) m.quasi++; else m.nonSapevo++; return; }
    const liv = Number(e.liv), f = al.f[e.k] || (al.f[e.k] = { s: 0, n: 0, ok: 0, last: 0 });
    f.n++; f.last = now; m.prove++;
    if (liv >= 1) { f.ok++; m.giuste++; const g = giornoRoma(now); if (!al.oggi || al.oggi.g !== g) al.oggi = { g, giuste: 0 }; al.oggi.giuste++; f.s = Math.min(5, f.s + PESO[e.modo] * (e.aiuto ? 0.5 : 1)); if (e.aiuto) m.aiuti++; }
    else if (liv === 0.5) { m.parziali++; f.s = Math.min(5, f.s + PESO.parziale); }
    else { f.s = Math.max(0, f.s - 1); al.err[e.k] = (al.err[e.k] || 0) + 1; }
  });
  if (sim && isFinite(Number(sim.punti)) && isFinite(Number(sim.n))) al.sim.push({ at: new Date(now).toISOString(), punti: Math.max(0, Math.min(Number(sim.n), Number(sim.punti))), n: Number(sim.n) });
  if (al.sim.length > 50) al.sim = al.sim.slice(-50);
  return true;
}
/* esiti: un lotto (eventi, serie, sim, corso, id) oppure più lotti insieme (lotti: [...], quando la pagina si chiude) */
async function allenaEsito(db, p) {
  const { config, a, prova } = await contesto(db, p.codice), now = Date.now();
  if (prova) return { prova: true };
  const lotti = Array.isArray(p.lotti) ? p.lotti.slice(0, 40) : [p];
  return db.aggiornaAllena(a.id, (cur) => {
    const al = JSON.parse(JSON.stringify(cur || {}));
    let nuovi = 0; lotti.forEach((l) => { if (l && applica(al, l, now)) nuovi++; });
    if (!nuovi) return { al: null, ris: { stato: vista(al, now, REG.di(config)), doppio: true } };
    const st = stima(al, now, REG.di(config));
    al.storia = al.storia || {}; al.storia[giornoRoma(now)] = { prob: st.prob, pronti: st.pronti, media: st.media };
    al.ultimo = new Date(now).toISOString();
    return { al, ris: { stato: vista(al, now, REG.di(config)) } };
  });
}

/* per il docente: il riepilogo dell'allenamento di un alunno (report, orale, scheda) */
/* per il docente (report «Studio di allenamento», scheda, orale): compatto, senza la forza di ogni termine */
function riepilogo(al, now, config) {
  if (!al || !al.f) return null;
  const modi = al.modi || {}, st = stima(al, now, REG.di(config || {})), miei = al.miei || {};
  const tot = MODI.reduce((s, m) => { const x = modi[m] || {}; return { prove: s.prove + (m === 'carte' ? 0 : x.prove || 0), giuste: s.giuste + (m === 'carte' ? 0 : x.giuste || 0) }; }, { prove: 0, giuste: 0 });
  let cat = {}; try { cat = CAT.materializza(config || {}).cat || {}; } catch (e) { cat = {}; }
  const nome = (k) => { const [a, i] = String(k).split('-'); return ((cat[a] || [])[i] || [])[0] || k; };
  const difficili = Object.keys(al.err || {}).filter((k) => !miei[k]).sort((x, y) => al.err[y] - al.err[x]).slice(0, 8).map((k) => ({ t: nome(k), n: al.err[k], p: Math.round(pTermine(al.f[k], now) * 100) }));
  // termini pronti per area (sul totale dei termini che possono uscire all'orale)
  const perArea = {};
  Object.keys(cat).forEach((a) => (cat[a] || []).forEach((x, i) => { const k = a + '-' + i; if (!x || !x[0] || miei[k]) return; const r = perArea[a] || (perArea[a] = { tot: 0, pronti: 0 }); r.tot++; if (al.f[k] && pTermine(al.f[k], now) >= PRONTO) r.pronti++; }));
  return { stima: st, modi, prove: tot.prove, giuste: tot.giuste, sim: al.sim || [], storia: al.storia || {}, difficili, perArea, ultimo: al.ultimo || null };
}

async function allenamentoImposta(db, { codice, aperto: ap }) {
  const stato = await db.leggiTutto();
  const chi = L.identifica(stato, codice); L.soloAdmin(chi);
  await db.scriviConfig({ allenamento: { aperto: !!ap, dal: ap ? new Date().toISOString() : ((stato.config.allenamento || {}).dal || null) } });
  return { aperto: !!ap };
}

module.exports = { LIVELLI, livelloDi, allenaEntra, allenaEsito, allenamentoImposta, riepilogo, stima, pTermine, PRONTO, MODI };
