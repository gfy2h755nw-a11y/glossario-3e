/* ---------- nuova organizzazione della parte docente (04/12/2026) ----------
   Solo viste: nessun dato nuovo, nessuna scrittura. Elenco studenti con filtri, elenco termini con filtri,
   scheda del termine, barra delle fasi, «da tenere d'occhio», studente prima/dopo nella scheda, ricerca anche delle pagine. */

/* ---------- le fasi della prova, in cima alle pagine della sezione «Prova» ---------- */
var FASI_P = [
  { pag: 'revisione', n: 1, t: 'Scritto', col: '#1F5FA8' },
  { pag: 'quiz', n: 2, t: 'Quiz', col: '#6B4FA0' },
  { pag: 'allena', n: 3, t: 'Preparazione', col: '#0F6E56' },
  { pag: 'orale', n: 4, t: 'Orale', col: '#B4511A' },
  { pag: 'voti', n: 5, t: 'Voti', col: '#15212B' }
];
function statoFase(pag) {
  var now = Date.now(), A = S.d.admin || {}, cl = S.filtro.classe && S.filtro.classe !== 'tutte' ? [S.filtro.classe] : CLASSI();
  var PAN = (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); });
  if (pag === 'revisione') {
    var d = cl.map(datePerClasse), sc = d.map(function (x) { return Date.parse(x.scadenzaIt); }).filter(isFinite), pa = d.map(function (x) { return Date.parse(x.partenza); }).filter(isFinite);
    if (pa.length && now < Math.min.apply(null, pa)) return { t: 'parte ' + oraIt(new Date(Math.min.apply(null, pa)).toISOString()), st: 'prima' };
    if (sc.length && now > Math.max.apply(null, sc)) return { t: 'chiuso ' + dataBreve(new Date(Math.max.apply(null, sc)).toISOString()), st: 'fatto' };
    return { t: sc.length ? 'scade ' + dataBreve(new Date(Math.max.apply(null, sc)).toISOString()) : 'in corso', st: 'on' };
  }
  if (pag === 'quiz') {
    var q = (A.impostazioni && A.impostazioni.quiz) || null; if (!q) return { t: 'non previsto', st: 'prima' };
    var s = cl.map(function (c) { return (q.scadenze || {})[c]; }).filter(Boolean).map(Date.parse);
    var sup = (S.d.quiz || []).filter(function (x) { return inClasse(x.id) && x.stato === 'superato'; }).length;
    if (!s.length) return { t: 'date da fissare', st: 'prima' };
    if (now > Math.max.apply(null, s)) return { t: 'chiuso · ' + sup + ' superati', st: 'fatto' };
    return { t: sup + ' su ' + PAN.length + ' superato', st: 'on' };
  }
  if (pag === 'allena') {
    var al = A.allenamento; if (!al) return { t: '—', st: 'prima' };
    var n = PAN.filter(function (r) { return (A.allena || {})[r.id]; }).length;
    return al.aperto ? { t: 'aperta · ' + n + ' si preparano', st: 'on' } : al.dal ? { t: 'chiusa · ' + n + ' si sono preparati', st: 'fatto' } : { t: 'chiusa', st: 'prima' };
  }
  if (pag === 'orale') {
    var fatti = PAN.filter(function (r) { return votiDi(r.id).orale; }).length, amm = PAN.filter(function (r) { return quizDi(r.id).superata; }).length;
    return fatti ? { t: fatti + ' interrogati su ' + amm, st: fatti >= amm && amm ? 'fatto' : 'on' } : { t: amm ? amm + ' ammessi' : 'dopo il quiz', st: amm ? 'on' : 'prima' };
  }
  var fin = PAN.filter(function (r) { return votiDi(r.id).finale != null; }).length;
  return { t: fin ? fin + ' voti finali su ' + PAN.length : 'dopo l\'orale', st: fin && fin >= PAN.length ? 'fatto' : fin ? 'on' : 'prima' };
}
function barraFasi(pag, pagine) {
  var vis = {}; pagine.forEach(function (p) { vis[p.id] = 1; });
  var ff = FASI_P.filter(function (f) { return vis[f.pag]; });
  if (ff.length < 2) return '';
  return '<nav class="fstep" aria-label="Fasi della prova">' + ff.map(function (f) {
    var s = statoFase(f.pag), on = f.pag === pag;
    return '<button class="fst ' + s.st + (on ? ' on' : '') + '" data-tab="' + f.pag + '" style="--fc:' + f.col + '"' + (on ? ' aria-current="page"' : '') + ' onclick="vai(\'' + f.pag + '\')">' +
      '<span class="fn">' + (s.st === 'fatto' ? '✓' : f.n) + '</span><span class="ft"><b>' + f.t + '</b><small>' + esc(s.t) + '</small></span></button>';
  }).join('') + '</nav>';
}

