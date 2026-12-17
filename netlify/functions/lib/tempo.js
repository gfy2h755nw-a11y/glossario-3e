/**
 * «Tempo in APP» (17/12/2026): tempo di utilizzo dell'app di tutte le classi (tutte le attività: 3E, 3F, 4E…).
 * Per ogni studente, giorno per giorno (ora di Roma): app (scritto e consultazione), quiz, preparazione,
 * pagina pubblica, caccia all'errore; il totale del giorno non conta due volte i minuti sovrapposti.
 * La pagina somma i giorni del periodo scelto (oggi, 7, 30 giorni, da sempre). Solo il prof. Cerrato.
 */
const L = require('./logica');
const TIPI = ['app', 'quiz', 'prep', 'pub', 'caccia'];
const giornoRoma = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const ist = (x) => (typeof x === 'number' ? x : Date.parse(x) || 0);
// intervalli uniti (senza sovrapposizioni), poi minuti per giorno dell'inizio
function unisci(iv) {
  const v = iv.filter((x) => x[1] > x[0]).sort((a, b) => a[0] - b[0]), u = [];
  v.forEach(([i, f]) => { const ult = u[u.length - 1]; if (ult && i <= ult[1]) ult[1] = Math.max(ult[1], f); else u.push([i, f]); });
  return u;
}
function perGiorno(iv, out, k) { unisci(iv).forEach(([i, f]) => { const g = giornoRoma(i), r = out[g] || (out[g] = {}); r[k] = (r[k] || 0) + (f - i); }); }
function intervalli(doc, quiz, cac, now) {
  const p = (x) => [Date.parse(x.inizio), Date.parse(x.fine)];
  const I = { app: (doc.sessioni || []).map(p), pub: (doc.pubblica || []).map(p), prep: (doc.allena || []).map(p), quiz: [], caccia: [] };
  ((quiz && quiz.sessioni) || []).forEach((y) => { const i = ist(y.i); if (i) I.quiz.push([i, Math.max(y.f ? ist(y.f) : i, i + (y.ms || 0))]); });
  ((cac && cac.f1 && cac.f1.sk) || []).forEach((x) => { if (x.t0) I.caccia.push([x.t0, Math.min(x.fineIl || now, x.t0 + (x.dur || 0) * 1000, now)]); });
  ((cac && cac.f3 && cac.f3.cap) || []).forEach((c) => { if (c.t0) I.caccia.push([c.t0, Math.min(c.il || now, c.t0 + (c.dur || 0) * 1000 + 20000, now)]); });
  return I;
}
async function quadro(d, p, main, dbf) {
  await L.verificaAdmin(main, p.codice);
  const now = Date.now(), reg = (await main.leggiRegistro()) || [];
  const caccia = {}; try { (await main.leggiStatiCaccia()).forEach((x) => { caccia[x.id] = x; }); } catch (e) { /* caccia non usata */ }
  const studenti = [];
  for (const sp of ['main'].concat(reg.map((x) => x.id).filter((x) => x && x !== 'main'))) {
    let st, att; try { const dd = dbf(sp); [st, att] = await Promise.all([dd.leggiTutto(), dd.leggiAttivita()]); } catch (e) { continue; }
    att = att || {};
    (st.alunni || []).forEach((a) => {
      const I = intervalli(att[a.id] || {}, a.quiz, caccia[sp + '__' + a.id], now), gg = {};
      TIPI.forEach((k) => perGiorno(I[k], gg, k));
      perGiorno([].concat(...TIPI.map((k) => I[k])), gg, 'tot');
      const G = {}; Object.keys(gg).forEach((g) => { G[g] = {}; Object.keys(gg[g]).forEach((k) => { const m = Math.round(gg[g][k] / 6000) / 10; if (m) G[g][k] = m; }); });
      const ses = [].concat(...TIPI.map((k) => unisci(I[k]).map((x) => [x[0], x[1], k]))).sort((x, y) => y[0] - x[0]).slice(0, 15).map((x) => ({ i: new Date(x[0]).toISOString(), m: Math.round((x[1] - x[0]) / 6000) / 10, t: x[2] }));
      const ult = ses.length ? ses[0].i : null;
      studenti.push({ key: sp + '__' + a.id, nome: a.nome, classe: L.classeDi(a), gg: G, ses, ultimo: ult });
    });
  }
  studenti.sort((a, b) => a.classe.localeCompare(b.classe) || String(a.nome).localeCompare(String(b.nome)));
  return { ora: now, oggi: giornoRoma(now), classi: [...new Set(studenti.map((s) => s.classe))].sort(), studenti };
}
module.exports = { quadro, TIPI, _t: { unisci, intervalli, giornoRoma } };
