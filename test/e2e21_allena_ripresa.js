// Allenamento: tutto si salva da solo. Chi esce (o chiude la pagina) a metà serie riparte da lì al prossimo accesso,
// anche da un altro telefono; le risposte date senza rete restano sul telefono e arrivano al server all'accesso dopo,
// contate una volta sola.
const C = require('./_comune'), { api, store, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  const A = alunni.find((x) => x.id[0] !== 'F');
  const br = await C.browser(), err = [];
  const apri = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); await p.goto(C.B + '/allena?c=' + encodeURIComponent(A.codice)); await p.waitForSelector('.mode', { timeout: 15000 }); return p; };
  const risposta = (p) => p.evaluate(() => { const d = document.querySelector('.def').textContent; return _termini().find((x) => x.d === d).t; });
  const prog = (p) => p.evaluate(() => document.querySelector('.prog span:last-child').textContent);
  // 1) telefono 1: «scrivi il termine», 3 risposte su 8, poi chiude
  const ctx1 = await br.newContext({ viewport: { width: 390, height: 844 } });
  let p = await apri(ctx1);
  await p.click('.mode[data-m="scrivi"]');
  const fatti = [];
  for (let i = 0; i < 3; i++) { await p.waitForSelector('#r'); const t = await risposta(p); fatti.push(t); await p.fill('#r', t); await p.click('#fs .btn'); await p.waitForSelector('#av'); if (i < 2) await p.click('#av'); }
  const quarto = await p.evaluate(() => 0); await p.waitForTimeout(700); await p.close();
  let al = (await store()).alunni[A.id].allena;
  ck('serie in sospeso salvata sul server', al.corso && al.corso.modo === 'scrivi' && al.corso.i === 3 && al.corso.punti === 3 && al.corso.ks.length === 8, al.corso);
  // 2) telefono 2 (nuovo dispositivo): riquadro «Riprendi», riparte dalla domanda 4 di 8 con gli stessi termini
  const ctx2 = await br.newContext({ viewport: { width: 390, height: 844 } });
  p = await apri(ctx2);
  ck('al nuovo accesso: «Hai lasciato a metà»', /Hai lasciato a metà: Scrivi il termine/.test(await p.textContent('#corso')) && /4 di 8/.test(await p.textContent('#corso')));
  const pronti = await p.evaluate(() => _termini().filter((x) => x.own === false).length);
  await p.click('#riprendi'); await p.waitForSelector('#r');
  ck('riparte dalla domanda 4 di 8', (await prog(p)) === '4 di 8', await prog(p));
  const k4 = await p.evaluate(() => { const d = document.querySelector('.def').textContent; return _termini().find((x) => x.d === d).k; });
  ck('stessa serie di prima', k4 === al.corso.ks[3], k4);
  // finisce la serie: il riquadro sparisce
  for (let i = 3; i < 8; i++) { await p.waitForSelector('#r'); const t = await risposta(p); await p.fill('#r', t); await p.click('#fs .btn'); await p.waitForSelector('#av'); await p.click('#av'); }
  await p.waitForSelector('#ho'); await p.waitForTimeout(600);
  ck('fine serie: punteggio 8/8 (le prime 3 contate)', /8\/8/.test(await p.textContent('body')));
  al = (await store()).alunni[A.id].allena;
  ck('serie finita: niente più in sospeso', !al.corso, al.corso);
  ck('tutte le 8 risposte salvate', al.modi.scrivi.prove === 8 && al.modi.scrivi.giuste === 8, al.modi.scrivi);
  await p.click('#ho'); ck('home senza riquadro', await p.$('#corso') === null);
  // il «Dall'ultima volta» al rientro
  await p.close(); p = await apri(ctx2);
  ck('rientro: «Dall\'ultima volta» con i progressi', /Dall’ultima volta: \+5 termini ripassati/.test(await p.textContent('body')), (await p.textContent('.hero2')).slice(0, 200));
  ck('livello, giorni di fila e obiettivo di oggi', /Livello \d di 5/.test(await p.textContent('#livello')) && /\d+ min/.test(await p.textContent('#minuti')) && /8 risposte giuste su 20/.test(await p.textContent('#oggi')), [await p.textContent('#minuti'), await p.textContent('#oggi')]);
  // 3) senza rete: le risposte restano sul telefono e arrivano al prossimo accesso, una volta sola
  const base = (await store()).alunni[A.id].allena.modi.scrivi.prove;
  await p.click('.mode[data-m="scrivi"]'); await p.waitForTimeout(300);
  await p.route('**/api', (r) => r.abort());
  for (let i = 0; i < 2; i++) { await p.waitForSelector('#r'); const t = await risposta(p); await p.fill('#r', t); await p.click('#fs .btn'); await p.waitForSelector('#av'); await p.click('#av'); }
  await p.waitForTimeout(300);
  const pend = await p.evaluate((c) => JSON.parse(localStorage.getItem('glossario3e_allena_pend_' + c) || '[]').length, A.codice.toUpperCase());
  ck('senza rete: risposte conservate sul telefono', pend >= 2, pend);
  await p.unroute('**/api'); await p.close();
  const prima = base;
  p = await apri(ctx2); await p.waitForTimeout(500);
  al = (await store()).alunni[A.id].allena;
  ck('al nuovo accesso arrivano al server, contate una volta', al.modi.scrivi.prove === prima + 2, { prima, dopo: al.modi.scrivi.prove });
  const rimasti = await p.evaluate((c) => localStorage.getItem('glossario3e_allena_pend_' + c), A.codice.toUpperCase());
  ck('telefono ripulito', !rimasti, rimasti);
  // rispedire gli stessi lotti non li conta di nuovo
  const lotto = { id: 'prova-doppia', eventi: [{ k: al.corso.ks[0], modo: 'scrivi', liv: 1 }] };
  await api({ azione: 'allenaesito', codice: A.codice, ...lotto }); await api({ azione: 'allenaesito', codice: A.codice, lotti: [lotto, lotto] });
  ck('lotto ripetuto contato una volta', (await store()).alunni[A.id].allena.modi.scrivi.prove === prima + 3);
  ck('ripresa dopo il rientro: domanda 3 di 8', /3 di 8/.test(await p.textContent('#corso')));
  // 4) simulazione interrotta a metà della parte «parole chiave»
  await p.click('#lascia'); await p.waitForTimeout(300);
  ck('«Lascia stare» toglie la serie in sospeso', await p.$('#corso') === null && !(await store()).alunni[A.id].allena.corso);
  await p.click('.mode[data-m="simula"]');
  for (let i = 0; i < 5; i++) { await p.waitForSelector('#r'); const t = await risposta(p); await p.fill('#r', t); await p.click('#fs .btn'); await p.waitForSelector('#av'); await p.click('#av'); }
  await p.waitForSelector('#ver'); await p.evaluate(() => document.querySelector('.chip').click()); await p.click('#ver'); await p.waitForTimeout(600);
  const cs = (await store()).alunni[A.id].allena.corso;
  ck('simulazione salvata a metà', cs && cs.modo === 'simula' && cs.i === 6 && cs.pm === 5, cs);
  await p.close(); p = await apri(ctx1);
  await p.click('#riprendi'); await p.waitForSelector('#ver');
  ck('simulazione: riparte dalle parole chiave, domanda 2', (await prog(p)) === '2 di ' + (cs.ks.length - cs.nm), await prog(p));
  ck('nessun errore nelle pagine', err.length === 0, err);
  await br.close();
  C.fine();
})().catch(C.errore);
