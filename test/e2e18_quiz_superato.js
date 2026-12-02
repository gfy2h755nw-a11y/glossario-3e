// Quiz superato: la pagina del quiz non deve far «riprendere» il quiz.
// - superandolo durante la sessione compare «Quiz superato!» e non parte da sola la domanda successiva;
// - rientrando a quiz superato compare il riepilogo, non una domanda; allenarsi è una scelta;
// - «Termina» a quiz superato offre «Torna all'app», non «Riprendi il quiz».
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
  for (let i = 0; i < 9; i++) { await giusta(p); await p.waitForSelector('#qzAvanti'); await p.click('#qzAvanti'); await p.waitForSelector('.qz-op:not([disabled])'); }
  await giusta(p); await p.waitForSelector('#qzFatto');
  ck('superato durante la sessione: compare «Quiz superato!»', /Quiz superato!/.test(await p.textContent('#qzFatto')) && /ammesso all'interrogazione/.test(await p.textContent('#qzFatto')));
  await p.waitForTimeout(16500);
  ck('dopo 15 s non parte da sola un\'altra domanda', !!(await p.$('#qzFatto')) && (await p.$$('.qz-op')).length === 0);
  ck('c\'è «Torna all\'app»', !!(await p.$('#qzFatto a[href="/"]')));
  // rientro
  const p2 = await nuova(); await entra(p2);
  ck('rientrando: «Hai già superato il quiz», nessuna domanda', /Hai già superato il quiz/.test(await p2.textContent('body')) && (await p2.$$('.qz-op')).length === 0);
  ck('nessun «Riprendi il quiz» a quiz superato', !/Riprendi il quiz/.test(await p2.innerText('body')));
  await p2.click('text=Allenati ancora'); await p2.waitForSelector('.qz-op');
  ck('«Allenati ancora» apre una domanda di ripasso', (await p2.$$('.qz-op')).length >= 2);
  await p2.waitForTimeout(400); await p2.click('#hdr button:has-text("Termina")'); await p2.waitForSelector('text=Sessione terminata');
  const t = await p2.innerText('body');
  ck('«Termina» a quiz superato: «Torna all\'app», non «Riprendi il quiz»', /Torna all'app/.test(t) && !/Riprendi il quiz/.test(t));
  const r = await api({ azione: 'login', codice: cer });
  ck('il quiz resta superato', r.ok && (r.dati.quiz || []).some((q) => q.id === A.id && q.stato === 'superato'));
  ck('nessun errore nelle pagine', p._e.length === 0 && p2._e.length === 0, p._e.concat(p2._e).join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
