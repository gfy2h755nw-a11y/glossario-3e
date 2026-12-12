// Glossario riservato (link per i docenti di sostegno): link attivabile, accesso con nome e cognome registrato,
// solo termini approvati e nessun nome di studente; numeri della promo uguali a quelli dell'app.
const C = require('./_comune'), { api, ck, store, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio();
  let st = await store();
  const app = Object.entries(st.termini).filter(([, t]) => t.stato_it === 'approvata').length;
  let r = await api({ azione: 'riservatastato', codice: cer });
  const k = r.ok && r.dati.codice;
  ck('glossario riservato: codice del link (10 caratteri)', /^[a-z0-9]{10}$/.test(k || ''), r.errore || k);
  r = await api({ azione: 'riservataentra', k, nome: 'Maria', cognome: 'Bianchi' });
  ck('link non ancora attivo: non si entra', !r.ok);
  await api({ azione: 'riservataimposta', codice: cer, attiva: true });
  r = await api({ azione: 'riservataentra', k: 'sbagliato12', nome: 'Maria', cognome: 'Bianchi' });
  ck('codice sbagliato: non si entra', !r.ok);
  r = await api({ azione: 'riservataentra', k, nome: 'maria', cognome: 'BIANCHI' });
  const G = r.ok && r.dati.glossari, nT = G ? G.reduce((n, g) => n + g.termini.length, 0) : -1;
  ck('si entra con nome e cognome: solo i termini approvati', r.ok && nT === app, [nT, app]);
  ck('nessun nome di studente nel glossario riservato', r.ok && !alunni.some((a) => JSON.stringify(G).indexOf(a.nome) >= 0));
  r = await api({ azione: 'riservatastato', codice: cer });
  ck('il prof. vede chi è entrato e quando', r.ok && r.dati.visite.length === 1 && r.dati.visite[0].nome === 'Maria' && r.dati.visite[0].cognome === 'Bianchi', r.dati.visite);
  await api({ azione: 'riservataimposta', codice: cer, attiva: false });
  r = await api({ azione: 'riservataentra', k, nome: 'Maria', cognome: 'Bianchi' });
  ck('link ritirato: non si entra più', !r.ok);
  // la pagina promo per i colleghi è stata tolta (12/12/2026): azioni sparite, /scopri non esiste più
  for (const az of ['promostato', 'promoaggiorna', 'promonumeri', 'promo']) { const x = await api({ azione: az, codice: cer, c: 'X' }); ck('promo tolta: «' + az + '» non esiste più', !x.ok); }
  C.fine();
})().catch(C.errore);
