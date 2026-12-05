// Storia dell'attività (PDF e .pptx): cronologia, numeri, traguardi, voti finali e termini presunti acquisiti, per le due classi.
// Dati di prova costruiti apposta (nomi inventati); i report non scrivono nulla.
const C = require('./_comune'), { api, store, patch, ck } = C;
const NOMI = ['Rossi Marco', 'Bianchi Sara', 'Greco Luca', 'Conti Elisa', 'Marino Davide', 'Gallo Chiara', 'Costa Matteo', 'Fontana Giulia', 'Rizzo Andrea', 'Moretti Sofia', 'Barbieri Paolo', 'Lombardi Anna', 'Ferri Nicola', 'Santoro Marta', 'Caruso Pietro', 'Mancini Laura', 'Villa Tommaso', 'Serra Alice', 'Leone Filippo', 'Fabbri Irene', 'Testa Giorgio', 'Grassi Noemi', 'Pellegrini Leo', 'Marchi Viola', 'Sala Ettore', 'Neri Carla'];
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  await C.apriQuiz(cer, { soglia: 20 });
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  let st = await store();
  const ids = Object.keys(st.alunni).sort();
  for (let i = 0; i < ids.length; i++) await patch('alunni', ids[i], { nome: NOMI[i % NOMI.length] + (i >= NOMI.length ? ' ' + i : '') });
  // scritto: risposte, errori e approvazioni
  const terms = Object.entries(st.termini);
  for (let i = 0; i < terms.length; i++) {
    const [id] = terms[i], r = i % 7;
    if (r === 6) continue; // senza risposta
    const ok = r !== 3;
    await patch('termini', id, { tent_it: ok ? 1 : 2, primo_ok_it: r === 3 || r === 5 ? false : true, stato_it: r === 5 ? 'correggere' : 'approvata', storia_it: r === 3 ? [{ ok: false, i: 0, at: C.iso(Date.now() - 5 * C.GIORNO) }, { ok: true, i: 1, at: C.iso(Date.now() - 4 * C.GIORNO) }] : [{ ok: r !== 5, i: 1, at: C.iso(Date.now() - 5 * C.GIORNO) }] });
  }
  // quiz superato da qualche studente; allenamento e orale per i primi
  const A = alunni.filter((a) => a.id[0] !== 'F').slice(0, 3);
  for (const a of A) {
    const s = (await api({ azione: 'quizinizio', codice: a.codice, disp: 'a' })).dati;
    for (let i = 0; i < 20; i++) await api({ azione: 'quizrisposta', codice: a.codice, scelta: (await C.corrente(a.id)).g, tok: s.tok });
    const e = (await api({ azione: 'allenaentra', codice: a.codice })).dati, pool = e.termini.filter((t) => !t.own);
    for (let g = 0; g < 3; g++) await api({ azione: 'allenaesito', codice: a.codice, eventi: pool.slice(0, 50).map((t) => ({ k: t.k, modo: 'scrivi', liv: 1 })), sim: { punti: 6 + g, n: 10 } });
  }
  let r = await api({ azione: 'oralepesca', codice: cer, alunno: A[0].id });
  r = await api({ azione: 'oralesalva', codice: cer, alunno: A[0].id, esiti: Array.from({ length: 10 }, (_, i) => (i < 8 ? 1 : 0)) });
  ck('orale salvato', r.ok, r.errore);
  const prima = JSON.stringify((await store()).alunni);
  // PDF
  r = await api({ azione: 'storia', codice: cer, classe: 'tutte' });
  ck('storia (PDF): pagine preparate', r.ok && /Storia dell'attività/.test(r.dati.html), r.errore);
  const h = r.ok ? r.dati.html : '';
  ck('confronto tra 3E e 3F', /Le classi a confronto/.test(h) && /Classe 3E · la cronologia/.test(h) && /Classe 3F · la cronologia/.test(h));
  ck('cronologia, traguardi, studenti, termini acquisiti', /Scadenza dello scritto/.test(h) && /i traguardi/.test(h) && /studente per studente/.test(h) && /termini presunti acquisiti/.test(h));
  ck('nessuna etichetta BES', !/\bBES\b/.test(h));
  const dati = require('../netlify/functions/lib/storia').datiStoria; // coerenza dei numeri
  st = await store();
  ck('voto finale presente per chi ha fatto l\'orale', /Voti finali/.test(h));
  // presentazione
  r = await api({ azione: 'storiapptx', codice: cer, classe: 'tutte' });
  ck('storia (.pptx): presentazione', r.ok && r.dati.base64 && r.dati.base64.length > 20000 && /storia_attivita/.test(r.dati.nome), r.errore);
  if (r.ok) require('fs').writeFileSync('/tmp/storia.pptx', Buffer.from(r.dati.base64, 'base64'));
  ck('i report non cambiano i dati', JSON.stringify((await store()).alunni) === prima);
  // nell'app: pulsanti e PDF nel browser
  const br = await C.browser(), ctx = await br.newContext({ viewport: { width: 1300, height: 900 } }), p = await ctx.newPage(), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/'); await p.fill('#cod', cer); await p.click('#bentra'); await p.waitForSelector('.dapp');
  await p.evaluate(() => vai('documenti')); await p.waitForTimeout(300);
  ck('pulsanti PDF e .pptx in «Report, Word e slide»', await p.$('#bStoriaPdf') !== null && await p.$('#bStoriaPptx') !== null);
  const [w] = await Promise.all([ctx.waitForEvent('page'), p.click('#bStoriaPdf')]);
  w.on('pageerror', (e) => err.push('pdf: ' + e.message));
  await w.waitForFunction(() => document.body && document.body.getAttribute('data-pronto') === '1', null, { timeout: 30000 });
  const np = await w.evaluate(() => document.querySelectorAll('section.pg').length);
  ck('PDF: pagine nella stampa', np >= 8, np);
  await w.pdf({ path: '/tmp/storia.pdf', format: 'A4', printBackground: true });
  ck('nessun errore', err.length === 0, err);
  await br.close();
  C.fine();
})().catch(C.errore);
