// Quiz: risposte giuste avanzano, un errore toglie gli ultimi termini (passo), superamento alla soglia;
// domanda comparsa e abbandonata = non data (penalità), chiudere sull'esito no; «Termina» a domanda aperta = non data;
// timer: parte subito, scorre, si ferma alla risposta.
const C = require('./_comune'), { api, ck, store, corrente } = C;
(async () => {
  const { cer, alunni } = await C.avvio(), A = alunni[0], Bq = alunni[1], Cq = alunni[2];
  await C.apriQuiz(cer, { soglia: 10 });
  let s = (await api({ azione: 'quizinizio', codice: A.codice, disp: 'a' })).dati, tok = s.tok;
  ck('quiz aperto: prima domanda con 4 definizioni e il tempo', s && s.domanda && s.domanda.lettere.length === 4 && s.domanda.secondi > 0, s && s.domanda);
  for (let i = 0; i < 7; i++) await api({ azione: 'quizrisposta', codice: A.codice, scelta: (await corrente(A.id)).g, tok });
  const g = (await corrente(A.id)).g, no = ['A', 'B', 'C', 'D'].find((x) => x !== g);
  let r = await api({ azione: 'quizrisposta', codice: A.codice, scelta: no, tok });
  ck('errore: si perdono gli ultimi 5 termini (7 → 2)', r.ok && r.dati.esito.corretta === false && r.dati.stato.indovinati === 2, r.dati && r.dati.stato.indovinati);
  ck('dopo un errore la risposta giusta non viene mostrata', r.ok && JSON.stringify(r.dati.esito).indexOf('"giusta"') < 0);
  for (let i = 0; i < 8; i++) r = await api({ azione: 'quizrisposta', codice: A.codice, scelta: (await corrente(A.id)).g, tok });
  ck('soglia raggiunta: quiz superato', r.dati.stato.superata && r.dati.esito.superataOra === true, r.dati.stato);
  // abbandono
  s = (await api({ azione: 'quizinizio', codice: Bq.codice, disp: 'b' })).dati; tok = s.tok;
  for (let i = 0; i < 7; i++) await api({ azione: 'quizrisposta', codice: Bq.codice, scelta: (await corrente(Bq.id)).g, tok });
  s = (await api({ azione: 'quizinizio', codice: Bq.codice, disp: 'b' })).dati; tok = s.tok;
  ck('chiudere leggendo l\'esito (domanda mai comparsa): nessuna penalità', !s.abbandono && s.stato.indovinati === 7);
  await api({ azione: 'quizvista', codice: Bq.codice, tok, id: s.domanda.id });
  s = (await api({ azione: 'quizinizio', codice: Bq.codice, disp: 'b' })).dati;
  ck('domanda comparsa e abbandonata: penalità come un errore (7 → 2)', s.abbandono && s.abbandono.persi === 5 && s.stato.indovinati === 2, s.abbandono);
  // pagina del quiz
  const br = await C.browser(); const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/quiz'); await p.fill('#qzCod', Cq.codice); await p.click('#qzVia'); await p.waitForSelector('.qz-op');
  const w = () => p.evaluate(() => parseFloat(getComputedStyle(document.getElementById('qzTi')).width) / parseFloat(getComputedStyle(document.getElementById('qzT')).width) * 100);
  await p.waitForTimeout(150); const a = await w(); await p.waitForTimeout(2500); const b = await w();
  ck('timer: parte subito e scorre', a > 97 && a < 100 && b < a - 2, [a.toFixed(1), b.toFixed(1)]);
  await p.waitForTimeout(500);
  const v = (await store()).alunni[Cq.id].quiz_vista;
  ck('la pagina segnala la domanda comparsa', v && v.t === (await corrente(Cq.id)).t);
  await p.click('.qz-op[data-l="A"]'); await p.waitForSelector('#qzAvanti'); const f1 = await w(); await p.waitForTimeout(1000);
  ck('timer: si ferma alla risposta', Math.abs(f1 - await w()) < 0.5);
  await p.click('#qzAvanti'); await p.waitForSelector('.qz-op:not([disabled])'); await p.waitForTimeout(400);
  await p.click('#hdr button:has-text("Termina")'); await p.waitForSelector('text=Sessione terminata');
  ck('«Termina» a domanda aperta: conta come non data', /conta come non data/.test(await p.textContent('.qz-card')));
  ck('nessun errore JS', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
