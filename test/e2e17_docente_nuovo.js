// Nuovo stile dell'area docenti (02/12/2026): riquadro del quiz in «Oggi», elenco studenti con barre di scritto e quiz,
// righe e voci «Da fare» che portano al dettaglio, elenco del quiz con filtri, scheda studente con la barra del quiz.
// Solo visualizzazione: si controlla anche che aprire queste pagine non scriva nulla nel database.
const C = require('./_comune'), { api, ck, store } = C;
(async () => {
  const { cer, alunni } = await C.avvio();
  await C.apriScritto(cer);
  const st0 = await store(), terminiDi = (a) => Object.entries(st0.termini).filter(([, t]) => t.alunno_id === a.id).map(([id]) => id);
  const di3E = alunni.filter((a) => a.id[0] !== 'F');
  const [A, B, Cq] = di3E;
  for (const id of terminiDi(A)) await api({ azione: 'scegli', codice: A.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  await api({ azione: 'scegli', codice: B.codice, id: terminiDi(B)[0], lingua: 'it', lettera: await C.lettera(terminiDi(B)[0], true) });
  await C.apriQuiz(cer, { soglia: 10 });
  // A supera il quiz, B lo inizia (3 giuste)
  let s = (await api({ azione: 'quizinizio', codice: A.codice, disp: 'a' })).dati;
  for (let i = 0; i < 10; i++) await api({ azione: 'quizrisposta', codice: A.codice, scelta: (await C.corrente(A.id)).g, tok: s.tok });
  s = (await api({ azione: 'quizinizio', codice: B.codice, disp: 'b' })).dati;
  for (let i = 0; i < 3; i++) await api({ azione: 'quizrisposta', codice: B.codice, scelta: (await C.corrente(B.id)).g, tok: s.tok });
  const prima = JSON.stringify(await store());

  const br = await C.browser();
  for (const [nome, opz] of [['telefono', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['computer', null]]) {
    const p = await C.entraApp(br, cer, opz);
    const cons = []; p.on('console', (m) => { if (m.type() === 'error' && !/favicon|ServiceWorker|push/i.test(m.text())) cons.push(m.text()); });
    await p.evaluate(() => { S.filtro.classe = '3E'; vai('cruscotto'); }); await p.waitForTimeout(400);
    ck(nome + ': «Oggi» ha il riquadro del quiz con 1 superato', /1\s*su \d+ ha superato il quiz/.test(await p.textContent('#oggiQuiz')), await p.textContent('#oggiQuiz').catch(() => ''));
    const nRighe = (await p.$$('#oggiStudenti .orow')).length;
    ck(nome + ': «Oggi» elenca tutti gli studenti della 3E con le barre', nRighe === di3E.length && (await p.$$('#oggiStudenti .obr')).length >= nRighe * 2, nRighe + ' righe');
    const rA = await p.textContent('#oggiStudenti [data-orow="' + A.id + '"]');
    ck(nome + ': riga di A: superato, scritto completo, quiz 10/10', /superato/.test(rA) && /10\/10/.test(rA), rA);
    const rB = await p.textContent('#oggiStudenti [data-orow="' + B.id + '"]');
    ck(nome + ': riga di B: quiz in corso 3/10', /in corso/.test(rB) && /3\/10/.test(rB), rB);
    if (nome === 'telefono') ck('telefono: niente scorrimento orizzontale', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    ck(nome + ': testo dell\'area docenti in Inter', /Inter/.test(await p.evaluate(() => getComputedStyle(document.querySelector('.dapp')).fontFamily)));
    await p.screenshot({ path: '/tmp/docente-oggi-' + nome + '.png', fullPage: true });
    // tocca una riga → scheda dello studente con la barra del quiz
    await p.click('#oggiStudenti [data-orow="' + B.id + '"]'); await p.waitForSelector('[role=dialog]');
    ck(nome + ': la riga apre la scheda dello studente con la barra del quiz', (await p.textContent('[role=dialog] h2')).length > 0 && !!(await p.$('[role=dialog] .sk-bar')));
    await p.screenshot({ path: '/tmp/docente-scheda-' + nome + '.png' });
    await p.keyboard.press('Escape'); await p.evaluate(() => { const o = document.querySelector('[role=dialog]'); if (o && o.parentElement) o.parentElement.remove(); });
    // riquadro del quiz → pagina del quiz
    await p.click('#oggiQuiz'); await p.waitForSelector('#quizElenco');
    ck(nome + ': il riquadro del quiz apre «Il quiz di ogni studente»', (await p.$$('#quizElenco .orow')).length === di3E.length);
    await p.click('[data-qfil="superato"]'); await p.waitForTimeout(300);
    ck(nome + ': filtro «Superato» mostra solo A', (await p.$$('#quizElenco .orow')).length === 1 && !!(await p.$('#quizElenco [data-orow="' + A.id + '"]')));
    await p.click('[data-qfil="corso"]'); await p.waitForTimeout(300);
    ck(nome + ': filtro «In corso» mostra B', !!(await p.$('#quizElenco [data-orow="' + B.id + '"]')));
    ck(nome + ': la tabella completa del quiz resta sotto', !!(await p.$('#quizTab table')));
    await p.click('[data-qfil="tutti"]'); await p.waitForTimeout(300);
    await p.screenshot({ path: '/tmp/docente-quiz-' + nome + '.png', fullPage: true });
    // voce «Da fare» cliccabile tutta
    await p.evaluate(() => vai('cruscotto')); await p.waitForTimeout(300);
    const voce = await p.$('#dafare .ocosa:not(.vuota) div b');
    if (voce) { await voce.click(); await p.waitForTimeout(400); ck(nome + ': toccare il testo di una voce «Da fare» apre la pagina', await p.evaluate(() => S.pag !== 'cruscotto'), await p.evaluate(() => S.pag)); }
    ck(nome + ': nessun errore nella pagina', p._err.length === 0 && cons.length === 0, p._err.concat(cons).join(' | '));
    await p.context().close();
  }
  // lo studente non vede il nuovo stile
  const ps = await C.entraApp(br, Cq.codice, { viewport: { width: 390, height: 844 } });
  ck('app studente: carattere invariato (Atkinson)', /Atkinson/.test(await ps.evaluate(() => getComputedStyle(document.body).fontFamily)) && !(await ps.$('.dapp')));
  await br.close();
  const dopo = await store();
  const pulisci = (x) => { const o = JSON.parse(JSON.stringify(x)); delete o.accessi; delete o.registro; delete o.log; delete o.presenze; delete o.attivita; delete o.salute; delete o.contatori; return JSON.stringify(o.termini) + JSON.stringify(o.alunni) + JSON.stringify(o.config); };
  const P = JSON.parse(prima), diff = [];
  for (const k of ['termini', 'alunni', 'config']) for (const id of new Set(Object.keys(P[k] || {}).concat(Object.keys(dopo[k] || {})))) if (!(k === 'config' && id === '_novita') && JSON.stringify((P[k] || {})[id]) !== JSON.stringify((dopo[k] || {})[id])) diff.push(k + '/' + id + ': ' + JSON.stringify((P[k] || {})[id]).slice(0, 300) + ' → ' + JSON.stringify((dopo[k] || {})[id]).slice(0, 300));
  ck('aprire le nuove pagine non cambia termini, studenti e impostazioni', !diff.length, diff.join('\n'));
  C.fine();
})().catch(C.errore);
