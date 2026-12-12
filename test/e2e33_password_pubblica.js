// Password della pagina pubblica: glossario e wiki chiusi senza password; il prof. la imposta dall'app ed entra senza scriverla.
const C = require('./_comune'), { api, ck } = C;
const B = 'http://localhost:8899';
const post = (p, cookie) => fetch(B + '/api', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, cookie ? { Cookie: cookie } : {}), body: JSON.stringify(p) });
const biscotto = (r) => (r.headers.get('set-cookie') || '').split(';')[0];
(async () => {
  const { cer, alunni } = await C.avvio();
  // 1) senza password: tutto come prima
  let r = await (await post({ azione: 'pubblico' })).json();
  ck('senza password il glossario si legge', r.ok, r.errore);
  // 2) uno studente non può impostarla
  r = await api({ azione: 'accessopubimposta', codice: alunni[0].codice, password: 'segreta123' });
  ck('lo studente non può impostare la password', !r.ok, r.errore);
  r = await api({ azione: 'accessopubimposta', codice: cer, password: 'abc' });
  ck('password troppo corta rifiutata', !r.ok, r.errore);
  // 3) il prof. la imposta: la risposta gli dà già l'accesso
  let h = await post({ azione: 'accessopubimposta', codice: cer, password: 'segreta123' });
  r = await h.json(); const ckProf = biscotto(h);
  ck('password attivata', r.ok && r.dati.attiva, r.errore);
  ck('il prof. riceve subito l\'accesso', /^gpub=/.test(ckProf));
  // 4) senza cookie: chiuso
  h = await post({ azione: 'pubblico' }); r = await h.json();
  ck('senza password il glossario è chiuso', h.status === 401 && r.password === 1);
  h = await post({ azione: 'glossari' }); ck('anche la home dei glossari è chiusa', h.status === 401);
  h = await fetch(B + '/wiki'); let t = await h.text();
  ck('la wiki chiede la password', h.status === 401 && /Pagina riservata/.test(t));
  ck('nel database niente password in chiaro', !JSON.stringify(await C.store()).includes('segreta123'));
  // 5) password sbagliata / giusta
  r = await (await post({ azione: 'accessopub', password: 'sbagliata' })).json();
  ck('password sbagliata rifiutata', !r.ok && /non corretta/.test(r.errore), r.errore);
  h = await post({ azione: 'accessopub', password: 'segreta123' }); r = await h.json(); const ckOsp = biscotto(h);
  ck('password giusta: accesso', r.ok && /^gpub=/.test(ckOsp));
  r = await (await post({ azione: 'pubblico' }, ckOsp)).json();
  ck('con la password il glossario si legge', r.ok, r.errore);
  h = await fetch(B + '/wiki', { headers: { Cookie: ckOsp } });
  ck('con la password la wiki si apre', h.status === 200);
  ck('cookie falsificato rifiutato', (await post({ azione: 'pubblico' }, ckOsp.slice(0, -3) + 'abc')).status === 401);
  // 6) il prof. dall'app: login → accesso senza password
  h = await post({ azione: 'login', codice: cer }); r = await h.json();
  ck('login del prof.: stato della password', r.ok && r.dati.accessoPub && r.dati.accessoPub.attiva);
  ck('login del prof.: accesso alla pagina', (await post({ azione: 'pubblico' }, biscotto(h))).status === 200);
  h = await post({ azione: 'login', codice: alunni[0].codice });
  ck('lo studente dall\'app non riceve l\'accesso', !biscotto(h));
  // 7) cambio password: il vecchio accesso non vale più
  await api({ azione: 'accessopubimposta', codice: cer, password: 'nuova4567' });
  ck('dopo il cambio, il vecchio accesso non vale', (await post({ azione: 'pubblico' }, ckOsp)).status === 401);
  // 8) pagina vera nel browser: chiede la password, poi mostra il glossario
  const br = await C.browser(); const pg = await (await br.newContext()).newPage(); const err = []; pg.on('pageerror', (e) => err.push(e.message));
  await pg.goto(B + '/glossario'); await pg.waitForSelector('#pwI', { timeout: 8000 });
  await pg.fill('#pwI', 'sbagliata'); await pg.click('#pwF button'); await pg.waitForFunction(() => /non corretta/.test(document.getElementById('pwE').textContent), null, { timeout: 8000 });
  ck('pagina: password sbagliata segnalata', true);
  await pg.fill('#pwI', 'nuova4567'); await pg.click('#pwF button'); await pg.waitForLoadState('load'); await pg.waitForTimeout(800);
  ck('pagina: con la password giusta il glossario si apre', !(await pg.$('#pwBox')) && (await pg.$$('#gls a.gl, #lista article')).length > 0);
  await pg.goto(B + '/wiki'); ck('pagina: la stessa password apre anche la wiki', !/Pagina riservata/.test(await pg.content()));
  ck('pagina: nessun errore', !err.length, err.join(' | '));
  // 9) il prof. dall'app apre la pagina senza password
  const pp = await C.entraApp(br, cer);
  await pp.goto(B + '/glossario'); await pp.waitForTimeout(1200);
  ck('prof. entrato nell\'app: pagina aperta senza password', !(await pp.$('#pwBox')));
  // 10) togliere la password: di nuovo aperto
  r = await api({ azione: 'accessopubimposta', codice: cer, password: '' });
  ck('password tolta', r.ok && !r.dati.attiva);
  ck('senza password di nuovo aperto', (await post({ azione: 'pubblico' })).status === 200);
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
