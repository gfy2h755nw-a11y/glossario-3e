// «Termina» premuto mentre si legge l'esito di una risposta: dopo 15 secondi non deve comparire la domanda successiva
// (prima andava in errore «Cannot read properties of null (reading 'r')») e non deve esserci penalità al rientro.
const C = require('./_comune'), { api, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio();
  await C.apriScritto(cer);
  await C.apriQuiz(cer, { soglia: 10 });
  const Cq = alunni.find((a) => a.id[0] !== 'F') || alunni[0];
  const br = await C.browser(); const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/quiz'); await p.fill('#qzCod', Cq.codice); await p.click('#qzVia'); await p.waitForSelector('.qz-op');
  await p.waitForTimeout(500);
  await p.click('.qz-op[data-l="A"]'); await p.waitForSelector('#qzAvanti');
  await p.click('#hdr button:has-text("Termina")'); await p.waitForSelector('text=Sessione terminata');
  await p.waitForTimeout(16500);
  ck('dopo 15 s resta «Sessione terminata»', await p.isVisible('text=Sessione terminata'), await p.evaluate(() => document.body.innerText.slice(0, 200)));
  ck('nessuna domanda ricomparsa', (await p.$$('.qz-op')).length === 0);
  ck('nessun errore nella pagina', err.length === 0, err.join(' | '));
  // al rientro nessuna domanda «lasciata a metà»
  const r = await api({ azione: 'quizinizio', codice: Cq.codice, disp: 'x' });
  ck('al rientro nessuna penalità per abbandono', r.ok && !r.dati.abbandono, JSON.stringify(r.dati && r.dati.abbandono));
  await br.close();
  C.fine();
})().catch(C.errore);
