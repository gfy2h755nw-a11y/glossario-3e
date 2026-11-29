// Tempi nel report: tempo totale in app = tutte le sessioni con il codice (app, pagina del quiz, ripasso);
// tempo nel quiz = solo la somma delle sessioni di quiz (esiti compresi). «Dimezza opzioni»: quante volte, visibile al docente.
// Parte 1 in un solo processo (Firestore finto in memoria, PDF del report vero); parte 2 nel browser con il banco su 8899.
require('./finto-firebase');
process.env.SETUP_KEY = 'chiave-prova';
const api = require('../netlify/functions/api.js');
const { db } = require('../netlify/functions/lib/firestore');
const { chromium } = require('playwright');
let fails = 0;
const ck = (l, c, x) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l + (x !== undefined ? ' → ' + x : '')); };
const chiama = async (p) => JSON.parse((await api.handler({ httpMethod: 'POST', body: JSON.stringify(p), headers: { 'user-agent': 'Mozilla/5.0 (iPhone)' } })).body);
const DB = global.__DB_FINTO, iso = (ms) => new Date(ms).toISOString(), MIN = 60000;
(async () => {
  await chiama({ azione: 'setup', chiave: 'chiave-prova' });
  const cer = DB.get('config').get('main').docenti[0].codice;
  const ids = [...DB.get('alunni').keys()], A = ids[0], cod = (id) => DB.get('alunni').get(id).codice;
  const sc = iso(Date.now() + 5 * 86400000);
  await chiama({ azione: 'impostazioni', codice: cer, partenza: iso(Date.now() - 86400000), scadenzaIt: iso(Date.now() + 86400000), quiz: { scadenze: { '3E': sc, '3F': sc } } });
  // sessioni di prova: quiz di 10 min (3 min passati a rispondere, 3 dimezzamenti) e di 6 min (1 dimezzamento); app 14 + 9 min
  const t0 = Date.now() - 3 * 86400000, t1 = t0 + 86400000;
  DB.get('alunni').set(A, Object.assign({}, DB.get('alunni').get(A), { quiz: { ok: {}, sessioni: [
    { i: iso(t0), f: iso(t0 + 10 * MIN), ms: 3 * MIN, r: 20, c: 18, e: 2, s: 0, n: 18, p: 0, d: 3 },
    { i: iso(t1), f: iso(t1 + 6 * MIN), ms: 2 * MIN, r: 10, c: 9, e: 1, s: 0, n: 9, p: 0, d: 1 }] } }));
  if (!DB.get('attivita')) DB.set('attivita', new Map());
  DB.get('attivita').set(A, { sessioni: [{ inizio: iso(t0 - 2 * MIN), fine: iso(t0 + 12 * MIN), n: 14, disp: 'telefono' }, { inizio: iso(t1), fine: iso(t1 + 9 * MIN), n: 9, disp: 'telefono' }], accessi: 2, risposte: 0, primo: iso(t0 - 2 * MIN), ultimo: iso(t1 + 9 * MIN) });
  const O = require('../netlify/functions/lib/orale'), d = db('main'), stato = await d.leggiTutto();
  const a = stato.alunni.find((x) => x.id === A), q = O.riepilogoQuiz(a.quiz, O.cfgQuiz(stato.config, '3E', null, a));
  ck('tempo nel quiz = somma delle sessioni di quiz (10 + 6 min)', q.ms === 16 * MIN, q.ms / MIN);
  ck('tempo passato a rispondere a parte (3 + 2 min)', q.msRisp === 5 * MIN, q.msRisp / MIN);
  ck('«Dimezza opzioni»: 4 volte', q.dimezzate === 4, q.dimezzate);
  const ATT = require('../netlify/functions/lib/attivita'), rA = ATT.riepilogo(DB.get('attivita').get(A), Date.now());
  const rA2 = ATT.riepilogo(DB.get('attivita').get(A), Date.now(), a.quiz);
  ck('tempo totale: app e quiz uniti, sovrapposizioni contate una volta (quiz 10+6 dentro le sessioni in app 14+9 → 23)', rA2.minuti === 23 && rA2.minutiQuiz === 16, rA2.minuti + ' · quiz ' + rA2.minutiQuiz);
  // il caso dello screenshot: 8 minuti in app, poi 11 di quiz senza segnale di presenza (prima del 28/11) → 19
  const t2 = Date.now() - 86400000, att2 = { sessioni: [{ inizio: iso(t2), fine: iso(t2 + 8 * MIN), n: 8 }], accessi: 1, ultimo: iso(t2 + 8 * MIN) };
  const q2 = { sessioni: [{ i: iso(t2 + 9 * MIN), f: iso(t2 + 20 * MIN), ms: 4 * MIN, r: 10 }] };
  ck('8 min in app + 11 min di quiz = 19 min totali (mai meno del quiz)', ATT.riepilogo(att2, Date.now(), q2).minuti === 19, ATT.riepilogo(att2, Date.now(), q2).minuti);
  ck('tempo totale in app: tutte le sessioni (14 + 9 min)', rA.minuti === 23, rA.minuti);
  // la pagina del quiz conta nel tempo totale: l'avvio del quiz e il segnale di presenza aprono/allungano la sessione
  const B = ids[1], prima = (DB.get('attivita') && DB.get('attivita').get(B)) || null;
  const r = await chiama({ azione: 'quizinizio', codice: cod(B), disp: 'x' });
  ck('avvio del quiz', r.ok, r.errore);
  const dopo = DB.get('attivita').get(B);
  ck('avvio del quiz registrato nelle sessioni dello studente', dopo && dopo.sessioni.length === ((prima && prima.sessioni.length) || 0) + 1, JSON.stringify(dopo && dopo.sessioni));
  await chiama({ azione: 'presenza', codice: cod(B) });
  ck('segnale di presenza dalla pagina del quiz: stessa sessione', DB.get('attivita').get(B).sessioni.length === dopo.sessioni.length && DB.get('attivita').get(B).sessioni.slice(-1)[0].n === 2);
  // la prova del docente non conta per nessuno
  const nAtt = DB.get('attivita').size; await chiama({ azione: 'quizinizio', codice: cer, prova: 1, disp: 'p' });
  ck('la prova del docente non registra presenze', DB.get('attivita').size === nAtt);
  // report PDF (quello che va su Dropbox): si genera, con le righe nuove
  const { statoDa } = require('../netlify/functions/lib/automatico'), g = await d.backupGrezzo(true), S2 = statoDa(g);
  const pdf = await require('../netlify/functions/lib/report').creaReport(S2.stato, S2.attivita, Date.now());
  ck('report PDF generato', pdf && pdf.length > 20000, pdf && pdf.length);
  const fs = require('fs'); fs.writeFileSync('/tmp/report-prova.pdf', pdf);
  console.log(fails ? fails + ' FALLITI' : 'TUTTO OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
