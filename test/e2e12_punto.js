// «Il punto della situazione»: a ogni apertura dell'app lo studente vede fase, voto, quanto manca e cosa fare;
// «Continua» la chiude e non ricompare finché non riapre l'app; il docente non la vede.
const C = require('./_comune'), { api, ck, store, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio(), A = alunni[0], Bq = alunni[1];
  await C.apriScritto(cer);
  const tA = Object.entries((await store()).termini).filter(([, t]) => t.alunno_id === A.id).map(([id]) => id);
  await api({ azione: 'scegli', codice: A.codice, id: tA[0], lingua: 'it', lettera: await C.lettera(tA[0], true) });
  await api({ azione: 'revisiona', codice: cer, id: tA[0], lingua: 'it', esito: 'approvata' });
  await api({ azione: 'scegli', codice: A.codice, id: tA[1], lingua: 'it', lettera: await C.lettera(tA[1], false) });
  await api({ azione: 'revisiona', codice: cer, id: tA[1], lingua: 'it', esito: 'correggere' });
  const br = await C.browser();
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/'); await p.fill('#cod', A.codice); await p.click('#bentra');
  await p.waitForSelector('#puntoSit', { timeout: 20000 });
  let tx = (await p.textContent('#puntoSit')).replace(/\s+/g, ' ');
  ck('all\'accesso: «Il punto della situazione»', /Il punto della situazione/.test(tx) && /Ciao/.test(tx));
  ck('fase attuale: Scritto', await p.$eval('.pt-tappe li.ora', (l) => l.textContent) === '1Scritto');
  ck('scritto: 1 su 10 approvate, 1 da rivedere, 8 senza risposta', /1 su 10 approvate/.test(tx) && /1 da rivedere/.test(tx) && /8 senza risposta/.test(tx), tx.slice(0, 300));
  ck('voto attuale con il massimo possibile', /Voto dello scritto/.test(tx) && /massimo possibile/.test(tx));
  ck('cosa fare: rivedere la definizione rimandata', /Rivedi 1 definizione rimandata/.test(tx));
  await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/punto-scritto.png' });
  await p.click('#ptOk'); await p.waitForTimeout(300);
  ck('«Continua» la chiude', !(await p.$('#puntoSit')));
  await p.evaluate(() => render()); await p.waitForTimeout(300);
  ck('non ricompare durante il lavoro', !(await p.$('#puntoSit')));
  await p.reload(); await p.waitForSelector('#puntoSit', { timeout: 20000 });
  ck('riaprendo l\'app ricompare', true);
  // B firma il modulo: niente promemoria
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(30000);
  await api({ azione: 'consensoinvia', codice: Bq.codice, nascita: '2007-01-10', si: true, n1: 'Studente Prova', luogo: 'Massa', data: new Date().toISOString().slice(0, 10), letto: true, img, ver: 'CP-AB12-CD34', nomeS: 'Studente Prova' });
  // quiz aperto, scritto finito (B: tutto consegnato)
  const tB = Object.entries((await store()).termini).filter(([, t]) => t.alunno_id === Bq.id).map(([id]) => id);
  for (const id of tB) await api({ azione: 'scegli', codice: Bq.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  await api({ azione: 'approvacorrette', codice: cer, lingua: 'it' });
  await api({ azione: 'impostazioni', codice: cer, partenza: C.ora(-3 * C.GIORNO), scadenzaIt: C.ora(-60000) });
  await C.apriQuiz(cer, { soglia: 10 });
  const s = (await api({ azione: 'quizinizio', codice: Bq.codice, disp: 'b' })).dati;
  for (let i = 0; i < 4; i++) await api({ azione: 'quizrisposta', codice: Bq.codice, scelta: (await C.corrente(Bq.id)).g, tok: s.tok });
  const p2 = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage(); p2.on('pageerror', (e) => err.push(e.message));
  await p2.goto(C.B + '/'); await p2.fill('#cod', Bq.codice); await p2.click('#bentra'); await p2.waitForSelector('#puntoSit', { timeout: 20000 });
  tx = (await p2.textContent('#puntoSit')).replace(/\s+/g, ' ');
  ck('quiz in corso: fase Quiz, scritto fatto', await p2.$eval('.pt-tappe li.ora', (l) => l.textContent) === '2Quiz' && (await p2.$$('.pt-tappe li.fatta')).length === 1);
  ck('quiz: 4 su 10, cosa fare: mancano 6 termini, pulsante «Apri il quiz»', /4 su 10 termini/.test(tx) && /mancano 6 termini/.test(tx) && await p2.isVisible('#puntoSit a.btn'), tx.slice(0, 400));
  await p2.waitForTimeout(300); await p2.screenshot({ path: '/tmp/punto-quiz.png' });
  // il docente non la vede
  const p3 = await C.entraApp(br, cer); await p3.waitForTimeout(800);
  ck('il docente non la vede', !(await p3.$('#puntoSit')));
  ck('nessun errore JS', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