/* ---------- elenco degli studenti con filtri (i numeri delle altre pagine aprono questo elenco già filtrato) ---------- */
var FILTRI_ST = [
  ['tutti', 'Tutti'],
  ['sollecitare', 'Da sollecitare'],
  ['rivedere', 'Con risposte da rivedere'],
  ['quiz_mai', 'Quiz non iniziato'],
  ['quiz_corso', 'Quiz in corso'],
  ['quiz_sup', 'Quiz superato'],
  ['orale_da', 'Orale da fare'],
  ['mai_allenati', 'Mai entrati'],
  ['prob_bassa', 'Probabilità sotto il 40%'],
  ['consenso', 'Senza consenso'],
  ['esclusi', 'Esclusi']
];
function righeStudenti(f) {
  var A = S.d.admin || {}, AL = A.allena || {}, CNS = A.consensi || null;
  var sol = {}; righeDaSollecitare().forEach(function (r) { sol[r.id] = 1; });
  return (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); }).filter(function (r) {
    var q = quizDi(r.id), g = statoQuizBreve(q).g, z = AL[r.id];
    switch (f) {
      case 'sollecitare': return sol[r.id];
      case 'rivedere': return r.daApprovare > 0;
      case 'quiz_mai': return !r.escluso && (g === 'mai');
      case 'quiz_corso': return g === 'corso' || g === 'fermo';
      case 'quiz_sup': return g === 'superato';
      case 'orale_da': return q.superata && !votiDi(r.id).orale;
      case 'mai_allenati': return !r.escluso && !z && !((A.attivita || {})[r.id] || {}).minutiAllena;
      case 'prob_bassa': return z && z.stima.prob < 40;
      case 'consenso': return CNS && statoConsenso(CNS[r.id]) !== 'si';
      case 'esclusi': return r.escluso;
      default: return true;
    }
  }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); });
}
function vaiStudenti(f) { S.stf = f || 'tutti'; vai('studenti'); }
function paginaStudenti() {
  var f = S.stf || 'tutti', A = S.d.admin || {}, AL = A.allena || {}, att = A.attivita || {}, CNS = A.consensi || null;
  var conta = {}; FILTRI_ST.forEach(function (x) { conta[x[0]] = righeStudenti(x[0]).length; });
  var righe = righeStudenti(f);
  S.ordineSt = righe.map(function (r) { return r.id; });
  var h = '<section class="card stack" style="gap:12px"><div class="ofil" role="group" aria-label="Filtri">' + FILTRI_ST.filter(function (x) { return x[0] === 'tutti' || conta[x[0]] || x[0] === f; }).filter(function (x) {
    return !(x[0] === 'consenso' && !CNS) && !((x[0] === 'mai_allenati' || x[0] === 'prob_bassa') && !A.allenamento);
  }).map(function (x) {
    return '<button class="qchip' + (x[0] === f ? ' on' : '') + '" data-stf="' + x[0] + '" aria-pressed="' + (x[0] === f) + '" onclick="vaiStudenti(\'' + x[0] + '\')">' + x[1] + ' <b>' + conta[x[0]] + '</b></button>';
  }).join('') + '</div>';
  if (!righe.length) return h + '<p class="muted" style="margin:0">Nessuno studente in questo elenco.</p></section>';
  h += '<div style="overflow-x:auto"><table class="tbl stud"><thead><tr><th>Studente</th><th>Scritto</th><th>Quiz</th>' + (A.allenamento ? '<th>Preparazione</th>' : '') + '<th>Orale</th><th style="text-align:right">Voto</th><th style="text-align:right">Tempo in app</th>' + (CNS ? '<th>Consenso</th>' : '') + '</tr></thead><tbody>' +
    righe.map(function (r) {
      var q = quizDi(r.id), sq = statoQuizBreve(q), v = votiDi(r.id), z = AL[r.id], x = att[r.id] || {}, sc = scrittoDi(r);
      return '<tr data-st="' + esc(r.id) + '"><td><button class="lnk" onclick="schedaStudente(\'' + esc(r.id) + '\')"><b>' + esc(r.nome) + '</b></button> <span class="muted" style="font-size:13px">' + esc(etich(r)) + '</span></td>' +
        '<td>' + (r.escluso ? '<span class="muted">escluso</span>' : sc.date + ' / ' + sc.tot + (r.daApprovare ? ' <span class="chip s-inviata">' + r.daApprovare + ' da rivedere</span>' : '')) + '</td>' +
        '<td><span class="qc ' + sq.c + '">' + esc(sq.t) + '</span></td>' +
        (A.allenamento ? '<td>' + (z ? '<b style="color:' + (z.stima.prob >= 60 ? 'var(--ok)' : z.stima.prob >= 40 ? '#9A4A00' : 'var(--err)') + '">' + z.stima.prob + '%</b> <span class="muted" style="font-size:13px">' + durata(x.minutiAllena || 0) + '</span>' : '<span class="muted">—</span>') + '</td>' : '') +
        '<td>' + (v.orale ? fv(v.orale.voto) : q.superata ? (q.piano ? esc(giornoBreve(q.piano.data)) + (q.piano.ora ? ' · ' + q.piano.ora + 'ª' : '') : '<span class="muted">da programmare</span>') : '<span class="muted">—</span>') + '</td>' +
        '<td class="n">' + (v.finale != null ? '<b>' + fv(v.finale) + '</b>' : v.voto != null && !r.escluso ? fv(v.voto) + ' <span class="muted" style="font-size:12px">scritto</span>' : '—') + '</td>' +
        '<td class="n">' + (x.minuti ? durata(x.minuti) : '—') + '</td>' +
        (CNS ? '<td>' + segnoConsenso(CNS[r.id], true) + '</td>' : '') + '</tr>';
    }).join('') + '</tbody></table></div><p class="muted" style="margin:0;font-size:13px">Clicca un nome per la scheda completa; nella scheda le frecce passano allo studente prima e dopo di questo elenco.</p></section>';
  // da sollecitare: qui sotto i messaggi pronti (prima era una pagina a parte)
  if (f === 'sollecitare' && !RO()) h += '<div id="solElenco">' + bloccoSollecito() + '</div>';
  return h;
}

