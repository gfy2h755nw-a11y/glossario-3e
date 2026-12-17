// Nuova organizzazione della parte docente: 6 voci, ogni pagina di sempre raggiungibile, barra delle fasi,
// elenco studenti con filtri, scheda studente con prima/dopo, elenco e scheda dei termini, ricerca anche delle pagine.
// Solo viste: girando tutta l'app i dati non cambiano.
const C = require('./_comune'), { api, store, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  const tieni = (st) => { const o = JSON.parse(JSON.stringify(st)); delete o.config; if (o.config__main) delete o.config__main; delete o.attivita; delete o.log; delete o.salute; delete o.segreti; /* chiavi delle notifiche: le crea la pagina Novità da sempre */ Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === 'object' && !Object.keys(o[k]).length) delete o[k]; }); /* raccolte lette ma vuote (banco) */ return JSON.stringify(o); };
  const prima = tieni(await store());
  const br = await C.browser(), ctx = await br.newContext({ viewport: { width: 1400, height: 900 } }), p = await ctx.newPage(), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/'); await p.fill('#cod', cer); await p.click('#bentra'); await p.waitForSelector('.dapp');
  const voci = await p.$$eval('.snav .sit', (b) => b.map((x) => x.dataset.sez));
  ck('menu a 10 voci (con Wiki, Caccia all\'errore, Tempo in APP e Render)', JSON.stringify(voci) === JSON.stringify(['oggi', 'prova', 'studenti', 'termini', 'stampe', 'wiki', 'caccia', 'tempo', 'render', 'imp']), voci);
  // ogni pagina visibile si apre senza errori
  const pagine = await p.evaluate(() => PAGINE().map((x) => x.id));
  for (const id of pagine) {
    await p.evaluate((id) => { document.querySelectorAll('#riamm').forEach((x) => x.remove()); vai(id); }, id); await p.waitForTimeout(150);
    const ok = await p.evaluate((id) => !!document.getElementById('pag-' + id), id);
    if (!ok) ck('pagina ' + id + ' si apre', false);
  }
  ck('tutte le ' + pagine.length + ' pagine si aprono', err.length === 0, err);
  for (const id of ['situazione', 'gestione', 'codici', 'cartelloni', 'documenti', 'impostazioni', 'riservata', 'revisione', 'quiz', 'orale', 'voti']) ck('pagina di sempre: ' + id, pagine.includes(id));
  // barra delle fasi
  await p.evaluate(() => vai('revisione')); await p.waitForTimeout(200);
  const fasi = await p.$$eval('.fstep .fst', (b) => b.map((x) => x.dataset.tab));
  ck('barra delle fasi: scritto, quiz, allenamento, orale, voti', fasi.join() === 'revisione,quiz,allena,orale,voti', fasi);
  await p.click('.fstep [data-tab="orale"]'); await p.waitForTimeout(200);
  ck('dalla barra si passa a una fase', await p.$('#pag-orale') !== null && await p.$('.fstep .fst.on[data-tab="orale"]') !== null);
  // Oggi: il numero «Da sollecitare» apre gli studenti già filtrati
  await p.evaluate(() => vai('cruscotto')); await p.waitForTimeout(200);
  const nSol = await p.evaluate(() => righeDaSollecitare().length);
  const kc = await p.$$('.kcard');
  let cliccato = false;
  for (const k of kc) { if (/da sollecitare/i.test(await k.innerText())) { await k.click(); cliccato = true; break; } }
  await p.waitForTimeout(200);
  ck('«Da sollecitare» apre l\'elenco filtrato', cliccato && await p.$('#pag-studenti .qchip.on[data-stf="sollecitare"]') !== null && (await p.$$('#pag-studenti tr[data-st]')).length === nSol, nSol);
  ck('Oggi: allenamento e numeri cliccabili', await p.evaluate(() => { vai('cruscotto'); return !!document.getElementById('allenaOggi'); }));
  // studenti: filtri e scheda con prima/dopo
  await p.evaluate(() => vaiStudenti('tutti')); await p.waitForTimeout(200);
  const nTutti = (await p.$$('#pag-studenti tr[data-st]')).length;
  ck('elenco studenti completo', nTutti === alunni.length, nTutti + ' / ' + alunni.length);
  await p.click('#pag-studenti tr[data-st] .lnk'); await p.waitForSelector('#riamm');
  const n1 = await p.textContent('#riammT');
  ck('scheda studente: termini e frecce', await p.$('#riamm .sk-te .sk-t') !== null && await p.$('#riamm [data-succ]') !== null && /1 di/.test(await p.textContent('#riamm')));
  await p.click('#riamm [data-succ]'); await p.waitForTimeout(200);
  const n2 = await p.textContent('#riammT');
  ck('«Successivo» passa allo studente dopo', n2 !== n1 && (await p.$$('#riamm')).length === 1, [n1, n2]);
  await p.click('#riamm .sk-t'); await p.waitForTimeout(200);
  ck('dal termine della scheda si apre la scheda del termine', /Definizione/.test(await p.textContent('#riamm')) && (await p.$$('#riamm')).length === 1);
  await p.evaluate(() => chiudiFinestra());
  // termini: filtri e scheda
  await p.evaluate(() => vaiTermini('tutti')); await p.waitForTimeout(200);
  const nt = (await p.$$('#pag-termini tr[data-te]')).length, nTerm = await p.evaluate(() => Math.min(400, S.d.termini.length));
  ck('elenco termini', nt === nTerm, nt + ' / ' + nTerm);
  await p.click('#pag-termini tr[data-te] .lnk'); await p.waitForSelector('#riamm');
  ck('scheda termine: studente cliccabile', await p.$('#riamm .sk-r .lnk') !== null);
  await p.click('#riamm .sk-r .lnk'); await p.waitForTimeout(200);
  ck('dalla scheda termine alla scheda studente', await p.$('#riamm .sk-te') !== null);
  await p.evaluate(() => chiudiFinestra());
  // ricerca: anche le pagine
  await p.fill('#tq', 'cartell'); await p.waitForTimeout(150);
  const r = await p.textContent('#tris');
  ck('ricerca: trova la pagina dei cartelloni', /Cartelloni|Stampe/.test(r), r.slice(0, 120));
  await p.keyboard.press('Escape');
  await p.fill('#tq', alunni[0].nome.split(' ')[0]); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  ck('ricerca: uno studente apre la sua scheda', await p.$('#riamm .sk-g') !== null);
  await p.evaluate(() => chiudiFinestra());
  // telefono: menu e pagine nuove
  const pm = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); pm.on('pageerror', (e) => err.push('tel: ' + e.message));
  await pm.goto(C.B + '/'); await pm.fill('#cod', cer); await pm.click('#bentra'); await pm.waitForSelector('.dapp');
  await pm.evaluate(() => vaiStudenti('tutti')); await pm.waitForTimeout(200);
  const larga = await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  ck('telefono: elenco studenti senza scorrere di lato la pagina', larga);
  ck('nessun errore nelle pagine', err.length === 0, err);
  const dopo = tieni(await store()); if (dopo !== prima) { const A = JSON.parse(prima), B = JSON.parse(dopo); for (const k of new Set(Object.keys(A).concat(Object.keys(B)))) if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) { console.log('CAMBIA', k, String(JSON.stringify(B[k])).slice(0, 400)); const a = A[k] || {}, b = B[k] || {}; for (const j of new Set(Object.keys(a).concat(Object.keys(b)))) if (JSON.stringify(a[j]) !== JSON.stringify(b[j])) console.log('  ', j, String(JSON.stringify(a[j])).slice(0, 200), '=>', String(JSON.stringify(b[j])).slice(0, 200)); } }
  ck('girando tutta l\'app i dati non cambiano', dopo === prima);
  await br.close();
  C.fine();
})().catch(C.errore);
