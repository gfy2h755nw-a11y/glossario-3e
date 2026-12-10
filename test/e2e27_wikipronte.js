// Bozze della wiki preparate da Claude (11/12/2026): pubblicate con il sito in /wiki-bozze, il prof. Cerrato le carica con un clic.
const C = require('./_comune'), { api, ck } = C;
(async () => {
  const { cer } = await C.avvio();
  // una voce già approvata non deve cambiare
  await api({ azione: 'wikiimporta', codice: cer, file: { voci: [{ termine: 'Dentina', approfondimento: 'Testo approvato prima.' }] } });
  await api({ azione: 'wikiapprova', codice: cer, slug: 'dentina' });
  const br = await C.browser(), p = await C.entraApp(br, cer, { viewport: { width: 1400, height: 950 } }), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.evaluate(() => vai('wiki')); await p.waitForSelector('.wkli');
  ck('avviso delle bozze pronte', await p.isVisible('.wkpronte'));
  await p.click('.wkpronte .btn'); await p.click('#riamm button[data-i="0"]');
  await p.waitForFunction(() => /Bozze caricate/.test(document.body.innerText), null, { timeout: 600000 });
  const el = (await api({ azione: 'wiki', codice: cer })).dati;
  const conFig = el.voci.filter((v) => v.bozza && v.bozza.figura && /^[a-f0-9]{16}$/.test(v.bozza.figura.img));
  ck('500 voci con bozza', el.voci.filter((v) => v.bozza).length === 500, el.voci.length);
  ck('le bozze hanno la tavola', conFig.length >= 499, conFig.length);
  ck('8 aree segnate come caricate', Object.keys(el.lotti || {}).length === 8, el.lotti);
  const d = el.voci.find((v) => v.id === 'dentina');
  ck('voce approvata: copia online intatta', d.pub && /Testo approvato prima/.test(d.pub.approfondimento) && d.stato === 'approvata', d.stato);
  const img = conFig[100].bozza.figura.img, r = await fetch(C.B + '/wiki/img/' + img + '.jpg');
  ck('tavola servita', r.status === 200 && /image\/jpeg/.test(r.headers.get('content-type')));
  await p.click('#riamm button'); await p.waitForTimeout(500);
  ck('avviso sparito', !(await p.isVisible('.wkpronte')));
  ck('nessun errore nella pagina', err.length === 0, err);
  await br.close(); C.fine();
})().catch(C.errore);
