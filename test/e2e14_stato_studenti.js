// Stato per studente (.pptx): quadro della classe + una slide per studente, con conteggi coerenti con lo scritto.
// Nomi inventati (per l'anteprima). Il file va in /tmp/stato-studenti.pptx.
const C = require('./_comune'), { api, ck, store } = C;
const INVENTATI = ['Rossi Marco', 'Bianchi Sara', 'Verdi Luca', 'Neri Giulia', 'Gallo Pietro', 'Conti Elena', 'Fontana Andrea', 'Greco Chiara', 'Marino Davide', 'Rizzo Marta', 'Lombardi Paolo', 'Moretti Alice', 'Barbieri Simone', 'Ferri Irene', 'Costa Matteo', 'Testa Noemi', 'Caruso Tommaso', 'Santoro Anna', 'Leone Filippo', 'Longo Sofia', 'Gentile Dario', 'Vitale Ilaria', 'Serra Nicolò', 'Pellegrini Beatrice'];
(async () => {
  const { cer, alunni } = await C.avvio();
  const di3E = alunni.filter((a) => String(a.classe || '3E') === '3E' && a.id[0] !== 'F');
  for (let i = 0; i < di3E.length; i++) await C.patch('alunni', di3E[i].id, { nome: INVENTATI[i % INVENTATI.length] });
  await C.apriScritto(cer);
  const st = await store(), terminiDi = (a) => Object.entries(st.termini).filter(([, t]) => t.alunno_id === a.id).map(([id]) => id);
  const [A, B, Cq] = di3E;
  const tA = terminiDi(A), tB = terminiDi(B);
  // A: 4 risposte giuste (2 approvate), 1 sbagliata da correggere
  for (let i = 0; i < 4; i++) await api({ azione: 'scegli', codice: A.codice, id: tA[i], lingua: 'it', lettera: await C.lettera(tA[i], true) });
  await api({ azione: 'revisiona', codice: cer, id: tA[0], lingua: 'it', esito: 'approvata' });
  await api({ azione: 'revisiona', codice: cer, id: tA[1], lingua: 'it', esito: 'approvata' });
  await api({ azione: 'scegli', codice: A.codice, id: tA[4], lingua: 'it', lettera: await C.lettera(tA[4], false) });
  await api({ azione: 'revisiona', codice: cer, id: tA[4], lingua: 'it', esito: 'correggere', commento: 'Rileggi' });
  // B: tutto risposto e giusto; privacy firmata
  for (const id of tB) await api({ azione: 'scegli', codice: B.codice, id, lingua: 'it', lettera: await C.lettera(id, true) });
  await C.patch('alunni', B.id, { consenso: { si: true, il: new Date().toISOString() } });
  await api({ azione: 'login', codice: A.codice });

  let r = await api({ azione: 'statostudenti', codice: Cq.codice, classe: '3E' });
  ck('uno studente non può scaricare lo stato per studente', !r.ok, r.errore);
  r = await api({ azione: 'statostudenti', codice: cer, classe: '3E' });
  ck('la presentazione si genera', r.ok && r.dati && r.dati.base64 && /stato_studenti/.test(r.dati.nome), r.errore || (r.dati && r.dati.nome));
  const buf = Buffer.from(r.dati.base64, 'base64');
  require('fs').writeFileSync('/tmp/stato-studenti.pptx', buf);
  const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));
  const zip = await JSZip.loadAsync(buf);
  const slide = Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
  const pagine = Math.ceil(di3E.length / 12);
  ck('una slide per studente più copertina e quadro', slide.length === 1 + pagine + di3E.length, slide.length + ' slide, ' + di3E.length + ' studenti');
  const testo = async (n) => (await zip.file('ppt/slides/slide' + n + '.xml').async('string')).replace(/<[^>]+>/g, ' ');
  const nomi = di3E.map((a, i) => INVENTATI[i % INVENTATI.length]);
  const ordine = nomi.map((n, i) => [n, di3E[i]]).sort((x, y) => x[0].localeCompare(y[0], 'it'));
  const posA = ordine.findIndex((x) => x[1].id === A.id), sA = await testo(2 + pagine + posA);
  ck('slide di A: 5 risposte, 1 da correggere, 2 approvate', /5\/\d+/.test(sA) && /da correggere/.test(sA) && sA.indexOf(INVENTATI[0]) >= 0, sA.slice(0, 200));
  const posB = ordine.findIndex((x) => x[1].id === B.id), sB = await testo(2 + pagine + posB);
  ck('slide di B: ha risposto a tutto, privacy firmata', /Ha risposto a tutto/.test(sB) && /Firmata/.test(sB));
  const L = require('../netlify/functions/lib/logica'), stF = await store(), t4 = Object.assign({ id: tA[4] }, stF.termini[tA[4]]);
  const sbagliata = L.testoDef(t4.area, t4.storia_it.find((h) => !h.ok).i, 'it').slice(0, 30);
  ck('slide di A: la risposta sbagliata con la definizione scelta', /Risposte sbagliate/.test(sA) && sA.indexOf(sbagliata.replace(/&/g, '&amp;').slice(0, 20)) >= 0, sbagliata);
  ck('nessuna etichetta BES', !/BES/.test(await testo(2)) && !/BES/.test(sA));
  C.fine();
})().catch(C.errore);
