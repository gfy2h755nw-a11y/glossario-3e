// Wiki del glossario (10/12/2026): bozze importate, solo il prof. Cerrato le vede e le approva; online solo le voci approvate;
// pagine /wiki e /wiki/<voce>; «Approfondisci» sulla pagina pubblica; sezione Wiki nell'app.
const C = require('./_comune'), { api, store, ck } = C;
const fs = require('fs');
(async () => {
  const { cer, alunni } = await C.avvio();
  const st = await store(), coll = (st.config.main.docenti || []).find((d) => !d.admin && d.codice !== cer);
  const file = JSON.parse(fs.readFileSync(__dirname + '/wiki-esempio.json', 'utf8'));
  // permessi: colleghi e alunni non vedono la wiki
  if (coll) ck('un collega non entra nella wiki', !(await api({ azione: 'wiki', codice: coll.codice })).ok);
  ck('un alunno non entra nella wiki', !(await api({ azione: 'wiki', codice: alunni[0].codice })).ok);
  ck('senza codice non si importa', !(await api({ azione: 'wikiimporta', file })).ok);
  // importazione
  const imp = await api({ azione: 'wikiimporta', codice: cer, file });
  ck('bozze importate', imp.ok && imp.dati.importate === file.voci.length, imp);
  let el = (await api({ azione: 'wiki', codice: cer })).dati;
  ck('500 termini (terze e quarta), bozze da rivedere', el.termini.length === 500 && el.voci.filter((v) => v.stato === 'bozza').length === file.voci.length);
  // nessuna voce online prima dell'approvazione
  let r = await fetch(C.B + '/wiki/dentina'); ck('bozza non online (404)', r.status === 404);
  ck('indice vuoto', /Le prime voci saranno online/.test(await (await fetch(C.B + '/wiki')).text()));
  // approvazione
  ck('approva Dentina', (await api({ azione: 'wikiapprova', codice: cer, slug: 'dentina' })).ok);
  ck('approva Smalto', (await api({ azione: 'wikiapprova', codice: cer, slug: 'smalto' })).ok);
  r = await fetch(C.B + '/wiki/dentina'); let h = await r.text();
  ck('voce online', r.status === 200 && /<h1>Dentina<\/h1>/.test(h));
  ck('link alle voci online, testo semplice per le altre', /href="\/wiki\/smalto"/.test(h) && !/href="\/wiki\/polpa-dentale"/.test(h));
  ck('disegno e riquadro', /<aside class="ib">/.test(h) && /<svg viewBox/.test(h));
  ck('nessun nome di studente o scuola', !/Barsanti|Salvetti|3E|3F/.test(h));
  // modifica dopo l'approvazione: online resta la copia approvata
  const b = el.voci.find((v) => v.id === 'dentina').bozza;
  await api({ azione: 'wikisalva', codice: cer, slug: 'dentina', bozza: Object.assign({}, b, { approfondimento: 'TESTO NUOVO NON APPROVATO' }) });
  h = await (await fetch(C.B + '/wiki/dentina')).text();
  ck('modifica non approvata non va online', !/TESTO NUOVO/.test(h));
  el = (await api({ azione: 'wiki', codice: cer })).dati;
  ck('voce torna da rivedere, copia online intatta', el.voci.find((v) => v.id === 'dentina').stato === 'bozza' && !!el.voci.find((v) => v.id === 'dentina').pub);
  // reimportare non tocca le voci già online
  const imp2 = await api({ azione: 'wikiimporta', codice: cer, file });
  ck('reimportazione: le voci online restano', imp2.dati.saltate.length === 2, imp2.dati);
  // immagini: caricamento (solo prof. Cerrato) e pagina /wiki/img/<id>.jpg
  const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  ck('un alunno non carica immagini', !(await api({ azione: 'wikiimmagine', codice: alunni[0].codice, data: px })).ok);
  const im = await api({ azione: 'wikiimmagine', codice: cer, data: px });
  ck('immagine caricata', im.ok && /^[a-f0-9]{16}$/.test(im.dati.id), im);
  const ri = await fetch(C.B + '/wiki/img/' + im.dati.id + '.jpg'); ck('immagine servita', ri.status === 200 && /image\/png/.test(ri.headers.get('content-type')));
  ck('immagine inesistente: 404', (await fetch(C.B + '/wiki/img/0123456789abcdef.jpg')).status === 404);
  const bz = (await api({ azione: 'wiki', codice: cer })).dati.voci.find((v) => v.id === 'smalto').bozza;
  await api({ azione: 'wikiapprova', codice: cer, slug: 'smalto', bozza: Object.assign({}, bz, { figura: { img: im.dati.id, didascalia: 'Prova', credito: 'Foto di prova' } }) });
  ck('figura nella voce online', new RegExp('/wiki/img/' + im.dati.id).test(await (await fetch(C.B + '/wiki/smalto')).text()));
  // quarta: voce dell'area Implantoprotesi con la definizione del cartellone
  await api({ azione: 'wikiimporta', codice: cer, file: { voci: [{ termine: 'Scanbody', approfondimento: 'Prova della quarta.' }] } });
  ck('approva Scanbody', (await api({ azione: 'wikiapprova', codice: cer, slug: 'scanbody' })).ok);
  const def4 = require('../netlify/functions/lib/wiki-4e').TERMINI[7].find((t) => t[0] === 'Scanbody')[1];
  h = await (await fetch(C.B + '/wiki/scanbody')).text();
  ck('voce della quarta con la definizione del cartellone', h.indexOf(def4.replace(/'/g, '&#39;')) > 0 && /Implantoprotesi/.test(h));
  ck('indice con le aree della quarta', /Implantoprotesi/.test(await (await fetch(C.B + '/wiki')).text()));
  // rimanda e ritira
  ck('rimanda senza nota: errore', !(await api({ azione: 'wikirimanda', codice: cer, slug: 'polpa-dentale', nota: '' })).ok);
  ck('rimanda con nota', (await api({ azione: 'wikirimanda', codice: cer, slug: 'polpa-dentale', nota: 'Più semplice' })).dati.voce.stato === 'rimandata');
  ck('ritira Smalto', (await api({ azione: 'wikiritira', codice: cer, slug: 'smalto' })).ok);
  ck('Smalto non più online', (await fetch(C.B + '/wiki/smalto')).status === 404);
  // pagina pubblica del glossario: elenco delle voci online
  const pb = await api({ azione: 'pubblico' });
  ck('pagina pubblica: elenco voci della wiki', JSON.stringify(pb.dati.wiki.sort()) === '["dentina","scanbody"]', pb.dati.wiki);
  // sezione Wiki nell'app
  const br = await C.browser(), p = await C.entraApp(br, cer, { viewport: { width: 1400, height: 950 } }), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.evaluate(() => vai('wiki')); await p.waitForSelector('.wkli');
  ck('sezione Wiki: elenco delle voci', (await p.$$('.wkli')).length === 65);
  await p.evaluate(() => wkApri('cuspide')); await p.waitForSelector('#wkA');
  ck('editor con approfondimento', (await p.inputValue('#wkA')).length > 200);
  await p.fill('#wkE', 'dal latino *cuspis*'); await p.dispatchEvent('#wkE', 'input');
  await p.evaluate(() => wkVista('anteprima')); await p.waitForTimeout(800);
  const prev = await p.evaluate(() => { const f = document.getElementById('wkPrev'); return f && f.srcdoc; });
  ck('anteprima con la modifica', /<i>cuspis<\/i>/.test(prev || ''));
  await p.evaluate(() => wkVista('modifica'));
  await p.evaluate(() => wkApprova()); await p.click('#riamm button[data-i="0"]'); await p.waitForTimeout(600);
  ck('approvata dall\'app', (await fetch(C.B + '/wiki/cuspide')).status === 200);
  ck('nessun errore nella pagina', err.length === 0, err);
  await br.close();
  C.fine();
})().catch(C.errore);
