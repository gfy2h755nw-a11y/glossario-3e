/**
 * Registro delle attività degli alunni: accessi, sessioni di lavoro, tempo con l'app aperta.
 * Un documento per alunno in "attivita/<id>":
 *   { sessioni: [{ inizio, fine, n, disp }], accessi, risposte, primo, ultimo }
 * Una sessione continua finché arrivano segnali a meno di PAUSA di distanza
 * (l'app manda un segnale al minuto mentre è aperta e in primo piano).
 */
const PAUSA = 10 * 60 * 1000;
const PAUSA_ALLENA = 150 * 1000; // allenamento: segnali al minuto solo se attivo; oltre 2 minuti e mezzo è una pausa
const MAX_SESSIONI = 400;

const iso = (ms) => new Date(ms).toISOString();

function dispositivo(ua) {
  ua = String(ua || '');
  if (/iPad|Tablet/i.test(ua)) return 'tablet';
  if (/Mobi|Android|iPhone/i.test(ua)) return 'telefono';
  return ua ? 'computer' : '';
}

/* aggiorna il documento con un nuovo segnale; tipo: login | presenza | scegli | pubblica (ripasso sulla pagina pubblica) */
function aggiorna(cur, now, disp, tipo) {
  if (tipo === 'pubblica') return aggiornaPubblica(cur, now, disp);
  if (tipo === 'allena') return aggiornaPubblica(cur, now, disp, 'allena');
  // ingresso nella preparazione (13/12/2026): solo l'orario, senza tempo; serve a distinguere chi entra da chi si esercita
  if (tipo === 'allenaEntra') { const a = Object.assign({ sessioni: [], accessi: 0, risposte: 0 }, cur || {}); a.entrateAllena = (a.entrateAllena || []).concat([iso(now)]).slice(-40); return a; }
  const a = Object.assign({ sessioni: [], accessi: 0, risposte: 0 }, cur || {});
  a.sessioni = (a.sessioni || []).slice();
  const ult = a.sessioni[a.sessioni.length - 1];
  if (ult && now - Date.parse(ult.fine) <= PAUSA && now >= Date.parse(ult.inizio)) {
    a.sessioni[a.sessioni.length - 1] = Object.assign({}, ult, { fine: iso(now), n: (ult.n || 1) + 1, disp: ult.disp || disp });
  } else {
    a.sessioni.push({ inizio: iso(now), fine: iso(now), n: 1, disp: disp || '' });
    a.accessi = (a.accessi || 0) + 1;
  }
  if (tipo === 'scegli') a.risposte = (a.risposte || 0) + 1;
  if (!a.primo) a.primo = iso(now);
  a.ultimo = iso(now);
  if (a.sessioni.length > MAX_SESSIONI) a.sessioni = a.sessioni.slice(-MAX_SESSIONI);
  return a;
}

/* tempo sulla pagina pubblica (ripasso): sessioni a parte, contate anche nel tempo totale */
function aggiornaPubblica(cur, now, disp, campo) {
  campo = campo || 'pubblica'; // anche l'allenamento per l'orale («allena»): sessioni a parte, contate nel tempo totale
  const a = Object.assign({ sessioni: [], accessi: 0, risposte: 0 }, cur || {});
  const s = (a[campo] || []).slice(), ult = s[s.length - 1];
  // allenamento: il segnale arriva solo dopo un minuto in cui lo studente ha davvero giocato (tocchi, tasti, risposte);
  // un minuto senza segnale chiude il tratto, così il tempo fermo non si conta
  const pausa = campo === 'allena' ? PAUSA_ALLENA : PAUSA;
  if (ult && now - Date.parse(ult.fine) <= pausa && now >= Date.parse(ult.inizio)) s[s.length - 1] = Object.assign({}, ult, { fine: iso(now), n: (ult.n || 1) + 1 });
  else s.push({ inizio: iso(campo === 'allena' ? now - 60000 : now), fine: iso(now), n: 1, disp: disp || '' });
  a[campo] = s.length > MAX_SESSIONI ? s.slice(-MAX_SESSIONI) : s;
  if (campo === 'pubblica') a.ultimoPubblica = iso(now); else a.ultimoAllena = iso(now);
  return a;
}
const giornoRoma = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

/* riepilogo per tabellone e report */
/* intervalli [inizio, fine] uniti: i minuti sovrapposti (app e quiz aperti insieme) contano una volta sola */
function unione(iv) {
  const v = iv.filter((x) => x[1] > x[0]).sort((x, y) => x[0] - y[0]);
  let ms = 0, a = null, b = null;
  v.forEach(([i, f]) => { if (a == null || i > b) { if (a != null) ms += b - a; a = i; b = f; } else if (f > b) b = f; });
  if (a != null) ms += b - a;
  return ms;
}
const ist = (x) => (typeof x === 'number' ? x : Date.parse(x) || 0);
/* quiz: le sessioni di quiz (dall'avvio all'ultima risposta) contano nel tempo totale anche se la pagina del quiz,
   prima del 28/11/2026, non mandava il segnale di presenza */
