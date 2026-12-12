// Caccia all'errore, pagina dello studente (/caccia): scheda a tempo, menu a 5 opzioni, cartella, ripassi, capitoli con incolla bloccato.
const C = require('./_comune'), { api, ck, store, patch } = C;
const K = require('./_caccia');
(async () => {
  const { cer, alunni, sposta, ORA, H } = await K.prepara();
  const A = alunni.find((a) => a.classe === '3E'), KA = 'main__' + A.id;
  const br = await C.browser();
  // 1) dall'app dello studente: la scheda «Caccia all'errore»
  const pa = await C.entraApp(br, A.codice, { viewport: { width: 390, height: 844 } });
  ck('app studente: scheda della caccia', await pa.isVisible('#cardCaccia'));
  await pa.close();
  const p = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/caccia?c=' + A.codice); await p.waitForSelector('text=Fase 1 · Trova gli errori');
  ck('pagina: fase 1 con 5 schede', (await p.$$('.it')).length === 5);
  await p.screenshot({ path: '/tmp/cs1.png', fullPage: true });
  await p.click('[data-a=apri][data-i="0"]'); await p.waitForSelector('#tm');
  ck('scheda: timer e contatore', /\d+:\d\d/.test(await p.textContent('#tm')) && Number(await p.textContent('#cnt')) > 0);
  // risolve la scheda dal browser
  for (let g = 0; g < 12; g++) {
    const w = await p.$('.w[data-a=tocca]:text-matches("zz$")'); if (!w) break;
    await w.click(); await p.waitForSelector('#opz');
    if (g === 0) { await p.screenshot({ path: '/tmp/cs2.png' }); await p.click('#opz button:text-matches("aa$")'); await p.waitForFunction(() => /riprova/.test(document.getElementById('msg').textContent)); ck('opzione sbagliata: riprova', true); }
    const bs = await p.$$('#opz button'); for (const b of bs) { const t = await b.textContent(); if (!/(zz|aa|bb|cc)$/.test(t)) { await b.click(); break; } }
    await p.waitForTimeout(250);
  }
  await p.waitForSelector('text=Scheda risolta'); ck('scheda risolta nel browser', true);
  await p.click('text=Vai alle schede'); await p.waitForSelector('.it');
  ck('seconda scheda sbloccata', await p.isVisible('[data-a=apri][data-i="1"]'));
  // parola giusta toccata: «era corretta»
  await p.click('[data-a=apri][data-i="1"]'); await p.waitForSelector('#tm');
  const w = await p.$('.w[data-a=tocca]:not(:text-matches("zz$"))'); const parola = await w.textContent(); await w.click(); await p.waitForSelector('#opz');
  const bs = await p.$$('#opz button'); for (const b of bs) { if ((await b.textContent()) !== parola) { await b.click(); break; } }
  await p.waitForSelector('.toast:has-text("era corretta")'); ck('parola giusta: era corretta', true);
  // altre schede dall'API, poi scadenza della fase 1
  for (const i of [1, 2]) {
    const s = (await api({ azione: 'cacciaapri', codice: A.codice, i })).dati;
    for (const t of s.testo.filter((x) => x.t && /zz$/.test(x.x))) { const o = K.giusta((await api({ azione: 'cacciaopzioni', codice: A.codice, i, t: t.i })).dati.opzioni); await api({ azione: 'cacciascegli', codice: A.codice, i, t: t.i, o }); }
  }
  await sposta(ORA - 1000, ORA + 4 * H, ORA + 6 * H, ORA + 8 * H);
  await p.goto(C.B + '/caccia?c=' + A.codice); await p.waitForSelector('text=Fase 2 · Studia');
  ck('fase 2 aperta dopo la scadenza', true);
  await p.click('[data-a=vai][data-v=cartella]'); await p.waitForSelector('[data-a=leggi]');
  ck('cartella con 9 schede', (await p.$$('[data-a=leggi]')).length === 9);
  await p.click('[data-a=leggi] >> nth=0'); await p.waitForSelector('.w.ok');
  await p.screenshot({ path: '/tmp/cs3.png', fullPage: true });
  ck('scheda vera con errori trovati', true);
  await p.click('[data-a=chiudiScheda]'); await p.goto(C.B + '/caccia?c=' + A.codice); await p.waitForSelector('[data-a=ripasso]');
  await p.click('[data-a=ripasso]'); await p.waitForSelector('.q');
  await p.screenshot({ path: '/tmp/cs4.png' });
  for (let i = 0; i < 10; i++) { const bs2 = await p.$$('.opz button'); for (const b of bs2) { if (!/(zz|aa|bb|cc)$/.test(await b.textContent())) { await b.click(); break; } } await p.waitForSelector('[data-a=avanti]'); await p.click('[data-a=avanti]'); }
  await p.waitForSelector('text=Ripasso finito'); ck('ripasso completato', true);
  // porta la preparazione oltre il 60% dall'API e chiude la fase 2
  for (let g = 0; g < 10; g++) { const r = await api({ azione: 'cacciaripasso', codice: A.codice }); for (const q of r.dati.q) await api({ azione: 'cacciarisposta', codice: A.codice, o: K.giusta(q.o) }); }
  await sposta(ORA - 2000, ORA - 1000, ORA + 6 * H, ORA + 8 * H);
  await p.goto(C.B + '/caccia?c=' + A.codice); await p.waitForSelector('text=Fase 3 · Riassunto');
  await p.click('[data-a=cap][data-k="0"]'); await p.waitForSelector('#ta');
  await p.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'incollato'); document.getElementById('ta').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  ck('incolla bloccato', (await p.inputValue('#ta')) === '' && await p.isVisible('.toast:has-text("incollare")'));
  await p.type('#ta', 'Il materiale va lavorato con cura. ', { delay: 5 });
  await p.fill('#ta', Array(160).fill('materiale').join(' ')); await p.dispatchEvent('#ta', 'input');
  ck('consegna attiva oltre 150 parole', !(await p.isDisabled('#consegna')));
  await p.screenshot({ path: '/tmp/cs5.png' });
  await p.click('#consegna'); await p.waitForSelector('text=consegnato');
  const st = (await store()).caccia_st[KA];
  ck('capitolo consegnato con registro', st.f3.cap[0].st === 'consegnato' && st.f3.cap[0].reg.tasti > 0 && st.f3.cap[0].reg.incolla === 1, st.f3.cap[0].reg);
  ck('nessun errore nella pagina', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