/* ---------- elenco dei termini con filtri e scheda del termine ---------- */
var FILTRI_TE = [['tutti', 'Tutti'], ['inviata', 'Da rivedere'], ['correggere', 'Rimandati'], ['vuota', 'Senza risposta'], ['approvata', 'Approvati'], ['difficili', 'Più sbagliati nella preparazione']];
function erroriAllenamento() {
  var AL = (S.d.admin || {}).allena || {}, n = {};
  Object.keys(AL).forEach(function (id) { if (!inClasse(id)) return; (AL[id].difficili || []).forEach(function (d) { n[d.t] = (n[d.t] || 0) + 1; }); });
  return n;
}
function vaiTermini(f) { S.tef = f || 'tutti'; vai('termini'); }
function paginaTermini() {
  var f = S.tef || 'tutti', ar = S.tea || 'tutte', err = erroriAllenamento();
  var tutti = S.d.termini.filter(function (t) { return inClasse(t.alunno); });
  var passa = function (t, ff) {
    if (ff === 'difficili') return err[t.it] > 0;
    if (ff === 'vuota') return !t.statoIt;
    return ff === 'tutti' || t.statoIt === ff;
  };
  var conta = {}; FILTRI_TE.forEach(function (x) { conta[x[0]] = tutti.filter(function (t) { return passa(t, x[0]); }).length; });
  var righe = tutti.filter(function (t) { return passa(t, f) && (ar === 'tutte' || String(t.area) === ar); });
  righe.sort(f === 'difficili' ? function (a, b) { return (err[b.it] || 0) - (err[a.it] || 0) || a.it.localeCompare(b.it, 'it'); } : function (a, b) { return a.area - b.area || a.it.localeCompare(b.it, 'it'); });
  S.ordineTe = righe.map(function (t) { return t.id; });
  var h = '<section class="card stack" style="gap:12px"><div class="ofil" role="group" aria-label="Filtri">' + FILTRI_TE.filter(function (x) { return x[0] === 'tutti' || conta[x[0]] || x[0] === f; }).map(function (x) {
    return '<button class="qchip' + (x[0] === f ? ' on' : '') + '" data-tef="' + x[0] + '" aria-pressed="' + (x[0] === f) + '" onclick="vaiTermini(\'' + x[0] + '\')">' + x[1] + ' <b>' + conta[x[0]] + '</b></button>';
  }).join('') + '</div><div class="ofil" role="group" aria-label="Aree">' + [{ n: 'tutte', it: 'Tutte le aree' }].concat(S.d.aree).map(function (a) {
    var on = String(a.n) === ar;
    return '<button class="qchip' + (on ? ' on' : '') + '" onclick="S.tea=\'' + a.n + '\';vai(\'termini\')">' + (a.colore ? '<i class="dot" style="background:' + esc(a.colore) + '"></i>' : '') + esc(a.it) + '</button>';
  }).join('') + '</div>';
  if (!righe.length) return h + '<p class="muted" style="margin:0">Nessun termine in questo elenco.</p></section>';
  h += '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Termine</th><th>Area</th><th>Studente</th><th>Stato</th>' + (Object.keys(err).length ? '<th style="text-align:right">Fra i più difficili per</th>' : '') + '</tr></thead><tbody>' +
    righe.slice(0, 400).map(function (t) {
      var a = area(t.area) || {};
      return '<tr data-te="' + esc(t.id) + '"><td><button class="lnk" onclick="schedaTermine(\'' + esc(t.id) + '\')"><b>' + esc(t.it) + '</b></button>' + (EN() && t.en ? ' <span class="muted" style="font-size:13px">' + esc(t.en) + '</span>' : '') + '</td>' +
        '<td><i class="dot" style="background:' + esc(a.colore || '#15212B') + '"></i>' + esc(a.it || ('Area ' + t.area)) + '</td>' +
        '<td><button class="lnk" onclick="schedaStudente(\'' + esc(t.alunno) + '\')">' + esc(nomeAlunno(t.alunno)) + '</button></td>' +
        '<td><span class="chip s-' + (t.statoIt || 'vuota') + '">' + esc(statoBreve(t.statoIt)) + '</span></td>' +
        (Object.keys(err).length ? '<td class="n">' + (err[t.it] ? err[t.it] + (err[t.it] === 1 ? ' studente' : ' studenti') : '—') + '</td>' : '') + '</tr>';
    }).join('') + '</tbody></table></div>' + (righe.length > 400 ? '<p class="muted" style="margin:0">Ne mostro 400 su ' + righe.length + ': scegli un\'area per vederli tutti.</p>' : '') + '</section>';
  return h;
}
function schedaTermine(id) {
  var t = S.d.termini.filter(function (x) { return x.id === id; })[0]; if (!t) return;
  chiudiFinestra();
  var a = area(t.area) || {}, err = erroriAllenamento()[t.it] || 0, ord = S.ordineTe || [], i = ord.indexOf(id);
  var riga = function (k, val, nota) { return '<div class="sk-r"><span>' + k + '</span><b>' + val + '</b>' + (nota ? '<small>' + nota + '</small>' : '') + '</div>'; };
  var h = navPrecSucc(ord, i, 'schedaTermine') +
    '<div class="row" style="gap:6px"><span class="chip" style="background:' + esc(a.colore || '#15212B') + ';color:#fff">' + esc(a.it || ('Area ' + t.area)) + '</span><span class="chip s-' + (t.statoIt || 'vuota') + '">' + esc(statoBreve(t.statoIt)) + '</span>' + (t.ereditato ? '<span class="chip s-bozza">passato da un altro studente</span>' : '') + '</div>' +
    (EN() && t.en ? '<p class="muted" style="margin:0">Inglese: <b>' + esc(t.en) + '</b></p>' : '') +
    '<div class="sk-g"><section><h4 class="sk-h f1">Definizione</h4>' +
      (t.sceltaIt ? riga('Scelta dallo studente', '', esc(t.sceltaIt) + (t.okIt === true ? ' <b style="color:var(--ok)">✓ giusta</b>' : t.okIt === false ? ' <b style="color:var(--err)">✕ sbagliata</b>' : '')) : riga('Scelta dallo studente', 'nessuna risposta', '')) +
      (t.okIt !== true && t.giustaIt ? riga('Definizione giusta', '', esc(t.giustaIt)) : '') +
      (t.commIt ? riga('Tuo commento', '', esc(t.commIt)) : '') + '</section>' +
    '<section><h4 class="sk-h f2">Storia</h4>' + riga('Studente', '<button class="lnk" onclick="schedaStudente(\'' + esc(t.alunno) + '\')">' + esc(nomeAlunno(t.alunno)) + '</button>', t.alunnoOrig ? 'prima era di ' + esc(nomeAlunno(t.alunnoOrig)) : '') +
      riga('Tentativi', String(t.tentIt || 0), t.primoOkIt ? 'giusta al primo colpo' : '') +
      ((t.storiaIt || []).length ? riga('Risposte date', '', (t.storiaIt || []).map(function (x) { return (x.ok ? '✓ ' : '✕ ') + esc(dataBreve(x.at)) + ' · ' + esc(String(x.t).slice(0, 90)) + (String(x.t).length > 90 ? '…' : ''); }).join('<br>')) : '') +
      (err ? riga('Nella preparazione', err + (err === 1 ? ' studente' : ' studenti'), 'lo hanno fra i termini più difficili') : '') + '</section></div>';
  var az = [];
  if (PUO('revisione') && !RO()) az.push({ t: 'Apri nella revisione dello scritto', f: function () { S.filtro.area = String(t.area); S.filtro.stato = 'tutti'; S.filtro.lingua = 'it'; vai('revisione'); setTimeout(function () { var c = document.querySelector('[data-tid="' + id + '"]'); if (c) { c.scrollIntoView({ block: 'center' }); c.classList.add('trovato'); } }, 60); } });
  az.push({ t: 'Vedi il cartellone dell\'area', f: function () { S.poster = t.area; vai('cartelloni'); } });
  finestra(t.it, h, az, 'chiudi');
}
/* scheda aperta sopra la pagina: chiusa prima di aprirne un'altra (studente prima/dopo) */
function chiudiFinestra() { var o = document.getElementById('riamm'); if (o) o.dispatchEvent(new MouseEvent('click', { bubbles: false })); }
function navPrecSucc(ord, i, fn) {
  if (i < 0 || ord.length < 2) return '';
  var p = ord[i - 1], s = ord[i + 1];
  return '<div class="row" style="justify-content:space-between;gap:8px;margin-top:-4px"><button class="btn sec tb" data-prec' + (p ? ' onclick="' + fn + '(\'' + esc(p) + '\')"' : ' disabled') + '>← Precedente</button><span class="muted" style="font-size:13px">' + (i + 1) + ' di ' + ord.length + '</span><button class="btn sec tb" data-succ' + (s ? ' onclick="' + fn + '(\'' + esc(s) + '\')"' : ' disabled') + '>Successivo →</button></div>';
}

