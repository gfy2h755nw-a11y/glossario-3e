// Aggiornamento automatico: con una versione nuova pubblicata l'app si ricarica da sola al ritorno in primo piano
// (e si rientra nella stessa pagina); se si sta scrivendo, invece, compare l'avviso «Aggiorna ora».
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const B = 'http://localhost:8899', VJ = path.join(__dirname, '..', 'public', 'versione.json');
const api = (p) => fetch(B + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }).then((r) => r.json());
let fails = 0;
const ck = (l, c, x) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l + (x !== undefined ? ' → ' + x : '')); };
(async () => {
  const orig = fs.readFileSync(VJ, 'utf8');
  try {
    await api({ azione: 'setup', chiave: 'chiave-prova' });
    const st = await fetch(B + '/__store').then((r) => r.json()), cer = st.config.main.docenti[0].codice;
    const br = await chromium.launch(); const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
    const err = []; p.on('pageerror', (e) => err.push(e.message));
    await p.goto(B + '/'); await p.fill('#cod', cer); await p.click('#bentra'); await p.waitForSelector('.dapp');
    await p.evaluate(() => vai('impostazioni')); await p.waitForTimeout(400);
    const torna = () => p.evaluate(() => { window._verCtrl = 0; _verCtrl = 0; document.dispatchEvent(new Event('visibilitychange')); });
    // stessa versione: niente
    await p.evaluate(() => { window.__segno = 1; }); await torna(); await p.waitForTimeout(800);
    ck('stessa versione: nessun ricaricamento', await p.evaluate(() => window.__segno === 1));
    // versione nuova, nessuno scrive: si ricarica e si rientra nella stessa pagina
    fs.writeFileSync(VJ, JSON.stringify({ v: 'prova-nuova' }));
    await torna(); await p.waitForFunction(() => !window.__segno, null, { timeout: 8000 }).catch(() => {});
    await p.waitForSelector('.dapp', { timeout: 10000 });
    ck('versione nuova: ricaricata da sola', await p.evaluate(() => !window.__segno));
    ck('dopo il ricaricamento: dentro, nella stessa pagina', await p.evaluate(() => S.d && S.pag) === 'impostazioni', await p.evaluate(() => S.pag));
    // mentre si scrive: avviso, nessun ricaricamento
    await p.evaluate(() => { window.__segno = 2; }); const campo = await p.$('input[type="text"], input:not([type]), textarea');
    if (campo) { await campo.click(); await campo.type('xyz'); await p.evaluate(() => document.activeElement.blur()); } // scritto e lasciato lì, non salvato
    await torna(); await p.waitForTimeout(800);
    ck('mentre si scrive: niente ricaricamento, avviso «Aggiorna ora»', await p.evaluate(() => window.__segno === 2) && await p.isVisible('#nuovaVer'), campo ? 'campo trovato' : 'nessun campo');
    ck('nessun errore JS', !err.length, err.join(' | '));
    await br.close();
  } finally { fs.writeFileSync(VJ, orig); }
  console.log(fails ? fails + ' FALLITI' : 'TUTTO OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
