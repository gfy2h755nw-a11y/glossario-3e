// Interrogazione: quando pesca l'app, mai termini già usciti in un'altra interrogazione (fatta o in corso, di qualunque classe).
// Si possono ripetere solo scegliendoli a mano.
const C = require('./_comune'), { api, store, ck, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio(); await C.apriQuiz(cer, {});
  const sup = new Date(Date.now() - 864e5).toISOString();
  const E = alunni.filter((a) => a.classe === '3E'), F = alunni.filter((a) => a.classe === '3F');
  for (const a of [E[0], E[1], F[0], E[2]]) await patch('alunni', a.id, { quiz: { ok: {}, superata: sup, sessioni: [] } });
  const k = (b) => b.termini.map((t) => t.area + '-' + t.k);
  let r = await api({ azione: 'oralepesca', codice: cer, alunno: E[0].id }); ck('pesca 1 (3E)', r.ok, r.errore); const t1 = k(r.dati.bozza);
  r = await api({ azione: 'oralesalva', codice: cer, alunno: E[0].id, esiti: t1.map(() => 1) }); ck('interrogazione 1 salvata', r.ok, r.errore);
  r = await api({ azione: 'oralepesca', codice: cer, alunno: E[1].id }); const t2 = k(r.dati.bozza);
  ck('pesca 2 (3E, stessa classe): nessun termine della 1', r.ok && !t2.some((x) => t1.includes(x)), t2.filter((x) => t1.includes(x)));
  r = await api({ azione: 'oralepesca', codice: cer, alunno: F[0].id }); const t3 = k(r.dati.bozza);
  ck('pesca 3 (3F, altra classe): nessun termine della 1 né della 2 (in corso)', r.ok && !t3.some((x) => t1.includes(x) || t2.includes(x)));
  // «pesca un altro»: mai un termine già usato
  const pos = 0; r = await api({ azione: 'oralecambia', codice: cer, alunno: F[0].id, pos });
  const nuovo = r.dati.bozza.termini[pos].area + '-' + r.dati.bozza.termini[pos].k;
  ck('«Pesca un altro»: nuovo termine mai uscito', r.ok && !t1.includes(nuovo) && !t2.includes(nuovo) && nuovo !== t3[pos], nuovo);
  // ripescare per lo stesso studente libera i suoi termini non chiesti (la sua bozza non conta)
  r = await api({ azione: 'oralepesca', codice: cer, alunno: E[1].id, nuova: true }); ck('ripescare lo stesso studente funziona', r.ok, r.errore);
  // quasi tutto il glossario già usato: l'app non pesca, chiede di scegliere a mano
  const st = await store(), tutti = []; Object.values(st.termini).forEach((t) => tutti.push({ a: t.area, k: Number(String(t.id || '').slice(2)) - 1 }));
  const cat = (await api({ azione: 'oralecatalogo', codice: cer, alunno: E[2].id })).dati;
  const elenco = []; cat.aree.forEach((ar) => ar.termini.forEach((t) => elenco.push({ a: ar.area, k: t.k })));
  await patch('alunni', E[3].id, { orale: { termini: elenco.slice(0, elenco.length - 5), voto: 6, data: sup } });
  r = await api({ azione: 'oralepesca', codice: cer, alunno: E[2].id, nuova: true });
  ck('termini mai usciti finiti: l\'app non ripete, chiede di sceglierli a mano', !r.ok && /scegli tu i termini/i.test(r.errore || ''), r.errore);
  // a mano si possono ripetere
  const usato = elenco[0]; const miei = new Set(cat.aree.flatMap((ar) => ar.termini.filter((t) => t.suo).map((t) => ar.area + '-' + t.k)));
  const scelta = elenco.filter((t) => !miei.has(t.a + '-' + t.k)).slice(0, 10);
  r = await api({ azione: 'oraleimposta', codice: cer, alunno: E[2].id, termini: scelta.map((t) => ({ a: t.a, k: t.k })) });
  ck('scegliendo a mano si possono ripetere termini già usciti', r.ok && r.dati.bozza.termini.length === 10, r.errore);
  C.fine();
})().catch(C.errore);