/* ---------- scheda studente: frecce prima/dopo, termini cliccabili, tempo in app (aggiunte alla scheda di sempre) ---------- */
function extraSchedaStudente(id) {
  var ord = S.ordineSt && S.ordineSt.indexOf(id) >= 0 ? S.ordineSt : (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); }).map(function (r) { return r.id; });
  var x = ((S.d.admin || {}).attivita || {})[id] || {};
  var miei = S.d.termini.filter(function (t) { return t.alunno === id; }).sort(function (a, b) { return a.area - b.area || a.it.localeCompare(b.it, 'it'); });
  var tempi = x.minuti ? '<section class="sk-tempo"><h4 class="sk-h f5">Tempo in app</h4><div class="sk-r"><span>Totale</span><b>' + durata(x.minuti) + '</b><small>' + (x.giorni || 0) + (x.giorni === 1 ? ' giorno' : ' giorni') +
    [['minutiQuiz', 'quiz'], ['minutiAllena', 'preparazione all\'interrogazione'], ['minutiPubblica', 'pagina pubblica']].filter(function (k) { return x[k[0]]; }).map(function (k) { return ' · ' + k[1] + ' ' + durata(x[k[0]]); }).join('') + '</small></div></section>' : '';
  var term = miei.length ? '<section><h4 class="sk-h f1">I suoi termini</h4><div class="sk-te">' + miei.map(function (t) {
    var a = area(t.area) || {};
    return '<button class="sk-t" onclick="schedaTermine(\'' + esc(t.id) + '\')"><i style="background:' + esc(a.colore || '#15212B') + '"></i>' + esc(t.it) + '<span class="chip s-' + (t.statoIt || 'vuota') + '">' + esc(statoBreve(t.statoIt)) + '</span></button>';
  }).join('') + '</div></section>' : '';
  return { nav: navPrecSucc(ord, ord.indexOf(id), 'schedaStudente'), corpo: term + tempi };
}

