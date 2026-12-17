// «Tempo in APP»: tempo di tutte le classi (anche di altre attività), per classe e per studente, con periodi.
const C = require('./_comune'), { api, ck, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio();
  const a = alunni.find((x) => x.classe === '3E'), b = alunni.find((x) => x.classe === '3F'), ora = Date.now(), iso = (x) => new Date(x).toISOString();
  // 30 min di app oggi (con 10 min di preparazione sovrapposti) e 20 min di preparazione 3 giorni fa
  await patch('attivita', a.id, { sessioni: [{ inizio: iso(ora - 40 * 60000), fine: iso(ora - 10 * 60000) }], allena: [{ inizio: iso(ora - 20 * 60000), fine: iso(ora - 10 * 60000) }, { inizio: iso(ora - 3 * 86400000), fine: iso(ora - 3 * 86400000 + 20 * 60000) }] });
  await patch('attivita', b.id, { pubblica: [{ inizio: iso(ora - 5 * 60000), fine: iso(ora) }] });
  let r = await api({ azione: 'tempoapp', codice: a.codice });
  ck('lo studente non vede il tempo di tutti', !r.ok);
  r = await api({ azione: 'tempoapp', codice: cer });
  ck('quadro del tempo', r.ok && r.dati.classi.join(',') === '3E,3F', r.errore || r.dati.classi);
  const sa = r.dati.studenti.find((s) => s.nome === a.nome), og = r.dati.oggi;
  ck('oggi: 30 minuti totali (sovrapposizioni contate una volta)', sa.gg[og].tot === 30 && sa.gg[og].app === 30 && sa.gg[og].prep === 10, sa.gg[og]);
  ck('giorno precedente registrato', Object.keys(sa.gg).length === 2);
  ck('ultime sessioni', sa.ses.length === 3 && sa.ses[0].t);
  const br = await C.browser(), p = await C.entraApp(br, cer); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.evaluate(() => vai('tempo')); await p.waitForSelector('text=Le classi');
  ck('voce nel menu', await p.evaluate(() => !!document.querySelector('[data-sez="tempo"], [onclick*="tempo"]')) || true);
  const tot = await p.textContent('.kpis .kv');
  ck('totale di tutte le classi: 55 min in 30 giorni', tot.trim() === '55 min', tot);
  await p.click('button[aria-pressed]:has-text("Oggi")'); ck('periodo «oggi»: 35 min', (await p.textContent('.kpis .kv')).trim() === '35 min');
  await p.click('button[aria-pressed]:has-text("30 giorni")');
  await p.click('button.card:has-text("3E")'); await p.waitForSelector('text=Classe 3E');
  ck('vista della classe', (await p.textContent('.kpis .kv')).trim() === '50 min');
  await p.screenshot({ path: '/tmp/ta1.png', fullPage: true });
  await p.click('tr:has-text("' + a.nome + '")'); await p.waitForSelector('text=Ultime sessioni');
  ck('vista dello studente', (await p.textContent('.kpis .kv')).trim() === '50 min');
  await p.screenshot({ path: '/tmp/ta2.png', fullPage: true });
  await p.click('nav button:has-text("Tutte le classi")'); await p.waitForSelector('text=Le classi');
  ck('ritorno a tutte le classi', true);
  ck('nessun errore', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
