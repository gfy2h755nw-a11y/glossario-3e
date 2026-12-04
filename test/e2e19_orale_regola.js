// Regola dell'orale (03/12/2026): si supera con 6 punti su 10, che valgono 6; ogni punto in più ½ fino a 8;
// sotto 6 il voto è uguale ai punti (minimo 3). Esclusi: 3 + ¼ per punto (max 5,5). Le attività date ai colleghi tengono la regola di prima.
const C = require('./_comune'), { api, store, ck } = C;
const R = require('../netlify/functions/lib/regole');
(async () => {
  const O = R.di({}).orale;
  const att = [[0, 3], [2, 3], [4, 4], [5, 5], [5.5, 5.5], [6, 6], [6.5, 6.25], [7, 6.5], [8, 7], [9, 7.5], [10, 8]];
  ck('tabella dei voti', att.every(([p, v]) => R.votoOrale(O, p, false) === v), att.map(([p]) => p + '→' + R.votoOrale(O, p, false)).join(' '));
  ck('esclusi: 3 + ¼ per punto, massimo 5,5', R.votoOrale(O, 10, true) === 5.5 && R.votoOrale(O, 6, true) === 4.5);
  ck('massimo 8', O.max === 8 && O.soglia === 6);
  const Ocol = R.di({ concessione: 'Per gentile concessione' }).orale;
  ck('attività dei colleghi: regola di prima (3 + ½ per punto)', Ocol.soglia == null && R.votoOrale(Ocol, 4, false) === 5);
  // flusso vero: interrogazione con 6 corrette e 4 sbagliate → 6; con 5 → 5
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  // soglia del quiz più bassa del totale: l'orale pesca solo tra i termini indovinati nel quiz, esclusi i suoi dello scritto.
  // Con 20 indovinati ne restano sempre almeno 10 (uno studente ha 10 termini suoi): la prova non dipende dal caso.
  await C.apriQuiz(cer, { soglia: 20 });
  const A = alunni.find((a) => a.id[0] !== 'F');
  const s = (await api({ azione: 'quizinizio', codice: A.codice, disp: 'a' })).dati;
  for (let i = 0; i < 20; i++) await api({ azione: 'quizrisposta', codice: A.codice, scelta: (await C.corrente(A.id)).g, tok: s.tok });
  let r = await api({ azione: 'oralepesca', codice: cer, alunno: A.id });
  ck('si pesca l\'interrogazione', r.ok, r.errore);
  { const st = await store(), ok = st.alunni[A.id].quiz.ok || {}, miei = new Set(Object.entries(st.termini).filter(([, t]) => t.alunno_id === A.id).map(([id, t]) => t.area + '-' + (Number(String(id).slice(2)) - 1)));
    const pescati = r.ok ? r.dati.bozza.termini.map((t) => t.area + '-' + t.k) : [];
    ck('pescati 10 termini veri, tutti indovinati nel suo quiz', pescati.length === 10 && pescati.every((k) => ok[k]), pescati.filter((k) => !ok[k]));
    ck('nessun termine del suo scritto (' + miei.size + ' esclusi)', miei.size > 0 && !pescati.some((k) => miei.has(k)), [...miei].slice(0, 3)); }
  const n = r.dati && (r.dati.termini || (r.dati.bozza && r.dati.bozza.termini) || []).length || 10;
  r = await api({ azione: 'oralesalva', codice: cer, alunno: A.id, esiti: Array.from({ length: n }, (_, i) => (i < 6 ? 1 : 0)) });
  ck('6 su 10 → voto 6 (superata)', r.ok && r.dati.orale.voto === 6, JSON.stringify(r.dati || r.errore));
  C.fine();
})().catch(C.errore);
