// Scritto: scelta sbagliata → «da rivedere» → scelta giusta → approvata; non si cambia una scelta approvata;
// alla scadenza chi non ha risposto è escluso e non può più scegliere; gli altri sì (i termini già iniziati).
const C = require('./_comune'), { api, ck, store } = C;
(async () => {
  const { cer, alunni } = await C.avvio(), A = alunni[0], Bq = alunni[1];
  await C.apriScritto(cer);
  const tA = Object.entries((await store()).termini).filter(([, t]) => t.alunno_id === A.id).map(([id]) => id);
  let r = await api({ azione: 'scegli', codice: A.codice, id: tA[0], lingua: 'it', lettera: await C.lettera(tA[0], false) });
  ck('scelta sbagliata inviata', r.ok && r.dati.statoIt === 'inviata', r.errore);
  r = await api({ azione: 'revisiona', codice: cer, id: tA[0], lingua: 'it', esito: 'correggere', commento: 'Rileggi la definizione' });
  ck('il docente la rimanda «da rivedere»', r.ok, r.errore);
  let st = await store();
  ck('stato «correggere» con il commento, 1 errore', st.termini[tA[0]].stato_it === 'correggere' && st.termini[tA[0]].errori_it === 1 && /Rileggi/.test(st.termini[tA[0]].commento_it), st.termini[tA[0]].stato_it);
  r = await api({ azione: 'scegli', codice: A.codice, id: tA[0], lingua: 'it', lettera: await C.lettera(tA[0], false) });
  ck('la stessa definizione scartata non si può riscegliere', !r.ok, r.errore);
  r = await api({ azione: 'scegli', codice: A.codice, id: tA[0], lingua: 'it', lettera: await C.lettera(tA[0], true) });
  ck('scelta giusta inviata', r.ok, r.errore);
  r = await api({ azione: 'revisiona', codice: cer, id: tA[0], lingua: 'it', esito: 'approvata' });
  st = await store();
  ck('approvata', r.ok && st.termini[tA[0]].stato_it === 'approvata', r.errore);
  r = await api({ azione: 'scegli', codice: A.codice, id: tA[0], lingua: 'it', lettera: 'A' });
  ck('una scelta approvata non si cambia', !r.ok, r.errore);
  // approva tutte le giuste in un colpo
  await api({ azione: 'scegli', codice: A.codice, id: tA[1], lingua: 'it', lettera: await C.lettera(tA[1], true) });
  await api({ azione: 'scegli', codice: A.codice, id: tA[2], lingua: 'it', lettera: await C.lettera(tA[2], false) });
  r = await api({ azione: 'approvacorrette', codice: cer, lingua: 'it' });
  st = await store();
  ck('«approva le giuste»: approva solo quelle giuste', r.ok && st.termini[tA[1]].stato_it === 'approvata' && st.termini[tA[2]].stato_it === 'inviata', r.errore || [st.termini[tA[1]].stato_it, st.termini[tA[2]].stato_it]);
  // nel pannello del docente: errori e approvate
  const D = (await api({ azione: 'login', codice: cer })).dati, pa = D.panoramica.find((x) => x.id === A.id);
  ck('pannello: 2 approvate e 2 errori per lo studente', pa && pa.approvate === 2 && pa.errate === 2, pa && { approvate: pa.approvate, errate: pa.errate });
  // uno studente che consegna tutti i suoi termini prima della scadenza
  const Cq = alunni[2], tC = Object.entries((await store()).termini).filter(([, t]) => t.alunno_id === Cq.id).map(([id]) => id);
  for (const id of tC) await api({ azione: 'scegli', codice: Cq.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  // scadenza passata: chi non ha consegnato è escluso
  await api({ azione: 'impostazioni', codice: cer, partenza: C.ora(-3 * C.GIORNO), scadenzaIt: C.ora(-60000) });
  const tB = Object.entries((await store()).termini).find(([, t]) => t.alunno_id === Bq.id)[0];
  r = await api({ azione: 'scegli', codice: Bq.codice, id: tB, lingua: 'it', lettera: 'A' });
  ck('dopo la scadenza chi non ha risposto non può più scegliere', !r.ok, r.errore);
  const V = (await api({ azione: 'login', codice: cer })).dati.admin.voti;
  ck('escluso chi non ha consegnato, non chi ha consegnato tutto', V.find((v) => v.id === Bq.id).escluso && !V.find((v) => v.id === Cq.id).escluso, { B: V.find((v) => v.id === Bq.id).escluso, C: V.find((v) => v.id === Cq.id).escluso });
  ck('chi ha consegnato tutto giusto: voto massimo dello scritto', V.find((v) => v.id === Cq.id).voto >= 9, V.find((v) => v.id === Cq.id).voto);
  r = await api({ azione: 'login', codice: Bq.codice });
  ck('l\'escluso entra e legge il messaggio (quiz e orale ancora possibili)', r.ok && r.dati.escluso === true && /quiz/i.test(r.dati.messaggio), r.dati && r.dati.messaggio);
  C.fine();
})().catch(C.errore);
