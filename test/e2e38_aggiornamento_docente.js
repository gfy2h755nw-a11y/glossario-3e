// Il docente vede la preparazione aggiornata senza premere «Aggiorna»: i dati si rinnovano da soli
// (ogni 5 minuti in primo piano e al ritorno nell'app), mai mentre scrive o con una finestra aperta.
const C = require('./_comune'), { api, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  await C.apriQuiz(cer, { soglia: 20 });
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  const a = alunni.find((x) => x.id[0] !== 'F');
  const s = (await api({ azione: 'quizinizio', codice: a.codice, disp: 'a' })).dati;
  for (let i = 0; i < 20; i++) await api({ azione: 'quizrisposta', codice: a.codice, scelta: (await C.corrente(a.id)).g, tok: s.tok });
  const br = await C.browser(), p = await C.entraApp(br, cer); const err = []; p.on('pageerror', (e) => err.push(e.message));
  const pronti = () => p.evaluate((id) => { const z = ((S.d.admin || {}).allena || {})[id]; return z && z.stima ? z.stima.pronti : 0; }, a.id);
  const prima = await pronti();
  // lo studente si allena mentre il docente ha l'app aperta
  const e = (await api({ azione: 'allenaentra', codice: a.codice })).dati, pool = e.termini.filter((t) => !t.own);
  for (let g = 0; g < 3; g++) await api({ azione: 'allenaesito', codice: a.codice, eventi: pool.slice(0, 50).map((t) => ({ k: t.k, modo: 'scrivi', liv: 1 })), sim: { punti: 7, n: 10 } });
  ck('senza aggiornamento il dato resta quello di prima', (await pronti()) === prima);
  // con un campo in uso o una finestra aperta non si aggiorna
  await p.evaluate(() => { aggUltimo = 0; const i = document.createElement('input'); i.id = 'provaFocus'; document.body.appendChild(i); i.focus(); aggiornaSilenzioso(); });
  await p.waitForTimeout(800);
  ck('mentre scrivi non si aggiorna', (await pronti()) === prima);
  await p.evaluate(() => { document.getElementById('provaFocus').remove(); });
  // al ritorno nell'app (o dopo 5 minuti) i dati si rinnovano
  await p.evaluate(() => { vai('cruscotto'); aggUltimo = 0; aggiornaSilenzioso(); });
  await p.waitForTimeout(1200);
  const dopo = await pronti();
  ck('preparazione aggiornata da sola', dopo > prima, prima + ' → ' + dopo);
  ck('pagina ridisegnata senza errori', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
