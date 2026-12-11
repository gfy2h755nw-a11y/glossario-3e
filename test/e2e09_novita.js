// Novità e notifiche per il prof. Cerrato: definizione inviata (ogni invio), modulo privacy, quiz superato.
// Un finto servizio di notifiche (HTTPS su 8443) riceve i messaggi cifrati e li decifra con le chiavi del «telefono».
const { chromium } = require('playwright');
const https = require('https'), fs = require('fs'), crypto = require('crypto'), ece = require('http_ece');
const B = 'http://localhost:8899';
const api = (p) => fetch(B + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }).then((r) => r.json());
const store = () => fetch(B + '/__store').then((r) => r.json());
let fails = 0;
const ck = (l, c, x) => { if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + l + (x !== undefined ? ' → ' + x : '')); };
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
(async () => {
  // il «telefono»: chiavi per decifrare e un servizio di notifiche che raccoglie quello che arriva
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const auth = crypto.randomBytes(16);
  const arrivate = []; let rispondi = 201;
  const srv = https.createServer({ key: fs.readFileSync(__dirname + '/push-key.pem'), cert: fs.readFileSync(__dirname + '/push-cert.pem') }, (q, r) => {
    const ch = []; q.on('data', (c) => ch.push(c)); q.on('end', () => {
      try { arrivate.push({ h: q.headers, m: JSON.parse(ece.decrypt(Buffer.concat(ch), { version: 'aes128gcm', privateKey: ecdh, authSecret: auth }).toString()) }); } catch (e) { arrivate.push({ errore: e.message }); }
      r.writeHead(rispondi); r.end();
    });
  }).listen(8443);
  await api({ azione: 'setup', chiave: 'chiave-prova' });
  let st = await store();
  const cer = st.config.main.docenti[0].codice, alunni = Object.entries(st.alunni).map(([id, a]) => Object.assign({ id }, a));
  const A = alunni[0], Bq = alunni[1], C = alunni[2];
  const ora = (ms) => new Date(Date.now() + ms).toISOString();
  await api({ azione: 'impostazioni', codice: cer, partenza: ora(-3600000), scadenzaIt: ora(5 * 86400000) });
  // il prof. Cerrato attiva le notifiche (iscrizione del «telefono»)
  let r = await api({ azione: 'pushiscrivi', codice: cer, sub: { endpoint: 'https://localhost:8443/push/1', keys: { p256dh: b64u(ecdh.getPublicKey()), auth: b64u(auth) } }, disp: 'iPhone' });
  ck('iscrizione del telefono', r.ok && r.dati.telefoni === 1, r.errore);
  await api({ azione: 'onlineimposta', codice: cer, avvisi: false }); // qui si contano solo le novità: gli avvisi di collegamento hanno la loro prova (e2e28)
  r = await api({ azione: 'pushiscrivi', codice: A.codice, sub: { endpoint: 'https://x.y/z', keys: { p256dh: 'a', auth: 'b' } } });
  ck('uno studente non può iscriversi alle notifiche', !r.ok);
  // 1) definizione inviata
  const v = (await api({ azione: 'login', codice: A.codice })).dati, t = v.termini.find((x) => x.alunno === A.id);
  r = await api({ azione: 'scegli', codice: A.codice, id: t.id, lingua: 'it', lettera: 'C' });
  ck('lo studente invia la definizione', r.ok, r.errore);
  let n = arrivate[arrivate.length - 1];
  ck('notifica «Definizione da approvare» con nome, classe e termine', n && n.m && n.m.titolo === 'Definizione da approvare' && n.m.testo.indexOf(A.nome) === 0 && n.m.testo.indexOf('«' + t.it + '»') > 0 && n.m.n === 1, JSON.stringify(n));
  ck('notifica firmata (VAPID) e cifrata', n && /vapid/.test(n.h.authorization || '') && n.h['content-encoding'] === 'aes128gcm');
  await api({ azione: 'scegli', codice: A.codice, id: t.id, lingua: 'it', lettera: 'D' });
  ck('ogni invio una notifica (secondo invio: numero 2 sull\'icona)', arrivate.length === 2 && arrivate[1].m.n === 2, arrivate.length);
  // 2) modulo privacy
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(30000);
  r = await api({ azione: 'consensoinvia', codice: Bq.codice, nascita: '2007-01-10', si: true, n1: 'Studente Prova', luogo: 'Massa', data: new Date().toISOString().slice(0, 10), letto: true, img, ver: 'CP-AB12-CD34', nomeS: 'Studente Prova' });
  ck('modulo privacy inviato', r.ok, r.errore);
  n = arrivate[arrivate.length - 1];
  ck('notifica «Modulo privacy firmato: consenso dato»', n && n.m.titolo === 'Modulo privacy firmato: consenso dato' && n.m.testo.indexOf(Bq.nome) === 0 && n.m.n === 3, JSON.stringify(n && n.m));
  // 3) quiz superato (soglia 10 per la prova)
  const ri = await api({ azione: 'impostazioni', codice: cer, quiz: { soglia: 10, scadenze: { '3E': ora(5 * 86400000), '3F': ora(5 * 86400000) } } }); if (!ri.ok) console.log('imp quiz:', ri.errore);
  const rq = await api({ azione: 'quizinizio', codice: C.codice, disp: 'c' }); if (!rq.ok) console.log('quizinizio:', rq.errore); let q = rq.dati;
  const prima = arrivate.length;
  for (let i = 0; i < 12; i++) { const g = (await store()).alunni[C.id].quiz.corrente.g; await api({ azione: 'quizrisposta', codice: C.codice, scelta: g, tok: q.tok }); }
  const quiz = arrivate.slice(prima);
  ck('quiz: una sola notifica, al superamento', quiz.length === 1 && quiz[0].m.titolo === 'Quiz superato' && quiz[0].m.testo.indexOf(C.nome) === 0 && quiz[0].m.n === 4, JSON.stringify(quiz.map((x) => x.m)));
  // la prova del docente non manda notifiche
  const pr = arrivate.length;
  await api({ azione: 'quizinizio', codice: cer, prova: 1, disp: 'p' });
  ck('la prova del docente non manda notifiche', arrivate.length === pr);
  // telefono che non esiste più (il servizio risponde 410): tolto dall'elenco, e lo studente non se ne accorge
  rispondi = 410;
  r = await api({ azione: 'scegli', codice: A.codice, id: t.id, lingua: 'it', lettera: 'E' });
  ck('servizio notifiche: 410 → telefono tolto, invio dello studente riuscito', r.ok && !((await store()).segreti.push.iscrizioni || []).length, r.errore);
  rispondi = 201;
  // l'app: all'accesso del docente si parte da «Cosa è successo»
  const br = await chromium.launch(); const p = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(B + '/'); await p.fill('#cod', cer); await p.click('#bentra');
  await p.waitForSelector('#novBox .novnum', { timeout: 15000 });
  const tx = await p.textContent('#novBox');
  ck('all\'accesso: schermata «Cosa è successo»', /Cosa è successo/.test(tx) && await p.evaluate(() => S.pag) === 'novita');
  ck('riepilogo: 3 definizioni inviate, 1 modulo privacy, 1 quiz superato', /3\s*definizioni inviate/.test(tx) && /1\s*modulo privacy/.test(tx) && /1\s*quiz superato/.test(tx), tx.replace(/\s+/g, ' ').slice(0, 200));
  ck('elenco con nomi, «Nuovo» e orari', (await p.$$('.novr.nuovo')).length === 5 && tx.indexOf(Bq.nome) >= 0 && /nuovo/.test(tx), (await p.$$('.novr.nuovo')).length);
  await p.waitForFunction(() => S.d.novita && S.d.novita.nonLetti === 0);
  ck('aperte: non più da vedere (numero sull\'icona azzerato)', (await store()).config._novita.nonLetti === 0);
  ck('notifiche: su questo browser di prova il riquadro spiega come attivarle', (await p.textContent('#novPush')).length > 30);
  await p.click('.novnum >> nth=0'); await p.waitForFunction(() => S.pag === 'revisione');
  ck('dal riepilogo alle risposte da rivedere', true);
  // seconda apertura: nessuna novità → si parte dal quadro generale
  await p.evaluate(() => esci()); await p.fill('#cod', cer); await p.click('#bentra'); await p.waitForSelector('.dapp');
  await p.waitForTimeout(500);
  ck('senza novità si parte come sempre', await p.evaluate(() => S.pag) !== 'novita', await p.evaluate(() => S.pag));
  // uno studente non vede le novità
  r = await api({ azione: 'novita', codice: A.codice });
  ck('le novità sono solo del prof. Cerrato', !r.ok);
  ck('nessun errore JS', !err.length, err.join(' | '));
  await br.close(); srv.close();
  console.log(fails ? fails + ' FALLITI' : 'TUTTO OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