/* ---------- «Oggi»: da tenere d'occhio (studenti con un problema, ognuno apre la sua scheda) ---------- */
function bloccoOcchio() {
  if (RO() || !S.d.admin) return '';
  var A = S.d.admin, AL = A.allena || {}, now = Date.now(), out = [];
  (S.d.panoramica || []).filter(function (r) { return inClasse(r.id) && !r.escluso; }).forEach(function (r) {
    var q = quizDi(r.id), g = statoQuizBreve(q).g, z = AL[r.id], v = votiDi(r.id), m = [];
    if (r.mancaIt > 0 && Date.parse(r.scadenza) - now < 2 * 86400000) m.push(['scritto: ' + r.mancaIt + ' senza risposta', 'err']);
    if ((g === 'mai' || g === 'fermo') && q.scadenza && Date.parse(q.scadenza) - now < 7 * 86400000 && Date.parse(q.scadenza) > now) m.push([g === 'mai' ? 'quiz non iniziato' : statoQuizBreve(q).t, 'err']);
    if (z && z.stima.prob < 40 && q.superata && !v.orale) m.push(['probabilità all\'orale ' + z.stima.prob + '%', 'warn']);
    if (v.voto != null && v.voto < 6 && !r.escluso && !v.orale && r.daApprovare === 0 && (r.rimandate || 0) > 0) m.push(['scritto ' + fv(v.voto) + ' · ' + r.rimandate + ' da correggere', 'warn']);
    if (m.length) out.push({ r: r, m: m });
  });
  if (!out.length) return '';
  return '<h2 class="dsez">Da tenere d\'occhio</h2><section class="card occhio" id="occhio">' + out.slice(0, 8).map(function (x) {
    return '<button class="occ" onclick="schedaStudente(\'' + esc(x.r.id) + '\')"><span class="oav">' + esc(iniziali(x.r.nome)) + '</span><span class="otx"><b>' + esc(x.r.nome) + '</b> <span class="muted">' + esc(etich(x.r)) + '</span></span><span class="omsg">' + x.m.map(function (k) { return '<span class="chip ' + (k[1] === 'err' ? 's-correggere' : 's-inviata') + '">' + esc(k[0]) + '</span>'; }).join('') + '</span></button>';
  }).join('') + (out.length > 8 ? '<p class="muted" style="margin:6px 0 0;font-size:13px">E altri ' + (out.length - 8) + '. </p>' : '') + '</section>';
}

