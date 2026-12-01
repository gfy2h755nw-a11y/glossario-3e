// App studente sul telefono, percorso completo con i clic veri: accesso (intro, «punto della situazione»), scelta sbagliata,
// «da rivedere» con commento, scelta giusta, approvata, cartellone, uscita; studente della 3F (tutte le aree);
// studente con termini ricevuti; studente ammesso dopo il quiz; pagine consenso, quiz e glossario pubblico.
// Si controllano errori della pagina, errori in console e richieste fallite.
const C = require('./_comune'), { api, ck, store } = C;
const IPHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' };
(async () => {
  const { cer, alunni } = await C.avvio();
  await C.apriScritto(cer);
  const st0 = await store(), terminiDi = (a) => Object.entries(st0.termini).filter(([, t]) => t.alunno_id === a.id).map(([id]) => id);
  const di3E = alunni.filter((a) => a.id[0] !== 'F'), di3F = alunni.filter((a) => a.id[0] === 'F');
  const [A, Bq] = di3E, F = di3F[0];
  const br = await C.browser();
  const problemi = [];
  const nuova = async (nome) => {
    const p = await (await br.newContext(IPHONE)).newPage();
    p.on('pageerror', (e) => problemi.push(nome + ' · errore: ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon|ServiceWorker|service worker|push/i.test(m.text())) problemi.push(nome + ' · console: ' + m.text()); });
    p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) problemi.push(nome + ' · ' + r.status() + ' ' + r.url().replace(C.B, '')); });
    return p;
  };
  const entra = async (p, codice) => {
    await p.goto(C.B + '/'); await p.fill('#cod', codice); await p.click('#bentra');
    await p.waitForFunction(() => window.S && S.d && S.d.utente, null, { timeout: 20000 });
    if (await p.$('#intro .isalta')) await p.click('#intro .isalta').catch(() => {});
    await p.waitForSelector('#puntoSit', { timeout: 10000 }).catch(() => {});
    if (await p.$('#ptOk')) await p.click('#ptOk');
    await p.waitForTimeout(300);
  };
  const aggiorna = async (p) => { await p.click('button:has-text("Aggiorna")'); await p.waitForTimeout(900); if (await p.$('#ptOk')) await p.click('#ptOk'); };
  const scegliUI = async (p, id, lett) => {
    await p.click('label[for="op_' + id + '_it_' + lett + '"]');
    await p.click('article:has(label[for="op_' + id + '_it_' + lett + '"]) button:has-text("scelta")');
    await p.waitForTimeout(900);
  };

  /* 1. studente della 3E: tutto il giro dello scritto */
  const p = await nuova('3E');
  await entra(p, A.codice);
  ck('3E: entra e vede i suoi 10 termini', (await p.$$('article.card .term-it')).length === 10, (await p.$$('article.card .term-it')).length);
  const tA = terminiDi(A), id0 = tA[0];
  const no = await C.lettera(id0, false), si = await C.lettera(id0, true);
  await scegliUI(p, id0, no);
  let st = await store();
  ck('3E: la scelta col dito arriva al server (inviata)', st.termini[id0].stato_it === 'inviata', st.termini[id0].stato_it);
  ck('3E: sulla scheda «in attesa del docente»', /in attesa del docente/.test(await p.textContent('main')));
  await api({ azione: 'revisiona', codice: cer, id: id0, lingua: 'it', esito: 'correggere', commento: 'Rileggi bene' });
  await aggiorna(p);
  const tx = await p.textContent('main');
  ck('3E: «Aggiorna» resta nella vista dello studente (non il quadro del docente)', !/Quadro generale/.test(tx) && (await p.$$('article.card .term-it')).length === 10);
  ck('3E: «Da rivedere» con il commento del docente', /Da rivedere/.test(tx) && /Rileggi bene/.test(tx));
  ck('3E: la definizione scartata non si può più scegliere', await p.$eval('#op_' + id0 + '_it_' + no, (i) => i.disabled));
  await scegliUI(p, id0, si);
  await api({ azione: 'revisiona', codice: cer, id: id0, lingua: 'it', esito: 'approvata' });
  await aggiorna(p);
  ck('3E: approvata, la definizione resta fissa', !!(await p.$('article:has(.term-it) .fixed-text')) && !(await p.$('#op_' + id0 + '_it_' + si)));
  ck('3E: senza scelta, «Conferma» avvisa e non invia', await (async () => {
    const id1 = tA[1]; await p.click('article:has(label[for="op_' + id1 + '_it_A"]) button:has-text("scelta")'); await p.waitForTimeout(300);
    return (await store()).termini[id1].stato_it !== 'inviata';
  })());
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(500);
  ck('3E: niente scorrimento orizzontale sul telefono', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p.screenshot({ path: '/tmp/studente-3e.png', fullPage: false });
  await p.click('button:has-text("Esci")'); await p.waitForSelector('#cod');
  ck('3E: «Esci» torna all\'accesso', true);

  /* 2. studente della 3F: termini di tutte le aree */
  if (F) {
    const pf = await nuova('3F'); await entra(pf, F.codice);
    ck('3F: entra e vede «tutte le aree» con i suoi termini', /tutte/.test(await pf.textContent('main')) && (await pf.$$('article.card .term-it')).length > 0);
    await pf.close();
  }

  /* 3. accesso con il link della scheda (?c=CODICE) */
  const pl = await nuova('link'); await pl.goto(C.B + '/?c=' + encodeURIComponent(Bq.codice));
  await pl.waitForFunction(() => window.S && S.d && S.d.utente, null, { timeout: 20000 }).catch(() => {});
  ck('link della scheda: entra direttamente e toglie il codice dall\'indirizzo', await pl.evaluate(() => !!(window.S && S.d && S.d.utente)) && !/c=/.test(pl.url()), pl.url());
  await pl.close();

  /* 4. ammesso dopo il quiz: schermata della tappa successiva */
  for (const id of terminiDi(Bq)) await api({ azione: 'scegli', codice: Bq.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  await api({ azione: 'approvacorrette', codice: cer, lingua: 'it' });
  await api({ azione: 'impostazioni', codice: cer, partenza: C.ora(-3 * C.GIORNO), scadenzaIt: C.ora(-60000) });
  await C.apriQuiz(cer, { soglia: 10 });
  const s = (await api({ azione: 'quizinizio', codice: Bq.codice, disp: 'b' })).dati;
  for (let i = 0; i < 10; i++) await api({ azione: 'quizrisposta', codice: Bq.codice, scelta: (await C.corrente(Bq.id)).g, tok: s.tok });
  const pb = await nuova('ammesso'); await entra(pb, Bq.codice);
  ck('ammesso: vede la schermata del quiz superato', /superat|ammess|Complimenti/i.test(await pb.textContent('main')), (await pb.textContent('main')).slice(0, 160));
  await pb.close();

  /* 5. escluso (A non ha finito alla scadenza): entra, legge il messaggio */
  const pe = await nuova('escluso'); await entra(pe, A.codice);
  ck('escluso: entra e vede che può ancora fare quiz e interrogazione', /QUIZ/i.test(await pe.textContent('body')));
  await pe.close();

  /* 6. pagine collegate: consenso, quiz, glossario pubblico */
  const pc = await nuova('consenso'); await pc.goto(C.B + '/consenso?c=' + encodeURIComponent(A.codice)); await pc.waitForTimeout(1500);
  ck('pagina del consenso: riconosce lo studente e chiede i dati', /Data di nascita/.test(await pc.textContent('body')) && (await pc.$$('input')).length >= 2);
  await pc.close();
  const pq = await nuova('quiz'); await pq.goto(C.B + '/quiz'); await pq.fill('#qzCod', A.codice); await pq.click('#qzVia'); await pq.waitForSelector('.qz-op', { timeout: 10000 }).catch(() => {});
  ck('pagina del quiz: l\'escluso può fare il quiz', (await pq.$$('.qz-op')).length >= 2);
  await pq.close();
  const pg = await nuova('glossario'); await pg.goto(C.B + '/glossario'); await pg.waitForTimeout(1500);
  ck('glossario pubblico: si apre', (await pg.textContent('body')).length > 100);
  await pg.close();

  ck('nessun errore, nessuna richiesta fallita in tutto il giro', problemi.length === 0, problemi.slice(0, 8).join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