function riepilogo(a, now, quiz) {
  a = a || {};
  const s = a.sessioni || [];
  let ms = 0;
  const giorni = new Set(), disp = {}, ivApp = [], ivPub = [], ivQuiz = [];
  s.forEach((x) => {
    const i = Date.parse(x.inizio), f = Date.parse(x.fine);
    ms += Math.max(0, f - i); ivApp.push([i, f]);
    giorni.add(giornoRoma(i));
    if (x.disp) disp[x.disp] = (disp[x.disp] || 0) + 1;
  });
  let msPub = 0;
  (a.pubblica || []).forEach((x) => { const i = Date.parse(x.inizio), f = Date.parse(x.fine); msPub += Math.max(0, f - i); ivPub.push([i, f]); giorni.add(giornoRoma(i)); });
  let msAll = 0; const ivAll = [], perGiornoAll = {};
  (a.allena || []).forEach((x) => { const i = Date.parse(x.inizio), f = Date.parse(x.fine), g = giornoRoma(i); msAll += Math.max(0, f - i); ivAll.push([i, f]); giorni.add(g); perGiornoAll[g] = (perGiornoAll[g] || 0) + Math.max(0, f - i); });
  ((quiz && quiz.sessioni) || []).forEach((y) => { const i = ist(y.i), f = Math.max(y.f ? ist(y.f) : i, i + (y.ms || 0)); if (i) { ivQuiz.push([i, f]); giorni.add(giornoRoma(i)); } });
  const msTot = unione(ivApp.concat(ivPub, ivQuiz, ivAll)), msQuiz = unione(ivQuiz);
  // primo e ultimo accesso: anche dal quiz (chi ha fatto solo il quiz non risulta «mai entrato»)
  const qFine = ivQuiz.length ? Math.max.apply(null, ivQuiz.map((x) => x[1])) : null, qInizio = ivQuiz.length ? Math.min.apply(null, ivQuiz.map((x) => x[0])) : null;
  const ultimoIso = [a.ultimo ? Date.parse(a.ultimo) : null, qFine].filter((x) => x != null), primoIso = [a.primo ? Date.parse(a.primo) : null, qInizio].filter((x) => x != null);
  const ent = (a.entrateAllena || []).slice(-1)[0];
  return {
    accessi: a.accessi || s.length,
    // tempo totale: tutte le sessioni con il codice (app, quiz, ripasso sulla pagina pubblica), senza contare due volte le sovrapposizioni
    minuti: Math.round(msTot / 60000),
    minutiQuiz: Math.round(msQuiz / 60000),
    minutiApp: Math.round(ms / 60000),
    minutiPubblica: Math.round(msPub / 60000),
    sessioniPubblica: (a.pubblica || []).length,
    // allenamento per l'orale: minuti, sessioni, giorni (con i minuti di ciascun giorno)
    minutiAllena: Math.round(msAll / 60000),
    sessioniAllena: (a.allena || []).length,
    giorniAllena: Object.keys(perGiornoAll).sort().map((g) => ({ g, min: Math.max(1, Math.round(perGiornoAll[g] / 60000)) })),
    ultimoAllena: a.ultimoAllena || null,
    // ultimo ingresso nella preparazione e minuti davvero giocati da quell'ingresso in poi
    entrataAllena: ent || null, entrateAllena: (a.entrateAllena || []).length,
    minutiDaEntrata: ent ? Math.round((a.allena || []).reduce((t, x) => { const i = Date.parse(x.inizio), f = Date.parse(x.fine), e = Date.parse(ent) - 60000; return t + Math.max(0, f - Math.max(i, e)); }, 0) / 60000) : 0,
    ultimoPubblica: a.ultimoPubblica || null,
    giorni: giorni.size,
    primo: primoIso.length ? new Date(Math.min.apply(null, primoIso)).toISOString() : null,
    ultimo: ultimoIso.length ? new Date(Math.max.apply(null, ultimoIso)).toISOString() : null,
    giorniDaUltimo: ultimoIso.length ? Math.floor((now - Math.max.apply(null, ultimoIso)) / 86400000) : null,
    risposte: a.risposte || 0,
    dispositivi: disp,
    sessioni: s.slice(-30).reverse().map((x) => ({ inizio: x.inizio, fine: x.fine, minuti: Math.round(Math.max(0, Date.parse(x.fine) - Date.parse(x.inizio)) / 60000), disp: x.disp || '' }))
  };
}

/* tempo di studio per il report:
   - tempo totale (app + pagina pubblica) diviso per i giorni dell'attività: dal giorno di partenza dello scritto
     al giorno dell'interrogazione (o a oggi, se non è ancora stato interrogato);
   - ripasso sulla pagina pubblica dal giorno in cui l'interrogazione è stata programmata al giorno dell'interrogazione. */
function studio(doc, { partenza, fissata, fine }, now, quiz) {
  doc = doc || {};
  const giorno = (ms) => Date.parse(giornoRoma(ms) + 'T12:00:00Z');
  const giorniTra = (da, a) => Math.max(1, Math.round((giorno(a) - giorno(da)) / 86400000) + 1);
  const fineMs = fine ? Math.min(Date.parse(fine), now) : now;
  const r = riepilogo(doc, now, quiz), out = { giorniAttivita: null, minutiAlGiorno: null, ripassoPrep: null, giorniPrep: null, ripassoPrepAlGiorno: null };
  const p0 = partenza ? Date.parse(partenza) : null;
  if (p0 && p0 <= fineMs) { out.giorniAttivita = giorniTra(p0, fineMs); out.minutiAlGiorno = Math.round(r.minuti / out.giorniAttivita); }
  const f0 = fissata ? Date.parse(fissata) : null;
  if (f0 && f0 <= fineMs) {
    let ms = 0;
    (doc.pubblica || []).forEach((x) => { const i = Math.max(Date.parse(x.inizio), f0), f = Math.min(Date.parse(x.fine), fineMs); if (f > i) ms += f - i; });
    out.ripassoPrep = Math.round(ms / 60000); out.giorniPrep = giorniTra(f0, fineMs); out.ripassoPrepAlGiorno = Math.round(out.ripassoPrep / out.giorniPrep);
  }
  return out;
}
module.exports = { aggiorna, riepilogo, studio, dispositivo, PAUSA };
