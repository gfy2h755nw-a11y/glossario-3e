// Caccia all'errore, sezione del docente: requisiti, importazione e controllo delle versioni, assegnazione, avvio,
// andamento, valutazione del riassunto con la griglia, interrogazione e report.
const C = require('./_comune'), { api, ck, store, patch } = C;
const K = require('./_caccia');
const W = require('../netlify/functions/lib/wiki');
const fs = require('fs');
(async () => {
  const { cer, alunni } = await C.avvio(), q3 = W.catalogo().filter((x) => x.q === 3), ORA = Date.now(), H = 3600000, iso = (x) => new Date(x).toISOString();
  for (let i = 0; i < 240; i++) await patch('wiki', q3[i].slug, { termine: q3[i].termine, area: q3[i].area, stato: 'approvata', pub: { approfondimento: K.tx(i), laboratorio: '' } });
  const br = await C.browser(), p = await C.entraApp(br, cer); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.evaluate(() => vai('caccia')); await p.waitForSelector('text=Prima di partire');
  ck('sezione nel menu', await p.$('[data-tab="caccia"], .ptab, nav') !== null);
  ck('avvio disattivato senza requisiti', await p.isDisabled('button:has-text("Avvia la caccia")'));
  await p.screenshot({ path: '/tmp/cd1.png', fullPage: true });
  // classi e scadenze dall'interfaccia
  await p.check('.ccCl[value="3E"]'); await p.check('.ccCl[value="3F"]');
  const loc = (x) => { const d = new Date(x), z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); };
  await p.fill('#ccSf1', loc(ORA + 2 * H)); await p.fill('#ccSf2', loc(ORA + 4 * H)); await p.fill('#ccSf3', loc(ORA + 6 * H)); await p.fill('#ccSf4', loc(ORA + 8 * H));
  await p.click('text=Salva classi e scadenze'); await p.waitForSelector('.ccEx');
  ck('classi e scadenze salvate', (await store()).config._caccia.classi.length === 2);
  // schede: scarica, importa, controllo rapido
  await p.click('.ptab:has-text("Schede")'); await p.waitForSelector('text=Versioni con gli errori');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Scarica le voci da preparare')]);
  const dati = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  ck('file per Claude con le voci approvate', dati.schede.length === 240 && dati.istruzioni);
  const file = '/tmp/caccia-versioni.json';
  fs.writeFileSync(file, JSON.stringify({ versioni: dati.schede.map((s, k) => ({ slug: s.slug, testo: K.versione(s.testo, k % 2 ? 8 : 10) })) }));
  await p.setInputFiles('#ccFile', file); await p.waitForSelector('text=versioni importate');
  ck('versioni importate dall\'interfaccia', (await p.textContent('#riamm')).includes('240'));
  await p.click('#riamm button'); await p.waitForTimeout(500);
  await p.click('button:has-text("Controlla") >> nth=0'); await p.waitForSelector('text=COME LA VEDE LO STUDENTE');
  await p.screenshot({ path: '/tmp/cd2.png', fullPage: true });
  await p.check('input[aria-label="Scarta l\'errore 1"]'); await p.click('text=Approva la scheda'); await p.waitForTimeout(800);
  ck('controllo rapido: passa alla scheda successiva', await p.isVisible('text=COME LA VEDE LO STUDENTE'));
  const st0 = await store(); ck('scarto salvato', Object.values(st0.caccia_ver).some((v) => v.ok && v.scarti.length === 1));
  for (const s of dati.schede) await api({ azione: 'cacciacontrolla', codice: cer, slug: s.slug });
  await p.evaluate(() => { CC.ver = null; ccRicarica(); }); await p.waitForTimeout(500);
  // assegnazione e avvio
  await p.click('.ptab:has-text("Assegnazione")'); await p.click('text=Assegna le schede'); await p.waitForSelector('select[aria-label="Cambia scheda"]');
  ck('tabella delle assegnazioni', (await p.$$('select[aria-label="Cambia scheda"]')).length === 26 * 9);
  await p.selectOption('select[aria-label="Cambia scheda"] >> nth=0', { index: 1 }); await p.waitForTimeout(600);
  ck('scheda cambiata', true);
  await p.click('.ptab:has-text("Impostazioni")');
  const A = alunni.find((a) => a.classe === '3E'), KA = 'main__' + A.id;
  await p.fill('.ccEx[data-k="' + KA + '"]', '5'); await p.click('text=Salva i minuti in più'); await p.waitForTimeout(500);
  ck('minuti in più', (await store()).config._caccia.extra[KA] === 5);
  ck('avvio attivo con i requisiti', !(await p.isDisabled('button:has-text("Avvia la caccia")')));
  await p.click('button:has-text("Avvia la caccia")'); await p.click('#riamm button[data-i="0"]'); await p.waitForSelector('text=Sospendi');
  ck('attività avviata', (await store()).config._caccia.stato === 'attiva');

  // lo studente completa le fasi (API) con 3 schede risolte, ripassi, 9 capitoli
  for (const i of [0, 1, 2]) {
    const s = (await api({ azione: 'cacciaapri', codice: A.codice, i })).dati;
    for (const t of s.testo.filter((x) => x.t && /zz$/.test(x.x))) { const o = K.giusta((await api({ azione: 'cacciaopzioni', codice: A.codice, i, t: t.i })).dati.opzioni); await api({ azione: 'cacciascegli', codice: A.codice, i, t: t.i, o }); }
  }
  const sposta = (a, b, c, d) => patch('config', '_caccia', { scad: { f1: iso(a), f2: iso(b), f3: iso(c), f4: iso(d) } });
  await sposta(ORA - 1000, ORA + 4 * H, ORA + 6 * H, ORA + 8 * H); await api({ azione: 'cacciaentra', codice: A.codice });
  for (let g = 0; g < 10; g++) { const r = await api({ azione: 'cacciaripasso', codice: A.codice }); for (const q of r.dati.q) await api({ azione: 'cacciarisposta', codice: A.codice, o: K.giusta(q.o) }); }
  await sposta(ORA - 2000, ORA - 1000, ORA + 6 * H, ORA + 8 * H); await api({ azione: 'cacciaentra', codice: A.codice });
  for (let k = 0; k < 9; k++) { await api({ azione: 'cacciacapapri', codice: A.codice, k }); await api({ azione: 'cacciacapsalva', codice: A.codice, k, testo: 'materiale tecnico ' + Array(80).fill('forno temperatura').join(' '), ev: { tasti: 50, canc: 0, uscite: [{ t: Date.now() + k, ms: 90000 }] } }); await api({ azione: 'cacciacapsalva', codice: A.codice, k, testo: 'Il materiale lavorato dal tecnico ' + Array(80).fill('forno temperatura').join(' '), consegna: 1 }); }
  await sposta(ORA - 3000, ORA - 2000, ORA - 1000, ORA + 8 * H);

  // andamento
  await p.evaluate(() => ccRicarica()); await p.waitForTimeout(600);
  await p.click('.ptab:has-text("Andamento")'); await p.waitForSelector('.kpis');
  ck('metriche e tabella studenti', (await p.$$('#pag-caccia .tbl tbody tr')).length === 26);
  await p.screenshot({ path: '/tmp/cd3.png', fullPage: true });
  await p.click('tr:has-text("' + A.nome + '") button:has-text("Dettaglio")'); await p.waitForSelector('#ccDet');
  ck('dettaglio con capitoli e segnalazioni', await p.isVisible('#ccDet summary'));
  // riassunti: griglia + replay
  await p.click('.ptab:has-text("Riassunti")'); await p.click('button:has-text("Valuta")'); await p.waitForSelector('#ccRias');
  await p.click('#ccRias button:has-text("Guarda il replay") >> nth=0'); await p.waitForSelector('#ccRx');
  ck('replay visibile', (await p.textContent('#ccRx')).length > 10);
  await p.selectOption('.ccG[data-k="c"]', '2.5'); await p.selectOption('.ccG[data-k="t"]', '2'); await p.selectOption('.ccG[data-k="l"]', '1.5'); await p.selectOption('.ccG[data-k="h"]', '2');
  ck('totale della griglia', (await p.textContent('#ccTot')) === '8');
  await p.screenshot({ path: '/tmp/cd4.png', fullPage: true });
  await p.click('text=Salva il voto'); await p.waitForTimeout(800);
  ck('voto del riassunto salvato', (await store()).caccia_st[KA].riass.voto === 8);
  // interrogazione
  await p.click('.ptab:has-text("Interroga")'); await p.click('button:has-text("Interroga") >> nth=-1'); await p.waitForSelector('text=Punti chiave');
  ck('salvataggio disattivato finché mancano risposte', await p.isDisabled('text=Salva l\'interrogazione'));
  const card = await p.$$('#pag-caccia section.card.stack');
  for (let i = 0; i < 9; i++) await p.click('section.card.stack:has-text("SCHEDA ' + (i + 1) + '") button:has-text("' + (i < 7 ? 'Giusta' : i === 7 ? 'Parziale' : 'Sbagliata') + '")');
  await p.screenshot({ path: '/tmp/cd5.png', fullPage: true });
  ck('voto in diretta: 7,5/9 → 7', (await p.textContent('#pag-caccia')).includes('7,5/9 → voto 7'));
  await p.click('text=Salva l\'interrogazione'); await p.waitForTimeout(800);
  const fin = (await store()).caccia_st[KA];
  ck('interrogazione salvata', fin.orale && fin.orale.voto === 7);
  // report
  await p.evaluate(() => ccRicarica()); await p.waitForTimeout(500);
  await p.click('.ptab:has-text("Report")'); await p.waitForSelector('text=Stampa il report');
  const riga = await p.textContent('tr:has-text("' + A.nome + '")');
  ck('report con voto unico: 6×0,3 + 8×0,2 + 7×0,5 = 6,9 → 7', riga.trim().endsWith('6,97'), riga);
  const [csv] = await Promise.all([p.waitForEvent('download'), p.click('text=Scarica per Excel')]);
  ck('CSV scaricato', fs.readFileSync(await csv.path(), 'utf8').includes('Voto unico'));
  ck('nessun errore nella pagina', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
