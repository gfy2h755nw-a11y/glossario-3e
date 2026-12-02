// Quiz superato: la pagina del quiz non deve far «riprendere» il quiz.
// - superandolo durante la sessione compare «Quiz terminato» e non parte da sola la domanda successiva;
// - rientrando a quiz superato compare la stessa schermata «Quiz terminato», senza domande né rimandi.
const C = require('./_comune'), { api, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio();
  await C.apriScritto(cer);
  const rq = await C.apriQuiz(cer, { soglia: 10 }); if (!rq.ok) throw new Error(rq.errore);
  const A = alunni.find((a) => a.id[0] !== 'F');
  const br = await C.browser();
  const nuova = async () => { const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); p._e = []; p.on('pageerror', (e) => p._e.push(e.message)); return p; };
  const entra = async (p) => { await p.goto(C.B + '/quiz'); await p.fill('#qzCod', A.codice); await p.click('#qzVia'); await p.waitForSelector('.qz-op, #qzFatto', { timeout: 8000 }).catch(async () => { await p.screenshot({ path: '/tmp/e18.png' }); console.log('PAGINA:', (await p.innerText('body')).slice(0, 400)); throw new Error('niente domanda'); }); };
  const giusta = async (p) => { const g = (await C.corrente(A.id)).g; await p.waitForTimeout(300); await p.click('.qz-op[data-l="' + g + '"]'); };
  let p = await nuova(); await entra(p);
  // a metà quiz: «Termina» non mostra «Quiz terminato»
  await giusta(p); await p.waitForSelector('#qzAvanti'); await p.click('#qzAvanti'); await p.waitForSelector('.qz-op:not([disabled])');
  await p.waitForTimeout(300); await p.click('#hdr button:has-text("Termina")'); await p.waitForSelector('text=Sessione terminata');
  ck('a metà (1 su 10): «Termina» mostra «Riprendi il quiz», non «Quiz terminato»', /Riprendi il quiz/.test(await p.innerText('body')) && !/Quiz terminato/.test(await p.innerText('body')));
  await p.click('text=Riprendi il quiz'); await p.waitForSelector('.qz-op:not([disabled])');
  ck('a metà: rientrando si continua con una domanda', (await p.$$('.qz-op')).length >= 2);
  // fino alla soglia (la domanda lasciata con «Termina» ha tolto qualche termine)
  for (let i = 0; i < 30 && !(await p.$('#qzFatto')); i++) {
    const prima = await C.corrente(A.id); await giusta(p);
    await p.waitForSelector('#qzAvanti, #qzFatto');
    if (await p.$('#qzFatto')) break;
    ck('prima della soglia nessun «Quiz terminato»', !(await p.$('#qzFatto')));
    await p.click('#qzAvanti'); await p.waitForSelector('.qz-op:not([disabled])');
  }
  await p.waitForSelector('#qzFatto');
  ck('«Quiz terminato» solo a soglia raggiunta', (await api({ azione: 'login', codice: cer })).dati.quiz.some((q) => q.id === A.id && q.indovinati >= q.soglia));
  const msg = "Il professore ti comunicherà le date dell'interrogazione";
  ck('superato: schermata «Quiz terminato» con il messaggio del professore', /Quiz terminato/.test(await p.innerText('#qzFatto')) && (await p.innerText('#qzFatto')).includes(msg));
  ck('nessun rimando al glossario o all\'app, nessun pulsante', (await p.$$('#qzFatto a, #qzFatto button')).length === 0 && !/glossario|allena|app/i.test(await p.innerText('#qzFatto')));
  await p.waitForTimeout(16500);
  ck('dopo 15 s non parte da sola un\'altra domanda', !!(await p.$('#qzFatto')) && (await p.$$('.qz-op')).length === 0);
  const p2 = await nuova(); await entra(p2);
  ck('rientrando: subito «Quiz terminato», nessuna domanda', (await p2.innerText('body')).includes('Quiz terminato') && (await p2.$$('.qz-op')).length === 0 && !/Riprendi il quiz/.test(await p2.innerText('body')));
  const r = await api({ azione: 'login', codice: cer });
  ck('il quiz resta superato', r.ok && (r.dati.quiz || []).some((q) => q.id === A.id && q.stato === 'superato'));
  ck('nessun errore nelle pagine', p._e.length === 0 && p2._e.length === 0, p._e.concat(p2._e).join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
