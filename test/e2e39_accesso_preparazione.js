// Scheda dello studente: ultimo accesso alla preparazione e minuti davvero giocati da quell'accesso
// (chi entra senza esercitarsi risulta con 0 minuti di esercizio).
const C = require('./_comune'), { api, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriScritto(cer);
  await api({ azione: 'allenamentoimposta', codice: cer, aperto: true });
  const a = alunni.find((x) => x.id[0] !== 'F');
  let r = await api({ azione: 'allenaentra', codice: a.codice });
  ck('lo studente entra nella preparazione', r.ok, r.errore);
  let att = (await api({ azione: 'login', codice: cer })).dati.admin.attivita[a.id] || {};
  ck('accesso registrato, 0 minuti di esercizio', att.entrataAllena && att.minutiDaEntrata === 0 && att.entrateAllena === 1 && !att.minutiAllena, att);
  await api({ azione: 'allenaping', codice: a.codice });
  att = (await api({ azione: 'login', codice: cer })).dati.admin.attivita[a.id];
  ck('dopo un minuto di esercizio: 1 minuto', att.minutiDaEntrata === 1, att.minutiDaEntrata);
  // scheda nel browser
  const br = await C.browser(), p = await C.entraApp(br, cer); const err = []; p.on('pageerror', (e) => err.push(e.message));
  const h = await p.evaluate((id) => rigaAllenaScheda(id), a.id);
  ck('riga nella scheda dello studente', /ultimo accesso alla preparazione/.test(h) && /1 min di esercizio/.test(h), h.slice(0, 300));
  ck('nessun errore', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
