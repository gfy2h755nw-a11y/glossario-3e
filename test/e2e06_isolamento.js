// Isolamento: un collega a cui il prof. Cerrato ha dato un'attività vede solo quella, mai i dati del prof. Cerrato;
// le sue attività non mandano novità/notifiche al prof. Cerrato.
const C = require('./_comune'), { api, ck, store } = C;
const nomi = ['Ossido', 'Fresa', 'Muffola', 'Cera', 'Gesso', 'Lega', 'Perno', 'Ponte', 'Corona', 'Faccetta', 'Impronta', 'Modello', 'Zirconia', 'Ceramica', 'Resina', 'Gancio'];
(async () => {
  const { cer, alunni } = await C.avvio();
  const termini = {}; [1, 2].forEach((n) => { termini[n] = Array.from({ length: 8 }, (x, k) => [nomi[(n - 1) * 8 + k], 'Spiegazione ' + (k + 1) + ' area ' + n + ' testo ' + ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'][k] + '.']); });
  let r = await api({ azione: 'nuovaattivita', codice: cer, nome: 'Glossario di Chimica', as: '2026/27', live: true, classi: [{ nome: '3A', tpa: 4, modo: 'misto', alunni: ['Gialli Ugo', 'Blu Ada', 'Rosa Eva', 'Viola Ivo'].map((n) => ({ nome: n })), partenza: C.ora(-C.GIORNO), scadenza: C.ora(10 * C.GIORNO) }], aree: [{ it: 'Chimica' }, { it: 'Fisica' }], termini });
  const att = r.dati.id;
  // 12/12/2026: il passaggio delle attività ai colleghi non c'è più
  r = await api({ azione: 'concessione', codice: cer, att, concessione: { docente: 'Prof.ssa Prova', materia: 'Chimica' } });
  ck('dare un\'attività a un collega: non più possibile', !r.ok, r.errore);
  r = await api({ azione: 'codicetitolare', codice: cer, att, op: 'crea' });
  ck('creare il codice di un collega: non più possibile', !r.ok, r.errore);
  // un'attività già data a un collega prima di oggi (dati scritti a mano): resta isolata, e l'accesso si può togliere
  const col = 'COLL77';
  await C.patch('config', att, { concessione: { docente: 'Prof.ssa Prova', materia: 'Chimica' } });
  const doc0 = ((await store()).config.main || {}).docenti || [];
  await C.patch('config', 'main', { docenti: doc0.concat([{ nome: 'Prof.ssa Prova', codice: col, lingua: 'it', admin: false, attivita: att, permessi: { revisione: true, voti: true, studenti: true, documenti: true, codici: true } }]) });
  r = await api({ azione: 'login', codice: col });
  ck('il collega entra nella sua attività', r.ok && r.dati.att === att, r.errore || r.dati.att);
  const tutto = JSON.stringify(r.dati);
  ck('nei suoi dati nessuno studente del prof. Cerrato', !alunni.some((a) => tutto.indexOf(a.codice) >= 0 || tutto.indexOf(a.nome) >= 0));
  ck('nell\'elenco attività non vede quelle del prof. Cerrato', !(r.dati.spazi || []).some((x) => x.id === 'main'), (r.dati.spazi || []).map((x) => x.id));
  r = await api({ azione: 'login', codice: col, att: 'main' });
  ck('chiedendo l\'attività principale resta nella sua', !r.ok || (r.dati.att === att && !alunni.some((a) => JSON.stringify(r.dati).indexOf(a.codice) >= 0)), r.errore || r.dati.att);
  for (const az of ['impostazioni', 'novita', 'riservatastato', 'backup', 'statistiche']) {
    const x = await api({ azione: az, codice: col, att: 'main', partenza: C.ora(0) });
    ck('il collega non può sull\'attività principale: ' + az, !x.ok || !JSON.stringify(x.dati || {}).includes(alunni[0].codice), x.errore);
  }
  r = await api({ azione: 'codicetitolare', codice: cer, att, op: 'togli' });
  ck('l\'accesso di un collega già esistente si può togliere', r.ok, r.errore);
  ck('dopo: il collega non entra più', !(await api({ azione: 'login', codice: col })).ok);
  // uno studente del collega invia una definizione: nessuna novità per il prof. Cerrato
  const st = await store(), sa = Object.entries(st['alunni__' + att]).map(([id, a]) => Object.assign({ id }, a))[0];
  const lg = (await api({ azione: 'login', codice: sa.codice })).dati, t = lg.termini.find((x) => x.alunno === sa.id);
  r = await api({ azione: 'scegli', codice: sa.codice, id: t.id, lingua: 'it', lettera: 'A' });
  const N = (await store()).config._novita;
  ck('studente del collega: invio riuscito, nessuna novità al prof. Cerrato', r.ok && (!N || !N.nonLetti), N);
  C.fine();
})().catch(C.errore);
