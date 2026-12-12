// Interrogazione al PC: cruscotto scuro (voto dello scritto, gauge, probabilità, livello e costanza), termini su due colonne,
// barra fissa con punti e Salva. La simulazione mostra lo stesso cruscotto con dati di esempio.
const C = require('./_comune'), { ck, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriQuiz(cer, {});
  const A = alunni.filter((a) => a.classe === '3E')[1], sup = new Date(Date.now() - 864e5).toISOString();
  await patch('alunni', A.id, { quiz: { ok: {}, superata: sup, sessioni: [] } });
  const br = await C.browser(); const p = await C.entraApp(br, cer, { viewport: { width: 1366, height: 900 } });
  await p.evaluate(() => vai('orale')); await p.waitForTimeout(400);
  await p.evaluate(() => simulaOrale(false)); await p.waitForSelector('#oraleScheda.orcru', { timeout: 15000 });
  let t = await p.textContent('#oraleScheda');
  ck('simulazione: stesso cruscotto con dati di esempio', /Voto dello scritto/i.test(t) && /Avanzato/.test(t) && /62%/.test(t) && (await p.$$('#oraleScheda svg')).length >= 2, t.slice(0, 200));
  ck('simulazione: termini e barra dei punti con Salva', (await p.$$('.or-griglia .or-voce')).length === 10 && !!(await p.$('#orPunti .or-salvab .btn')));
  if (process.env.FOTO) await p.screenshot({ path: '/tmp/simulazione.png' });
  await p.evaluate(() => { S.or = null; vistaDocente(); });
  await p.evaluate((id) => pescaOrale(id), A.id); await p.waitForSelector('#oraleScheda.orcru', { timeout: 15000 });
  t = await p.textContent('#oraleScheda');
  ck('interrogazione vera: cruscotto con il nome dello studente e il voto dello scritto', t.includes(A.nome) && /Voto dello scritto/i.test(t));
  ck('altri dati dello studente in «Altri dati»', !!(await p.$('.orc-det #orInfo')));
  await p.evaluate(() => { for (let i = 0; i < S.or.esiti.length; i++) esitoOrale(i, 1); });
  ck('barra: Salva attivo quando tutti gli esiti sono segnati', await p.$eval('#orPunti .or-salvab .btn', (b) => !b.disabled));
  ck('nessun errore JS', !p._err.length, p._err.join(' | '));
  await br.close(); C.fine();
})().catch(C.errore);