/* ---------- «Oggi»: preparazione all'interrogazione in breve, con i numeri che aprono l'elenco filtrato ---------- */
function riquadroAllenaOggi() {
  var A = S.d.admin || {}; if (RO() || !A.allenamento || !(A.allenamento.aperto || A.allenamento.dal)) return '';
  var PAN = (S.d.panoramica || []).filter(function (r) { return inClasse(r.id) && !r.escluso; }), AL = A.allena || {};
  var con = PAN.filter(function (r) { return AL[r.id]; }), media = con.length ? Math.round(con.reduce(function (s, r) { return s + AL[r.id].stima.prob; }, 0) / con.length) : 0;
  var mai = righeStudenti('mai_allenati').length, bassa = righeStudenti('prob_bassa').length;
  var k = function (v, t, f) { return '<button class="card kcard" onclick="' + (f ? 'vaiStudenti(\'' + f + '\')' : 'vai(\'allena\')') + '"><div class="kv">' + v + '</div><div class="muted ks">' + t + '</div></button>'; };
  return '<h2 class="dsez">Preparazione all\'interrogazione' + (A.allenamento.aperto ? '' : ' <span class="muted" style="font-size:14px;font-weight:500">· chiuso</span>') + '</h2><section class="kpis" id="allenaOggi">' +
    k(con.length, 'si sono preparati', '') + k(con.length ? media + '%' : '—', 'probabilità media all\'orale', '') + k(mai, 'mai entrati', 'mai_allenati') + k(bassa, 'sotto il 40%', 'prob_bassa') + '</section>';
}

