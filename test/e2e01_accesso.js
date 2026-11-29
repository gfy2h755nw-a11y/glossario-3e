// Accesso e permessi: docente, studente, codice sbagliato; lo studente non può usare le azioni del docente;
// la pagina pubblica non contiene codici personali.
const C = require('./_comune'), { api, ck } = C;
(async () => {
  const { cer, alunni } = await C.avvio(), A = alunni[0];
  await C.apriScritto(cer);
  let r = await api({ azione: 'login', codice: cer });
  ck('docente: dentro come amministratore', r.ok && r.dati.utente.admin === true && r.dati.utente.ruolo === 'docente', r.errore);
  ck('docente: vede tutti gli studenti', r.ok && r.dati.alunni.length === alunni.length, r.dati && r.dati.alunni.length);
  r = await api({ azione: 'login', codice: A.codice });
  ck('studente: dentro', r.ok && r.dati.utente.ruolo !== 'docente', r.errore);
  const altri = r.dati.termini.filter((t) => t.alunno !== A.id);
  ck('studente: dei compagni vede i termini ma non le scelte non approvate', r.ok && altri.length > 0 && altri.every((t) => t.statoIt === 'approvata' || !t.defIt) && altri.every((t) => t.sceltaIt == null && t.scelta == null), altri.length);
  ck('studente: nessun codice di altri nei dati', r.ok && !alunni.filter((x) => x.id !== A.id).some((x) => JSON.stringify(r.dati).indexOf(x.codice) >= 0));
  r = await api({ azione: 'login', codice: 'ZZZZZZ' });
  ck('codice sbagliato: rifiutato', !r.ok, r.errore);
  for (const az of ['impostazioni', 'novita', 'revisiona', 'promostato', 'riservatastato', 'backup']) {
    const x = await api({ azione: az, codice: A.codice, id: 'T101', lingua: 'it', esito: 'approvata' });
    ck('studente non può: ' + az, !x.ok, x.errore);
  }
  await api({ azione: 'pubblicaglossario', codice: cer });
  const P = await api({ azione: 'pubblico' });
  ck('pagina pubblica: risponde', P.ok, P.errore);
  ck('pagina pubblica: nessun codice personale', !alunni.some((x) => JSON.stringify(P).indexOf(x.codice) >= 0) && JSON.stringify(P).indexOf(cer) < 0);
  C.fine();
})().catch(C.errore);
