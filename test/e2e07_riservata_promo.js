// Glossario riservato (link per i docenti di sostegno) e pagina promo: link attivabile, accesso con nome e cognome registrato,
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
  // promo
  r = await api({ azione: 'promoaggiorna', codice: cer });
  const N = r.ok && r.dati.numeri;
  ck('promo: numeri uguali ai dati (studenti, termini, approvate)', N && N.alunni === alunni.length && N.termini === Object.keys(st.termini).length && N.approvate === app, N);
  ck('promo: dettaglio per attività che somma ai totali', N && N.per && N.per.reduce((a, x) => a + x.termini, 0) === N.termini);
  r = await api({ azione: 'promostato', codice: cer });
  const c = r.ok && (r.dati.codice || (r.dati.promo && r.dati.promo.codice));
  if (c) { const pn = await api({ azione: 'promonumeri', c }); ck('pagina promo: solo i totali, senza dettaglio', pn.ok && !('per' in pn.dati.numeri), pn.errore); }
  else ck('promo: codice della pagina', false, r.errore || Object.keys(r.dati || {}));
  C.fine();
})().catch(C.errore);
