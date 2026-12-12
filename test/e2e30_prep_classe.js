// «Oggi»: quando il quiz è finito per tutta la classe, al posto dei progressi del quiz un gauge con il livello medio
// della preparazione degli ammessi. Se qualcuno della classe ha ancora tempo, resta il riquadro del quiz.
const C = require('./_comune'), { ck, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriQuiz(cer, {});
  const ora = Date.now(), E = alunni.filter((a) => a.classe === '3E'), F = alunni.filter((a) => a.classe === '3F');
  const br = await C.browser(); const p = await C.entraApp(br, cer, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const vedi = async () => { await p.evaluate(() => vai('cruscotto')); await p.waitForTimeout(500); return p.evaluate(() => ({ quiz: !!document.querySelector('#oggiQuiz'), prep: [...document.querySelectorAll('[data-prep-classe]')].map((x) => x.getAttribute('data-prep-classe')), t: (document.querySelector('[data-prep-classe]') || {}).innerText || '' })); };
  let v = await vedi();
  ck('quiz aperto per tutti: riquadro del quiz, nessun gauge', v.quiz && !v.prep.length, JSON.stringify(v));
  // 3E: tutti superati o scaduti; 3F: uno ha ancora tempo (proroga)
  await p.evaluate(({ e, f, ora }) => {
    S.d.quiz = S.d.quiz || [];
    const set = (id, o) => { const i = S.d.quiz.findIndex((q) => q.id === id); const q = Object.assign({}, quizDi(id), { id }, o); if (i >= 0) S.d.quiz[i] = q; else S.d.quiz.push(q); };
    e.forEach((id, i) => set(id, i < e.length - 2 ? { superata: new Date(ora - 864e5).toISOString(), stato: 'superato' } : { superata: null, scadenza: new Date(ora - 3600e3).toISOString(), stato: 'scaduto' }));
    f.forEach((id, i) => set(id, i === 0 ? { superata: null, scadenza: new Date(ora + 2 * 864e5).toISOString(), stato: 'in corso' } : { superata: new Date(ora - 864e5).toISOString(), stato: 'superato' }));
    const A = S.d.admin = S.d.admin || {}; A.allenamento = { aperto: true, dal: new Date(ora - 5 * 864e5).toISOString() }; A.allena = A.allena || {}; A.attivita = A.attivita || {};
    e.forEach((id, i) => { const lv = [10, 40, 70, 100, 125, 160, 180][i % 7]; A.allena[id] = { stima: { prob: 50, livello: 0, pronti: lv, obiettivo: 175, pool: 250 }, sim: [] }; A.attivita[id] = Object.assign({}, A.attivita[id], { minutiAllena: 30 + i * 5 }); });
  }, { e: E.map((a) => a.id), f: F.map((a) => a.id), ora });
  v = await vedi();
  ck('3E finita: gauge della preparazione per la 3E', v.prep.join() === '3E' && /Preparazione all'interrogazione · 3E/i.test(v.t) && /livello medio della classe/i.test(v.t), JSON.stringify(v));
  ck('3F con uno studente che ha ancora tempo: resta il riquadro del quiz (solo 3F), niente gauge per la 3F', v.quiz && v.prep.indexOf('3F') < 0);
  const nq = await p.evaluate(() => (document.querySelector('#oggiQuiz .oq-n span') || {}).textContent || '');
  ck('riquadro del quiz: conta solo la 3F', nq.indexOf('su ' + F.length) >= 0, nq);
  if (process.env.FOTO) await (await p.$('[data-prep-classe="3E"]')).screenshot({ path: '/tmp/prepclasse.png' });
  // tutte e due finite
  await p.evaluate(({ f, ora }) => { const i = S.d.quiz.findIndex((q) => q.id === f); S.d.quiz[i] = Object.assign({}, S.d.quiz[i], { scadenza: new Date(ora - 60e3).toISOString(), stato: 'scaduto' }); }, { f: F[0].id, ora });
  v = await vedi();
  ck('quiz finito per tutte le classi: solo i gauge (3E e 3F), niente riquadro del quiz', !v.quiz && v.prep.join() === '3E,3F', JSON.stringify(v));
  ck('nessun errore JS', !p._err.length, p._err.join(' | '));
  await br.close(); C.fine();
})().catch(C.errore);
