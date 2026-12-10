// Moduli privacy e nomi: il nome compare (cartelloni e pagina pubblica) solo con modulo firmato E definizione approvata;
// consenso negato = mai; gli esclusi mai. Cartelloni senza metodologia né QR.
const C = require('./_comune'), { api, ck, store, patch } = C;
(async () => {
  const { cer, alunni } = await C.avvio(), [A, Bq, Cq] = alunni;
  await C.apriScritto(cer);
  const img = 'data:image/jpeg;base64,' + 'A'.repeat(30000), oggi = new Date().toISOString().slice(0, 10);
  const modulo = (al, si) => api({ azione: 'consensoinvia', codice: al.codice, nascita: '2007-01-10', si, n1: 'Studente Prova', luogo: 'Massa', data: oggi, letto: true, img, ver: 'CP-AB12-CD34', nomeS: 'Studente Prova' });
  let r = await api({ azione: 'consensocerca', codice: A.codice });
  ck('pagina del modulo: dal codice solo nome abbreviato e classe', r.ok && r.dati.studente && r.dati.studente !== A.nome && /Barsanti/.test(r.dati.scuola), r.dati);
  ck('modulo inviato (consenso sì)', (await modulo(A, true)).ok);
  ck('modulo inviato (consenso no)', (await modulo(Bq, false)).ok);
  r = await modulo(A, 'forse'); ck('modulo senza scelta: rifiutato', !r.ok);
  r = await api({ azione: 'consensoinvia', codice: Cq.codice, nascita: '2007-01-10', si: true, n1: 'X', luogo: 'Massa', data: oggi, letto: true, img, ver: 'CP-AB12-CD34', nomeS: 'Studente Prova' });
  ck('modulo senza nome e cognome di chi firma: rifiutato', !r.ok);
  let st = await store();
  ck('elenco dei nomi ammessi: solo chi ha dato il consenso', (st.config.main.privacy_ok || []).map((x) => x.id).join() === A.id, st.config.main.privacy_ok);
  // definizioni approvate: A (consenso sì) e B (consenso no)
  for (const al of [A, Bq]) { const id = Object.entries(st.termini).find(([, t]) => t.alunno_id === al.id)[0]; await patch('termini', id, { stato_it: 'approvata', scelta_it: 0 }); }
  await api({ azione: 'pubblicaglossario', codice: cer });
  const P = JSON.stringify((await api({ azione: 'pubblico' })).dati);
  const pub = (al) => require('../netlify/functions/lib/logica').nomePubblico(al.nome);
  // dal 10/12/2026 la pagina pubblica non mostra più nessun nome di studente, nemmeno con il consenso, né la scuola
  ck('pagina pubblica: nessun nome, anche di chi ha firmato', P.indexOf(pub(A)) < 0, pub(A));
  ck('pagina pubblica: nessun riferimento alla scuola', P.indexOf('Barsanti') < 0);
  ck('pagina pubblica: non c\'è chi ha negato il consenso', P.indexOf(pub(Bq)) < 0);
  ck('pagina pubblica: non c\'è chi non ha firmato', P.indexOf(pub(Cq)) < 0);
  // cartelloni (funzioni vere, nel browser)
  const br = await C.browser(); const p = await (await br.newContext()).newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(C.B + '/'); await p.waitForFunction(() => window.Poster);
  const R = await p.evaluate(() => {
    const area = { n: 1, it: 'Chimica', colore: '#2E6F9E', numero: '01' };
    const al = [{ id: 'a', nome: 'Rossi Anna', classe: '3E' }, { id: 'b', nome: 'Verdi Bruno', classe: '3E' }, { id: 'c', nome: 'Neri Carla', classe: '3E', nascosto: true }, { id: 'd', nome: 'Bianchi Dario', classe: '3F', fuori: true }];
    const T = (id, a, st) => ({ id, it: 'Termine ' + id, en: 'Term ' + id, defIt: 'Definizione del termine ' + id + '.', defEn: 'Definition.', statoIt: st, statoEn: st, alunno: a });
    const ts = [T('x1', 'a', 'approvata'), T('x2', 'b', 'inviata'), T('x3', 'c', 'approvata'), T('x4', 'd', 'approvata')];
    const out = {};
    [['griglia', Poster.html(area, ts, al, { soloIt: true, qr: 'https://x.y/glossario' })], ['bilingue', Poster.html(area, ts, al, {})], ['alfabetico', Poster.alfa(area, ts, al, { nAree: 4, soloApprovate: false, qr: 'https://x.y/glossario' })]].forEach(([k, h]) => {
      const d = document.createElement('div'); d.innerHTML = h; const tx = d.textContent;
      out[k] = { si: /Anna R\./.test(tx), soloFirmato: /Bruno V\./.test(tx), soloApprovato: /Carla N\./.test(tx), escluso: /Dario B\./.test(tx), metodo: /Metodologia/.test(tx), qr: /Consulta il glossario/.test(tx), acura: /a cura di/.test(tx) };
    });
    return out;
  });
  Object.keys(R).forEach((k) => {
    const x = R[k];
    // dal 09/12/2026 il cartellone alfabetico non riporta più nessun nome di studente
    if (k === 'alfabetico') ck(k + ': nessun nome di studente sul cartellone', !x.si && !x.soloFirmato && !x.soloApprovato && !x.escluso, x);
    else ck(k + ': nomi solo con modulo e definizione approvata, esclusi mai', x.si && !x.soloFirmato && !x.soloApprovato && !x.escluso, x);
    ck(k + ': niente metodologia, QR, «a cura di»', !x.metodo && !x.qr && !x.acura);
  });
  ck('nessun errore JS', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
