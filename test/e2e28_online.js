// «Collegati ora»: studenti collegati in tempo reale (3E, 3F e 4E insieme) e notifica al prof. Cerrato a ogni nuovo collegamento.
const C = require('./_comune'), { api, ck, store, patch } = C;
const https = require('https'), fs = require('fs'), crypto = require('crypto'), ece = require('http_ece');
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
(async () => {
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys(); const auth = crypto.randomBytes(16);
  const arrivate = [];
  const srv = https.createServer({ key: fs.readFileSync(__dirname + '/push-key.pem'), cert: fs.readFileSync(__dirname + '/push-cert.pem') }, (q, r) => {
    const ch = []; q.on('data', (c) => ch.push(c)); q.on('end', () => {
      try { arrivate.push(JSON.parse(ece.decrypt(Buffer.concat(ch), { version: 'aes128gcm', privateKey: ecdh, authSecret: auth }).toString())); } catch (e) { arrivate.push({ errore: e.message }); }
      r.writeHead(201); r.end();
    });
  }).listen(8443);
  const { cer, alunni } = await C.avvio();
  await C.apriScritto(cer);
  let r = await api({ azione: 'pushiscrivi', codice: cer, sub: { endpoint: 'https://localhost:8443/push/1', keys: { p256dh: b64u(ecdh.getPublicKey()), auth: b64u(auth) } }, disp: 'iPhone' });
  ck('telefono iscritto', r.ok, r.errore);
  const A = alunni.find((a) => a.classe === '3E') || alunni[0], F = alunni.find((a) => a.classe === '3F') || alunni[1];
  // attività 4E dal vivo
  const nomi = ['Ossido', 'Fresa', 'Muffola', 'Cera', 'Gesso', 'Lega', 'Perno', 'Ponte', 'Corona', 'Faccetta', 'Impronta', 'Modello', 'Zirconia', 'Ceramica', 'Resina', 'Gancio'];
  const termini = {}; [1, 2].forEach((n) => { termini[n] = Array.from({ length: 8 }, (x, k) => [nomi[(n - 1) * 8 + k], 'Spiegazione ' + (k + 1) + ' dell\'area ' + n + ': testo ' + ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'][k] + '.']); });
  r = await api({ azione: 'nuovaattivita', codice: cer, nome: 'Glossario 4E', as: '2026/27', classi: [{ nome: '4E', tpa: 4, modo: 'misto', alunni: ['Rossi Anna', 'Verdi Bruno', 'Neri Carla', 'Bianchi Dario'].map((n) => ({ nome: n })), partenza: C.ora(-C.GIORNO), scadenza: C.ora(10 * C.GIORNO) }], aree: [{ it: 'Chimica' }, { it: 'Fisica' }], termini });
  ck('attività 4E creata', r.ok, r.errore);
  const att = r.dati.id; await api({ azione: 'mandalive', codice: cer, att });
  const Q = Object.entries((await store())['alunni__' + att] || {}).map(([id, a]) => Object.assign({ id }, a))[0];

  // 1) accesso: notifica con nome, classe e dove
  r = await api({ azione: 'login', codice: A.codice });
  ck('lo studente entra come sempre', r.ok, r.errore);
  let n = arrivate[arrivate.length - 1];
  ck('notifica «Studente collegato» con nome, classe e «App»', arrivate.length === 1 && n.titolo === 'Studente collegato' && n.testo === A.nome + ' (' + A.classe + ') · App' && n.url === '/?online=1', JSON.stringify(n));
  await api({ azione: 'presenza', codice: A.codice });
  await api({ azione: 'login', codice: A.codice });
  ck('segnali successivi dello stesso collegamento: nessuna altra notifica', arrivate.length === 1, arrivate.length);
  // 2) quiz (3F) e 4E
  await api({ azione: 'presenza', codice: F.codice, dove: 'quiz' });
  ck('3F nel quiz: notifica «· Quiz»', arrivate.length === 2 && / · Quiz$/.test(arrivate[1].testo) && arrivate[1].testo.indexOf(F.nome) === 0, JSON.stringify(arrivate[1]));
  r = await api({ azione: 'login', codice: Q.codice });
  ck('4E: notifica con la classe 4E', r.ok && arrivate.length === 3 && /\(4E\) · App$/.test(arrivate[2].testo), JSON.stringify(arrivate[2]));
  // 3) la prova del docente e il docente non contano
  await api({ azione: 'quizinizio', codice: cer, prova: 1, disp: 'p' });
  await api({ azione: 'login', codice: cer });
  ck('docente e prove del docente: nessuna notifica', arrivate.length === 3);
  // 4) elenco: tre collegati, una sola sezione per 3E, 3F e 4E
  r = await api({ azione: 'online', codice: cer });
  const cl = (r.dati.righe || []).map((x) => x.classe).sort().join(',');
  ck('elenco: 3E, 3F e 4E insieme', r.ok && cl === [A.classe, F.classe, '4E'].sort().join(','), cl);
  ck('dove si trova ciascuno', r.dati.righe.find((x) => x.nome === F.nome).dove === 'quiz' && r.dati.righe.find((x) => x.nome === A.nome).dove === 'app');
  r = await api({ azione: 'online', codice: A.codice });
  ck('uno studente non vede l\'elenco', !r.ok);
  // 5) rientro dopo 15 minuti: nuova notifica
  const k = 'main~' + A.id, prima = (await store()).online[k];
  await patch('online', k, { t: prima.t - 15 * 60000, dal: prima.dal - 20 * 60000 });
  await api({ azione: 'presenza', codice: A.codice });
  ck('rientro dopo una pausa: nuova notifica', arrivate.length === 4 && arrivate[3].testo.indexOf(A.nome) === 0, arrivate.length);
  // 6) avvisi spenti
  r = await api({ azione: 'onlineimposta', codice: cer, avvisi: false });
  ck('avvisi spenti', r.ok && r.dati.avvisi === false);
  const kf = att + '~' + Q.id, pq = (await store()).online[kf];
  await patch('online', kf, { t: pq.t - 15 * 60000 });
  await api({ azione: 'presenza', codice: Q.codice });
  ck('avvisi spenti: nessuna notifica, ma lo studente risulta collegato', arrivate.length === 4 && (await api({ azione: 'online', codice: cer })).dati.righe.length === 3);
  await api({ azione: 'onlineimposta', codice: cer, avvisi: true });
  // 7) chi non manda segnali da 5 minuti è tra gli «usciti»
  const pf = (await store()).online['main~' + F.id];
  await patch('online', 'main~' + F.id, { t: pf.t - 5 * 60000 });

  // la sezione nell'app
  const br = await C.browser(); const p = await C.entraApp(br, cer, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await p.evaluate(() => vai('online')); await p.waitForSelector('#onlBox .onlcl', { timeout: 10000 });
  const tx = (await p.textContent('#onlBox')).replace(/\s+/g, ' ');
  ck('sezione: 2 collegati, classi 3E, 3F e 4E', /2 collegati/.test(tx) && (await p.$$eval('.onlclt b', (b) => b.map((x) => x.textContent).join(','))) === [A.classe, F.classe, '4E'].sort().join(','), tx.slice(0, 160));
  ck('nomi e dove: App', tx.indexOf(A.nome) >= 0 && tx.indexOf(Q.nome) >= 0 && /App · da/.test(tx));
  ck('uscito da poco: nella tabella degli usciti', /Usciti nelle ultime 3 ore \(1\)/.test(tx) && (await p.textContent('.onlusc')).indexOf(F.nome) >= 0);
  if (process.env.FOTO) await p.screenshot({ path: '/tmp/online.png', fullPage: true });
  ck('interruttore delle notifiche acceso', await p.isChecked('#onlChk'));
  ck('scheda «Collegati ora» nella sezione Studenti', (await p.$$eval('.ptab', (b) => b.map((x) => x.textContent).join('|'))).indexOf('Collegati ora') >= 0);
  // dal tocco sulla notifica
  await p.goto(C.B + '/?online=1'); await p.waitForFunction(() => window.S && S.pag === 'online', null, { timeout: 15000 });
  ck('il tocco sulla notifica apre «Collegati ora»', true);
  ck('nessun errore JS', !p._err.length, p._err.join(' | '));
  await br.close(); srv.close();
  C.fine();
})().catch(C.errore);
