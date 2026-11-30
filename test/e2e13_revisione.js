// Revisione cartelloni: conferma («va bene così») o correzione delle definizioni approvate.
// La correzione aggiorna subito elenco dell'attività (cartelloni, quiz), pagina pubblica già online e Banca termini; il ripristino torna indietro ovunque.
const C = require('./_comune'), { api, ck, store } = C;
(async () => {
  const { cer, alunni } = await C.avvio(), A = alunni[0];
  await C.apriScritto(cer);
  const tA = Object.entries((await store()).termini).filter(([, t]) => t.alunno_id === A.id).map(([id]) => id);
  for (const id of tA.slice(0, 3)) await api({ azione: 'scegli', codice: A.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  await api({ azione: 'approvacorrette', codice: cer, lingua: 'it' });
  await api({ azione: 'pubblicaglossario', codice: cer });
  const id = tA[0], st = await store(), nome = st.termini[id].termine_it, area = st.termini[id].area;
  // la banca contiene i termini di 3E e 3F
  let b = await api({ azione: 'banca', codice: cer });
  const inBanca = () => b.dati.fonti.find((f) => f.f === 'banca:' + area).termini.find((x) => x[0] === nome);
  ck('Banca termini: contiene i termini di 3E e 3F', b.ok && !!inBanca(), nome);
  const defBanca0 = inBanca()[1];
  // elenco della revisione
  let r = await api({ azione: 'revisionecartelloni', codice: cer });
  let v = r.dati.aree.flatMap((a) => a.voci).find((x) => x.id === id);
  ck('revisione: il termine approvato, da rivedere', v && v.approvata && !v.conf && !v.rev, v);
  // conferma e annulla
  r = await api({ azione: 'confermarevisione', codice: cer, ids: tA.slice(0, 3) });
  ck('«Conferma» su 3 termini approvati', r.ok && r.dati.confermate === 3, r.errore);
  v = (await api({ azione: 'revisionecartelloni', codice: cer })).dati.aree.flatMap((a) => a.voci).find((x) => x.id === id);
  ck('confermato con data e nome', v.conf && v.conf.at && /Cerrato/.test(v.conf.da), v.conf);
  await api({ azione: 'confermarevisione', codice: cer, ids: [tA[1]], annulla: true });
  v = (await api({ azione: 'revisionecartelloni', codice: cer })).dati.aree.flatMap((a) => a.voci).find((x) => x.id === tA[1]);
  ck('conferma tolta', !v.conf);
  r = await api({ azione: 'confermarevisione', codice: A.codice, ids: [id] });
  ck('uno studente non può confermare', !r.ok);
  // correzione
  const nuova = 'Definizione corretta dal docente per il cartellone, più chiara e completa.';
  r = await api({ azione: 'salvarevisione', codice: cer, voci: [{ id, it: nome, defIt: nuova }] });
  ck('correzione salvata: pagina pubblica e banca aggiornate', r.ok && r.dati.pubblicate === 1 && r.dati.banca.length >= 1, r.dati || r.errore);
  const D = (await api({ azione: 'login', codice: cer })).dati;
  ck('cartelloni (dati dell\'app): definizione nuova', D.termini.find((t) => t.id === id).defIt === nuova);
  const P = (await api({ azione: 'pubblico' })).dati, tp = P.aree.flatMap((a) => a.termini).find((t) => t.termine === nome);
  ck('pagina pubblica già online: definizione nuova', tp && tp.def === nuova, tp);
  b = await api({ azione: 'banca', codice: cer });
  ck('Banca termini: definizione nuova', inBanca()[1] === nuova && inBanca()[2] === 'corretto', inBanca());
  // quiz e glossario riservato leggono lo stesso elenco
  const O = require('../netlify/functions/lib/orale');
  await api({ azione: 'riservatastato', codice: cer }); await api({ azione: 'riservataimposta', codice: cer, attiva: true });
  const k = (await api({ azione: 'riservatastato', codice: cer })).dati.codice;
  const G = (await api({ azione: 'riservataentra', k, nome: 'Maria', cognome: 'Bianchi' })).dati.glossari;
  ck('glossario riservato: definizione nuova', G.flatMap((g) => g.termini).some((x) => x.t === nome && x.d === nuova));
  const cfg = (await store()).config.main, voce = cfg.catalogo && cfg.catalogo[String(area)] && cfg.catalogo[String(area)].find((x) => x[0] === nome);
  ck('quiz e interrogazione (elenco dell\'attività da cui leggono): definizione nuova', voce && voce[1] === nuova, voce);
  // ripristino
  r = await api({ azione: 'salvarevisione', codice: cer, voci: [{ id }], ripristina: true });
  b = await api({ azione: 'banca', codice: cer });
  const P2 = (await api({ azione: 'pubblico' })).dati, tp2 = P2.aree.flatMap((a) => a.termini).find((t) => t.termine === nome);
  ck('ripristino: torna il testo originale ovunque (app, pagina pubblica, banca)', r.ok && (await api({ azione: 'login', codice: cer })).dati.termini.find((t) => t.id === id).defIt === defBanca0 && tp2.def === defBanca0 && inBanca()[1] === defBanca0, [r.errore, tp2 && tp2.def]);
  // pagina nell'app
  const br = await C.browser(); const p = await C.entraApp(br, cer);
  await p.evaluate(() => vai('revcart')); await p.waitForSelector('#rcCorpo .btn.ok', { timeout: 10000 });
  await p.selectOption('#rcFil', 'darivedere'); await p.waitForTimeout(300);
  const n0 = (await p.$$('button:has-text("Conferma: va bene così")')).length;
  await p.click('button:has-text("Conferma: va bene così") >> nth=0'); await p.waitForTimeout(1200);
  const n1 = (await p.$$('button:has-text("Conferma: va bene così")')).length;
  ck('nella pagina: «Conferma: va bene così» toglie il termine da quelli da rivedere', n0 >= 1 && n1 === n0 - 1, [n0, n1]);
  ck('nessun errore JS', !p._err.length, p._err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
