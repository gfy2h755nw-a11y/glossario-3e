// Allenamento per attività: gli studenti di 3E/3F si allenano sui termini di 3E/3F, quelli di 4E sui termini della 4E.
// Lo studente viene riconosciuto dal codice; ogni attività si apre e si chiude per conto suo; i dati restano separati.
const C = require('./_comune'), { api, ck, store } = C;
const nomi = ['Ossido', 'Fresa', 'Muffola', 'Cera', 'Gesso', 'Lega', 'Perno', 'Ponte', 'Corona', 'Faccetta', 'Impronta', 'Modello', 'Zirconia', 'Ceramica', 'Resina', 'Gancio'];
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  const termini = {}; [1, 2].forEach((n) => { termini[n] = Array.from({ length: 8 }, (x, k) => [nomi[(n - 1) * 8 + k], 'Spiegazione ' + (k + 1) + ' dell\'area ' + n + ': testo ' + ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'][k] + ' del termine.']); });
  let r = await api({ azione: 'nuovaattivita', codice: cer, nome: 'Glossario 4E', as: '2026/27', classi: [{ nome: '4E', tpa: 4, modo: 'misto', alunni: ['Rossi Anna', 'Verdi Bruno', 'Neri Carla', 'Bianchi Dario'].map((n) => ({ nome: n })), partenza: C.ora(-C.GIORNO), scadenza: C.ora(10 * C.GIORNO) }], aree: [{ it: 'Chimica' }, { it: 'Fisica' }], termini });
  const att = r.dati.id; await api({ azione: 'mandalive', codice: cer, att });
  const Q = Object.entries((await store())['alunni__' + att]).map(([id, a]) => Object.assign({ id }, a))[0];
  const E = alunni.find((x) => x.id[0] !== 'F');
  // apre solo 3E/3F
  r = await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  ck('aperto per 3E/3F', r.ok, r.errore);
  r = await api({ azione: 'allenaentra', codice: E.codice });
  const tE = r.ok ? r.dati.termini : [];
  ck('3E: i termini di 3E/3F (260)', r.ok && tE.length === 260 && r.dati.aree.length === 4, r.ok ? tE.length : r.errore);
  r = await api({ azione: 'allenaentra', codice: Q.codice });
  ck('4E: chiuso finché non lo apri nella sua attività', !r.ok && /non è ancora aperto/.test(r.errore), r.errore);
  // apre la 4E (dalla sua attività)
  r = await api({ azione: 'allenamentoimposta', codice: cer, att, aperto: true });
  ck('aperto anche per la 4E', r.ok, r.errore);
  r = await api({ azione: 'allenaentra', codice: Q.codice });
  const tQ = r.ok ? r.dati.termini : [];
  ck('4E: solo i termini della 4E, con le sue aree', r.ok && tQ.length === 16 && tQ.every((x) => nomi.includes(x.t)) && r.dati.aree.map((a) => a.it).join() === 'Chimica,Fisica', r.ok ? { n: tQ.length, aree: r.dati.aree } : r.errore);
  ck('4E: le definizioni sono quelle della 4E', tQ.every((x) => /^Spiegazione \d dell'area \d/.test(x.d)));
  ck('4E: i suoi termini dello scritto esclusi', tQ.filter((x) => x.own).length === 4, tQ.filter((x) => x.own).length);
  ck('3E: nessun termine della 4E', !tE.some((x) => /^Spiegazione \d dell'area/.test(x.d)));
  // un codice di 3E con l'attività della 4E non entra (e viceversa i dati restano separati)
  r = await api({ azione: 'allenaentra', codice: E.codice, att });
  ck('3E forzando l\'attività 4E: non entra', !r.ok, r.errore);
  // le prove vanno ognuna nella sua attività
  await api({ azione: 'allenaesito', codice: Q.codice, id: 'q1', eventi: [{ k: tQ.find((x) => !x.own).k, modo: 'scrivi', liv: 1 }] });
  await api({ azione: 'allenaesito', codice: E.codice, id: 'e1', eventi: [{ k: tE.find((x) => !x.own).k, modo: 'scrivi', liv: 1 }] });
  const st = await store();
  ck('prova della 4E salvata nella 4E', st['alunni__' + att][Q.id].allena.modi.scrivi.prove === 1);
  ck('prova della 3E salvata nella 3E', st.alunni[E.id].allena.modi.scrivi.prove === 1);
  // il docente vede i dati di ciascuna attività al suo posto
  const dE = (await api({ azione: 'login', codice: cer })).dati.admin, dQ = (await api({ azione: 'login', codice: cer, att })).dati.admin;
  ck('docente 3E/3F: riepilogo solo dei suoi', dE.allena[E.id] && !dE.allena[Q.id] && dE.allenamento.aperto);
  ck('docente 4E: riepilogo solo della 4E', dQ.allena[Q.id] && !dQ.allena[E.id] && dQ.allenamento.aperto && Object.keys(dQ.allena[Q.id].perArea).length === 2, dQ.allena[Q.id] && dQ.allena[Q.id].perArea);
  // prova del docente nella 4E
  r = await api({ azione: 'allenaentra', codice: cer, att });
  ck('prova del docente nella 4E: i 16 termini della 4E', r.ok && r.dati.prova && r.dati.termini.length === 16, r.ok ? r.dati.termini.length : r.errore);
  // chiude la 3E: la 4E resta aperta
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: false });
  ck('chiusa la 3E: la 3E non entra', !(await api({ azione: 'allenaentra', codice: E.codice })).ok);
  ck('chiusa la 3E: la 4E continua', (await api({ azione: 'allenaentra', codice: Q.codice })).ok);
  // pagina /allena nel browser per lo studente della 4E
  const br = await C.browser(), p = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/allena?c=' + encodeURIComponent(Q.codice)); await p.waitForSelector('.mode', { timeout: 15000 });
  const testo = await p.textContent('body');
  ck('pagina della 4E: aree Chimica e Fisica, 12 termini da allenare', /Chimica/.test(testo) && /Fisica/.test(testo) && /su 12/.test(testo), testo.slice(0, 200));
  ck('nessun errore', err.length === 0, err);
  await br.close();
  C.fine();
})().catch(C.errore);
