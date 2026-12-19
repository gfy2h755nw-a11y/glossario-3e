// Interrogazione: verso della domanda, per singolo termine o per tutti (leggo il termine / leggo la definizione / alterna).
const C = require('./_comune'), { ck } = C;
(async () => {
  const { cer } = await C.avvio(); await C.apriQuiz(cer, {});
  const br = await C.browser(), p = await C.entraApp(br, cer, { viewport: { width: 1366, height: 900 } }); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.evaluate(() => vai('orale')); await p.waitForTimeout(400);
  await p.evaluate(() => simulaOrale(false)); await p.waitForSelector('#oraleScheda.orcru', { timeout: 15000 });
  const n = await p.$$eval('.or-voce', (x) => x.length);
  ck('di base si legge il termine', (await p.$$('.or-voce .or-term')).length === n && !(await p.$('.or-leggi')));
  await p.click('.or-voce >> nth=0 >> button:has-text("Chiedi il termine")');
  ck('un termine invertito: si legge la definizione', (await p.$$('.or-leggi')).length === 1 && (await p.$$('.or-voce .or-term')).length === n - 1);
  ck('il termine atteso resta visibile al docente', await p.isVisible('.or-voce >> nth=0 >> text=Termine atteso'));
  await p.click('button:has-text("Leggo la definizione → termine")');
  ck('tutti invertiti', (await p.$$('.or-leggi')).length === n);
  await p.click('button:has-text("Alterna")');
  ck('alternati', (await p.$$('.or-leggi')).length === Math.floor(n / 2));
  await (await p.$('.or-verso')).screenshot({ path: '/tmp/ov0.png' }); await (await p.$('.or-griglia')).screenshot({ path: '/tmp/ov.png' });
  await p.click('button:has-text("Leggo il termine → definizione")');
  ck('di nuovo tutti diretti', !(await p.$('.or-leggi')));
  ck('esiti ancora segnabili', await p.isVisible('.or-voce >> nth=0 >> .or-b.ok'));
  ck('nessun errore', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
