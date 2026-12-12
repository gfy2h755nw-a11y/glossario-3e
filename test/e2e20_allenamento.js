// Allenamento per l'interrogazione (/allena): chiuso finché il docente non lo apre; lo studente entra con il codice,
// le prove arrivano al server; il tempo va nel tempo totale in app e ha una sua voce; report con «Studio di allenamento»
// dopo ogni studente («Non ha usato l'allenamento» per chi non c'è entrato); prova del docente senza salvare nulla.
const C = require('./_comune'), { api, store, patch, ck } = C;
const ATT = require('../netlify/functions/lib/attivita');
(async () => {
  // 0) solo il tempo davvero giocato: dopo più di 2 minuti e mezzo senza segnali il tratto si chiude
  { let b = null; const t = Date.parse('2026-12-05T15:00:00Z');
    for (let i = 0; i < 5; i++) b = ATT.aggiorna(b, t + i * 60000, 'telefono', 'allena');
    for (let i = 12; i < 15; i++) b = ATT.aggiorna(b, t + i * 60000, 'telefono', 'allena');
    ck('allenamento: contano solo i minuti giocati (5 + 3, non i 7 fermi)', ATT.riepilogo(b, t + 86400000).minutiAllena === 8, ATT.riepilogo(b, t + 86400000).minutiAllena); }
  // 1) tempi: le presenze sull'allenamento contano nel totale e nella voce propria
  let a = null; const t0 = Date.parse('2026-12-04T15:00:00Z');
  for (let i = 0; i < 20; i++) a = ATT.aggiorna(a, t0 + i * 60000, 'telefono', 'allena');
  for (let i = 0; i < 10; i++) a = ATT.aggiorna(a, t0 + 86400000 + i * 60000, 'telefono', 'allena');
  const rr = ATT.riepilogo(a, t0 + 2 * 86400000, null);
  ck('tempo di allenamento nel totale e nella sua voce', rr.minuti === rr.minutiAllena && rr.minutiAllena >= 27 && rr.giorniAllena.length === 2, { minuti: rr.minuti, all: rr.minutiAllena, g: rr.giorniAllena });

  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  const A = alunni.find((x) => x.id[0] !== 'F'), B = alunni.filter((x) => x.id[0] !== 'F')[1];
  // 2) chiuso: lo studente non entra; il docente può provarlo
  let r = await api({ azione: 'allenaentra', codice: A.codice });
  ck('chiuso: lo studente non entra', !r.ok && /non è ancora aperto/.test(r.errore), r.errore);
  r = await api({ azione: 'allenaentra', codice: cer });
  ck('prova del docente anche a chiuso, con tutti i termini', r.ok && r.dati.prova && r.dati.termini.length > 200, r.ok ? r.dati.termini.length : r.errore);
  r = await api({ azione: 'allenaesito', codice: cer, eventi: [{ k: '1-0', modo: 'scrivi', liv: 1 }] });
  ck('prova del docente: niente salvato', r.ok && r.dati.prova);
  r = await api({ azione: 'allenaping', codice: A.codice });
  ck('chiuso: anche il segnale di presenza è rifiutato', !r.ok, r.errore);
  r = await api({ azione: 'allenaesito', codice: A.codice, eventi: [{ k: '1-0', modo: 'scrivi', liv: 1 }] });
  ck('chiuso: le prove sono rifiutate', !r.ok);
  r = await api({ azione: 'login', codice: A.codice });
  ck('chiuso: nell\'app nessuna scheda di allenamento', r.ok && !r.dati.allenamento);
  ck('chiuso: niente registrato per lo studente', !(await store()).alunni[A.id].allena && !(((await store()).attivita || {})[A.id] || {}).allena);
  // 3) apre il docente (solo il titolare)
  r = await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  ck('il docente apre l\'allenamento', r.ok, r.errore);
  r = await api({ azione: 'allenamentoimposta', codice: A.codice, aperto: false });
  ck('uno studente non può chiuderlo', !r.ok);
  r = await api({ azione: 'login', codice: A.codice });
  ck('app studente: sa che è aperto', r.ok && r.dati.allenamento && r.dati.allenamento.aperto);
  // 4) studente nel browser: entra, fa una serie «scrivi il termine» (risposte esatte), il server registra
  const br = await C.browser();
  const ps = await (await br.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const err = []; ps.on('pageerror', (e) => err.push(e.message));
  await ps.goto(C.B + '/allena?c=' + encodeURIComponent(A.codice));
  await ps.waitForSelector('.mode', { timeout: 15000 });
  ck('pagina /allena: entra dal link con il codice', (await ps.textContent('body')).includes('La tua preparazione'));
  const pc = await ps.evaluate(() => { const c = document.getElementById('percorso'); return c ? { t: c.innerText, svg: !!c.querySelector('svg'), sc: document.documentElement.scrollWidth } : null; });
  ck('pagina /allena: «Il tuo percorso» con grafico, livelli e giorni', pc && pc.svg && /giorni con preparazione/.test(pc.t) && /Pro/.test(pc.t) && pc.sc <= 390, JSON.stringify(pc));
  if (process.env.FOTO) await (await ps.$('#percorso')).screenshot({ path: '/tmp/percorso_studente.png' });
  await ps.click('.mode[data-m="scrivi"]');
  for (let i = 0; i < 3; i++) {
    await ps.waitForSelector('#r');
    const t = await ps.evaluate(() => { const d = document.querySelector('.def').textContent; return _termini().find((x) => x.d === d).t; });
    await ps.fill('#r', t); await ps.click('#fs .btn'); await ps.waitForSelector('#av'); await ps.click('#av');
  }
  await ps.waitForTimeout(800);
  let st = await store(), al = st.alunni[A.id].allena;
  ck('prove arrivate al server', al && al.modi && al.modi.scrivi && al.modi.scrivi.prove === 3 && al.modi.scrivi.giuste === 3 && al.modi.scrivi.sessioni === 1, al && al.modi);
  ck('i termini del suo scritto sono esclusi dal pool', al.pool > 200 && Object.keys(al.miei || {}).length > 0, { pool: al.pool, miei: Object.keys(al.miei || {}).length });
  // tempo: sessioni di allenamento su due giorni (come se avesse fatto i ping), più un accesso all'app
  const ieri = Date.now() - 86400000;
  await patch('attivita', A.id, { allena: [{ inizio: C.iso(ieri), fine: C.iso(ieri + 25 * 60000), n: 26, disp: 'telefono' }, { inizio: C.iso(Date.now() - 12 * 60000), fine: C.iso(Date.now()), n: 13, disp: 'telefono' }], ultimoAllena: C.iso(Date.now()), primo: C.iso(ieri), ultimo: C.iso(Date.now()), sessioni: [], accessi: 1 });
  // 5) docente: card, riga nella scheda, report
  const ctx = await br.newContext({ viewport: { width: 1300, height: 900 } }), p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/'); await p.fill('#cod', cer); await p.click('#bentra'); await p.waitForSelector('.dapp');
  const ad = await p.evaluate((id) => ({ x: S.d.admin.attivita[id], z: S.d.admin.allena[id] }), A.id);
  ck('docente: minuti di allenamento nel totale', ad.x.minutiAllena === 37 && ad.x.minuti >= 37 && ad.x.giorniAllena.length === 2, ad.x && { m: ad.x.minuti, a: ad.x.minutiAllena });
  ck('docente: riepilogo dell\'allenamento', ad.z && ad.z.prove === 3 && ad.z.stima.prob >= 0 && Object.keys(ad.z.perArea).length > 0);
  ck('menu: voce «Prova»', await p.$('[data-sez="prova"]') !== null);
  await p.click('[data-sez="prova"]'); await p.waitForTimeout(300);
  ck('fasi della prova con «Allenamento»', await p.$('.fstep [data-tab="allena"]') !== null);
  await p.click('.fstep [data-tab="allena"]'); await p.waitForTimeout(400);
  ck('pagina quiz: comando dell\'allenamento con l\'elenco', await p.$('#allenaDoc [data-allena-riga]') !== null && /Apert/.test(await p.textContent('#allenaStato')));
  await p.evaluate((id) => schedaStudente(id), A.id); await p.waitForTimeout(300);
  const sk = await p.$('[data-allena]');
  ck('scheda studente: riga «Allenamento per l\'orale»', sk !== null, sk ? await sk.innerText() : 'manca');
  ck('scheda studente: gauge del tempo di preparazione e 5 gradini del livello', (await p.$('.skprep svg path')) !== null && (await p.$$('.skliv span')).length === 5 && /Livello raggiunto/.test(await sk.innerText()), await sk.innerText());
  if (process.env.FOTO) { await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300); await (await p.$('.skprep')).screenshot({ path: '/tmp/skprep.png' }); await p.setViewportSize({ width: 1280, height: 900 }); }
  let [wf] = await Promise.all([ctx.waitForEvent('page'), p.evaluate(() => stampaAccessiAllena('3E'))]);
  await wf.waitForFunction(() => document.body && document.body.getAttribute('data-pronto') === '1', null, { timeout: 20000 });
  const fo = await wf.evaluate((id) => { const s = document.querySelector('[data-allena-foglio="' + id + '"]'); return { n: document.querySelectorAll('[data-allena-foglio]').length, qr: !!(s && s.querySelector('.qr svg')), t: s ? s.innerText.replace(/\s+/g, ' ') : '' }; }, A.id);
  ck('fogli accessi allenamento: una pagina per studente con QR, link e codice', fo.n === alunni.filter((x) => (x.classe || '3E') === '3E').length && fo.qr && fo.t.includes('/allena') && fo.t.includes(A.codice), { n: fo.n, t: fo.t.slice(0, 120) });
  const senzaScuola = async (w, nome) => { const h = await w.content(); ck(nome + ': nessun riferimento alla scuola (logo, nome)', !/Barsanti|Salvetti|Massa \(MS\)|Logo dell'IIS/.test(h) && !/<img[^>]+data:image\/png/.test(h) && h.includes('Prof. Danilo Cerrato - Laboratorio Odontotecnico') && h.includes('Glossario odontotecnico'), ''); };
  await senzaScuola(wf, 'fogli accessi preparazione');
  const sch = await wf.evaluate((id) => { const s = document.querySelector('[data-allena-foglio="' + id + '"]'); return { ora: (s.querySelector('.ora') || {}).innerText || '', righe: s.querySelectorAll('.sch tbody tr').length, t: (s.querySelector('.sch') || {}).innerText || '', all: (s.querySelector('.come') || {}).innerText || '', h: s.scrollHeight, H: s.clientHeight }; }, A.id);
  ck('foglio preparazione: giorno dell\'interrogazione (o «da fissare»), invito ad allenarsi ogni giorno, schema dei 5 livelli', /La tua interrogazione/i.test(sch.ora) && sch.righe === 5 && /Pro/.test(sch.t) && /%/.test(sch.t) && /tutti i giorni/.test(sch.all), JSON.stringify(sch).slice(0, 300));
  ck('foglio preparazione: tutto in una pagina A4', sch.h <= sch.H + 2, sch.h + ' / ' + sch.H);
  await wf.screenshot({ path: '/tmp/v_foglio.png' }); await wf.close();
  for (const [f, nome] of [["stampaSchede('3E')", 'fogli accessi scritto e quiz'], ['stampaStrisciaConsenso()', 'foglio QR del consenso']]) {
    const fn = await p.evaluate((x) => { try { return typeof eval(x.split('(')[0].split(' &&')[0]) === 'function'; } catch (e) { return false; } }, f); if (!fn) continue;
    const [w2] = await Promise.all([ctx.waitForEvent('page'), p.evaluate((x) => eval(x), f)]);
    await w2.waitForLoadState(); await w2.waitForTimeout(1500); await senzaScuola(w2, nome);
    if (nome.startsWith('fogli accessi scritto')) await w2.screenshot({ path: '/tmp/v_foglio2.png' });
    await w2.close();
  }

  let [w] = await Promise.all([ctx.waitForEvent('page'), p.evaluate(() => reportPdf())]);
  w.on('pageerror', (e) => err.push('report: ' + e.message)); await w.waitForFunction(() => document.body && document.body.getAttribute('data-pronto') === '1', null, { timeout: 20000 });
  const rep = await w.evaluate((ids) => {
    const tutte = [...document.querySelectorAll('section.pg')];
    const sch = (n) => [...document.querySelectorAll('section.pg.al')].find((s) => s.querySelector('h1').textContent === n);
    const a = sch(ids[0]), b = sch(ids[1]);
    return { nStudio: document.querySelectorAll('section.pg[data-studio]').length, a: a ? a.innerText.replace(/\s+/g, ' ') : '', b: b ? b.innerText.replace(/\s+/g, ' ') : '', gauge: a ? a.querySelectorAll('.ga').length : 0, piede: [...document.querySelectorAll('footer')].pop().innerText, nSez: tutte.length,
      cop: /Report per la scuola/.test(document.body.innerText) && /Schede degli studenti/.test(document.querySelector('.ncop').innerText), reg: /Registro della classe/.test(document.body.innerText) };
  }, [A.nome, B.nome]);
  ck('report: la preparazione è nella scheda, non più su una pagina a parte', rep.nStudio === 0 && /Preparazione all'interrogazione/.test(rep.a), rep.nStudio);
  ck('report: minuti e livello della preparazione nella scheda', /37 min/.test(rep.a) && /livello raggiunto/.test(rep.a), rep.a.slice(0, 300));
  ck('report: quattro gauge nella scheda', rep.gauge === 4, rep.gauge);
  ck('report: chi non si è preparato', /Non ha usato la preparazione all'interrogazione/.test(rep.b), rep.b.slice(0, 160));
  ck('report: copertina con indice e registro di classe', rep.cop && rep.reg);
  const tot = rep.piede.match(/(\d+) \/ (\d+)/);
  ck('report: numeri di pagina coerenti', tot && +tot[2] === rep.nSez, rep.piede + ' / ' + rep.nSez);
  await w.close();
  // 6) app studente: scheda «Allenati ora»; chiuso → sparisce e /allena rifiuta
  const pa = await C.entraApp(br, A.codice, { viewport: { width: 390, height: 844 } });
  ck('app studente: scheda «Allenati ora»', await pa.$('#cardAllena a[href*="/allena?c="]') !== null);
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: false });
  r = await api({ azione: 'allenaesito', codice: A.codice, eventi: [{ k: '1-0', modo: 'scrivi', liv: 1 }] });
  ck('chiuso di nuovo: le prove non entrano più', !r.ok);
  ck('nessun errore nelle pagine', err.length === 0, err);
  await br.close();
  C.fine();
})().catch(C.errore);