/* ---------- ricerca: anche le pagine dell'app ---------- */
function pagineCercabili(q) {
  return PAGINE().filter(function (p) { return normR(p.t + ' ' + (SCHEDA[p.id] || '') + ' ' + sezioneDi(p.id).t).indexOf(q) >= 0; }).slice(0, 4).map(function (p) {
    return { t: 'p', id: p.id, nome: SCHEDA[p.id] && SCHEDA[p.id] !== sezioneDi(p.id).t ? sezioneDi(p.id).t + ' › ' + SCHEDA[p.id] : p.t, sub: 'Pagina' };
  });
}
function giornoBreve(g) { var p = String(g).split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.getDate() + ' ' + MESI[d.getMonth()]; }
var LIV_NOMI = ['Base', 'Elementare', 'Intermedio', 'Avanzato', 'Pro']; // livelli della preparazione (lib/allenamento.js)
function nomeLivello(z) { return z && z.stima && z.stima.livello != null ? LIV_NOMI[z.stima.livello] : ''; }

/* «Oggi»: le novità in breve, con il collegamento alla pagina completa */
function riquadroNovitaOggi() {
  if (!ADM() || RO() || !S.d.novita) return '';
  var n = S.d.novita.nonLetti || 0;
  return '<button class="card kcard novoggi" id="novOggi" onclick="vai(\'novita\')" style="display:flex;align-items:center;gap:14px;text-align:left;width:100%"><span class="kv" style="min-width:44px">' + n + '</span><span style="flex:1"><b style="display:block;font-size:16px">' + (n ? (n === 1 ? 'Novità non letta' : 'Novità non lette') : 'Novità') + '</b><span class="muted" style="font-size:13px">risposte inviate, quiz superati, preparazioni, consensi arrivati</span></span><span style="font-weight:600">Apri →</span></button>';
}
/* emblema del glossario (alloro e dente) per la barra laterale */
var EMBLEMA = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#F5EDDC" stroke="#7A2E21" stroke-width="2"/><ellipse cx="66.0" cy="79.7" rx="3" ry="7" transform="rotate(120 66.0 79.7)" fill="#3B6D11"/><ellipse cx="74.5" cy="72.6" rx="3" ry="7" transform="rotate(100 74.5 72.6)" fill="#3B6D11"/><ellipse cx="80.1" cy="62.9" rx="3" ry="7" transform="rotate(80 80.1 62.9)" fill="#3B6D11"/><ellipse cx="82.0" cy="52.0" rx="3" ry="7" transform="rotate(60 82.0 52.0)" fill="#3B6D11"/><ellipse cx="80.1" cy="41.1" rx="3" ry="7" transform="rotate(40 80.1 41.1)" fill="#3B6D11"/><ellipse cx="74.5" cy="31.4" rx="3" ry="7" transform="rotate(20 74.5 31.4)" fill="#3B6D11"/><ellipse cx="34.0" cy="79.7" rx="3" ry="7" transform="rotate(240 34.0 79.7)" fill="#3B6D11"/><ellipse cx="25.5" cy="72.6" rx="3" ry="7" transform="rotate(260 25.5 72.6)" fill="#3B6D11"/><ellipse cx="19.9" cy="62.9" rx="3" ry="7" transform="rotate(280 19.9 62.9)" fill="#3B6D11"/><ellipse cx="18.0" cy="52.0" rx="3" ry="7" transform="rotate(300 18.0 52.0)" fill="#3B6D11"/><ellipse cx="19.9" cy="41.1" rx="3" ry="7" transform="rotate(320 19.9 41.1)" fill="#3B6D11"/><ellipse cx="25.5" cy="31.4" rx="3" ry="7" transform="rotate(340 25.5 31.4)" fill="#3B6D11"/><path d="M41 30C33 30 30 37 31 45C32 53 35 61 37 66C38 69 41 69 42 65L44 57C45 54 49 54 50 57L52 65C53 69 56 69 57 66C59 61 62 53 63 45C64 37 61 30 53 30C50 30 48 33 47 33C46 33 44 30 41 30Z" transform="translate(3,2)" fill="#fff" stroke="#7A2E21" stroke-width="2.6"/></svg>';
