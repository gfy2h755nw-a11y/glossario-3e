// Minuti di allenamento: salgono di uno per ogni minuto in cui si gioca davvero (tocchi, tasti), non con la pagina ferma.
// Per lo studente il segnale va al server; nella prova del docente si contano solo sulla pagina.
const C = require('./_comune'), { api, store, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  const A = alunni.find((x) => x.id[0] !== 'F'), br = await C.browser(), err = [];
  for (const [chi, cod] of [['studente', A.codice], ['docente (prova)', cer]]) {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
    await p.clock.install();
    await p.goto(C.B + '/allena?c=' + cod); await p.waitForSelector('.mode');
    for (let m = 0; m < 3; m++) { await p.mouse.click(200, 300); await p.clock.runFor(61000); await p.waitForTimeout(250); }
    await p.clock.runFor(61000 * 4); await p.waitForTimeout(250); // 4 minuti fermo: non contano
    await p.evaluate(() => home()); await p.waitForTimeout(150);
    ck(chi + ': 3 minuti giocati, i 4 fermi no', (await p.textContent('#minuti')).trim() === '3 min', await p.textContent('#minuti'));
    await ctx.close();
  }
  const at = ((await store()).attivita || {})[A.id] || {};
  ck('studente: i segnali sono arrivati al server', (at.allena || []).reduce((s, x) => s + (x.n || 0), 0) === 3, at.allena);
  ck('docente: niente salvato', !Object.values((await store()).attivita || {}).some((x) => x === null));
  ck('nessun errore', err.length === 0, err);
  await br.close();
  C.fine();
})().catch(C.errore);
