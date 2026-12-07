// Documenti generati nell'app: report completo, attestati (uno per studente non escluso, con spazio firma, mai «BES»),
// cartelloni. Si aprono senza errori e contengono quello che devono.
const C = require('./_comune'), { api, ck, store, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio();
  await C.apriScritto(cer);
  const A = alunni[0], Bq = alunni[1];
  await patch('alunni', A.id, { bes: { secondi: 120, dimezza: true, etichetta: true }, quiz: { ok: {}, superata: C.ora(-C.GIORNO), sessioni: [{ i: C.ora(-2 * C.GIORNO), f: C.ora(-2 * C.GIORNO + 600000), ms: 300000, r: 30, c: 28, e: 2, n: 28, p: 0, d: 2 }] } });
  // B escluso: scadenza passata senza consegna (A ha consegnato tutto)
  const tA = Object.entries((await store()).termini).filter(([, t]) => t.alunno_id === A.id).map(([id]) => id);
  for (const id of tA) await api({ azione: 'scegli', codice: A.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  await api({ azione: 'impostazioni', codice: cer, partenza: C.ora(-3 * C.GIORNO), scadenzaIt: C.ora(-60000) });
  const br = await C.browser(); const ctx = await br.newContext({ viewport: { width: 1300, height: 900 } }); const p = await ctx.newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/'); await p.fill('#cod', cer); await p.click('#bentra'); await p.waitForSelector('.dapp');
  // report completo
  let [w] = await Promise.all([ctx.waitForEvent('page'), p.evaluate(() => reportPdf())]);
  w.on('pageerror', (e) => err.push('report: ' + e.message)); await w.waitForFunction(() => document.body && document.body.getAttribute('data-pronto') === '1', null, { timeout: 20000 });
  const nPag = await w.$$eval('section.pg.al', (s) => s.length);
  ck('report: una pagina per studente', nPag === alunni.length, nPag);
  const dimA = await w.evaluate((n) => { const s = [...document.querySelectorAll('section.pg.al')].find((x) => x.querySelector('h1').textContent === n); const b = s && s.querySelector('.dimbox'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; }, A.nome);
  ck('report: riquadro «Dimezza opzioni» con il conteggio', /usato 2 volte/.test(dimA), dimA);
  await w.close();
  // attestati di classe
  await p.evaluate(() => finestraAttestati()); await p.waitForSelector('#attSi');
  const testo = await p.textContent('#riamm');
  [w] = await Promise.all([ctx.waitForEvent('page'), p.click('#attSi')]);
  w.on('pageerror', (e) => err.push('attestati: ' + e.message)); await w.waitForFunction(() => document.body && document.body.getAttribute('data-pronto') === '1', null, { timeout: 20000 });
  const att = await w.evaluate(() => [...document.querySelectorAll('section.pg')].map((s) => s.querySelector('.nome').textContent));
  const voti = (await api({ azione: 'login', codice: cer })).dati.admin.voti, esclusi = voti.filter((v) => v.escluso).map((v) => v.id);
  ck('attestati: uno per ogni studente non escluso', att.length === alunni.length - esclusi.length && att.indexOf(A.nome) >= 0 && att.indexOf(Bq.nome) < 0, [att.length, alunni.length - esclusi.length]);
  ck('attestati: la finestra dice quanti esclusi restano senza', /esclusi dal compito: \d+/.test(testo));
  const pA = await w.evaluate((n) => { const s = [...document.querySelectorAll('section.pg')].find((x) => x.querySelector('.nome').textContent === n); return { t: s.innerText, firma: !!s.querySelector('.fr .spazio'), h: s.getBoundingClientRect().height }; }, A.nome);
  ck('attestato: spazio per la firma del docente referente', pA.firma && /Il docente referente del progetto/.test(pA.t) && /Prof\. Danilo Cerrato/.test(pA.t));
  ck('attestato: scuola, quiz superato, voti', /IIS «E\. Barsanti» · sede Salvetti · Massa \(MS\)/.test(pA.t) && /quiz superato/i.test(pA.t) && /VOTO FINALE|Voto finale/i.test(pA.t));
  ck('attestato: mai «BES» né misure personalizzate', !/BES|bisogni educativi|Dimezza/i.test(pA.t));
  const pdf = await w.pdf({ format: 'A4', printBackground: true });
  const pagine = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ck('attestati: una pagina A4 ciascuno', pagine === att.length, [pagine, att.length]);
  await w.close();
  // attestato dalla scheda, senza voti
  [w] = await Promise.all([ctx.waitForEvent('page'), p.evaluate((id) => attestatiPdf([id], { voti: false, luogo: 'Massa', data: '' }), A.id)]);
  await w.waitForFunction(() => document.body && document.body.getAttribute('data-pronto') === '1');
  const s1 = await w.evaluate(() => ({ n: document.querySelectorAll('section.pg').length, voti: !!document.querySelector('.esito'), data: !/\d{4}/.test((document.querySelector('.ld .val') || {}).textContent || '2026') }));
  ck('attestato singolo senza voti e con la data in bianco', s1.n === 1 && !s1.voti && s1.data, s1);
  await w.close();
  // cartelloni
  await p.evaluate(() => vai('cartelloni')); await p.waitForTimeout(1500);
  ck('cartelloni: la pagina si apre', await p.evaluate(() => S.pag === 'cartelloni'));
  ck('nessun errore JS', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
