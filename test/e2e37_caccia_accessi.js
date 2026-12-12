// Caccia all'errore: fogli di accesso stampabili e presenza in «Collegati ora».
const C = require('./_comune'), { api, ck } = C;
const K = require('./_caccia');
(async () => {
  const { cer, alunni } = await K.prepara();
  const A = alunni.find((a) => a.classe === '3E');
  // presenza: entrata e segnale periodico
  let r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('lo studente entra', r.ok, r.errore);
  r = await api({ azione: 'cacciaping', codice: A.codice });
  ck('segnale di presenza', r.ok);
  r = await api({ azione: 'online', codice: cer });
  const riga = r.ok && (r.dati.righe || []).find((x) => x.nome === A.nome);
  ck('in «Collegati ora» come caccia all\'errore', riga && riga.dove === 'caccia', riga || r.errore);
  r = await api({ azione: 'cacciaaccessi', codice: A.codice });
  ck('i codici non si leggono con un codice studente', !r.ok);
  // fogli di accesso
  const br = await C.browser(), p = await C.entraApp(br, cer); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.evaluate(() => vai('caccia')); await p.waitForSelector('text=Fogli di accesso');
  await p.selectOption('#ccAccCl', '3F');
  const [w] = await Promise.all([p.waitForEvent('popup'), p.click('text=Stampa i fogli di accesso')]);
  await w.waitForSelector('.pg'); await w.waitForTimeout(300);
  const n = await w.$$eval('.pg', (x) => x.length), txt = await w.textContent('body');
  ck('un foglio per studente della 3F', n === 10, n);
  ck('QR, indirizzo /caccia e codice', (await w.$$('.qr svg')).length === 10 && txt.includes('/caccia') && alunni.filter((a) => a.classe === '3F').every((a) => txt.includes(a.codice)));
  ck('scadenze delle 4 fasi', /Scade/.test(txt) && /Entro/.test(txt));
  ck('nessun riferimento alla scuola', !/Barsanti|Salvetti|Istituto|scuola/i.test(txt), txt.match(/Barsanti|Salvetti|Istituto|scuola/i));
  await w.screenshot({ path: '/tmp/ca1.png' });
  ck('nessun errore', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
