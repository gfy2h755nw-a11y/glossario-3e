/* ---------- area docenti (nuovo stile 02/12/2026): quiz e studenti a colpo d'occhio ----------
   Solo visualizzazione: legge i dati già caricati (S.d.panoramica, S.d.quiz, S.d.admin.voti), non scrive nulla. */
var GIORNI_FERMO = 3; // in corso ma senza sessioni da tanti giorni: «fermo»

function iniziali(nome) {
  var p = String(nome || '').trim().split(/\s+/);
  return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase();
}
/* giorni dall'ultima sessione del quiz (null se nessuna) */
function giorniDaUltimaSessione(q) {
  var u = q && q.ultime && q.ultime.length ? Date.parse(q.ultime[q.ultime.length - 1].i) : NaN;
  return isNaN(u) ? null : Math.floor((Date.now() - u) / 86400000);
}
/* stato del quiz in breve: etichetta, classe del chip, colore della barra, gruppo per i filtri */
function statoQuizBreve(q) {
  if (!q) return { t: '—', c: 'qc-chi', col: '#C9D1D8', g: 'chiuso' };
  if (q.stato === 'superato') return { t: 'superato', c: 'qc-sup', col: '#2E7D32', g: 'superato' };
  if (q.stato === 'scaduto') return { t: 'non completato', c: 'qc-sca', col: '#B0304A', g: 'scaduto' };
  if (q.stato === 'chiuso') return { t: 'quiz non aperto', c: 'qc-chi', col: '#C9D1D8', g: 'chiuso' };
  if (q.stato === 'non iniziato' || !q.sessioni) return { t: 'non iniziato', c: 'qc-mai', col: '#C9D1D8', g: 'mai' };
  var gg = giorniDaUltimaSessione(q);
  if (gg != null && gg >= GIORNI_FERMO) return { t: 'fermo da ' + gg + ' g', c: 'qc-fer', col: '#E07B39', g: 'fermo' };
  return { t: 'in corso', c: 'qc-cor', col: '#F2B544', g: 'corso' };
}
function pc(a, b) { return b ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0; }
/* scritto: risposte date sui termini assegnati (tutte le lingue) */
function scrittoDi(r) {
  var tot = (r.termini || 0) * LINGUE().length, manca = (r.mancaIt || 0) + (EN() ? (r.mancaEn || 0) : 0);
  return { date: Math.max(0, tot - manca), tot: tot, app: r.approvate || 0 };
}
/* voto da mostrare accanto al nome: finale se c'è, altrimenti scritto (o 4 se escluso) */
function votoBreve(r) {
  var v = votiDi(r.id);
  if (v.finale != null) return fv(v.finale);
  if (r.escluso) return '4';
  return v.voto != null ? fv(v.voto) : '—';
}
/* una riga dell'elenco: nome, stato del quiz, voto e due barre (scritto e quiz); tocca → scheda dello studente */
function rigaStudente(r, info) {
  var q = quizDi(r.id), sq = statoQuizBreve(q), sc = scrittoDi(r), quizAperto = q.stato !== 'chiuso' || q.sessioni;
  return '<button class="orow" data-orow="' + r.id + '" onclick="schedaStudente(\'' + r.id + '\')" aria-label="' + esc(r.nome) + ': apri la scheda">' +
    '<div class="orow-t"><span class="orow-av" aria-hidden="true">' + esc(iniziali(r.nome)) + '</span><span class="orow-n">' + esc(r.nome) + '</span>' +
      (r.escluso ? '<span class="qchip qc-fer">escluso</span>' : '') + (quizAperto ? '<span class="qchip ' + sq.c + '">' + esc(sq.t) + '</span>' : '') +
      '<span class="orow-v">' + votoBreve(r) + '</span></div>' +
    '<div class="orow-b"><span>Scritto</span><span class="obr"><span style="width:' + pc(sc.date, sc.tot) + '%;background:#2E7D32"></span></span><span class="n">' + sc.date + '/' + sc.tot + '</span>' +
      (quizAperto ? '<span>Quiz</span><span class="obr"><span style="width:' + pc(q.indovinati, q.soglia) + '%;background:' + sq.col + '"></span></span><span class="n">' + q.indovinati + '/' + q.soglia + '</span>' : '') + '</div>' +
    (info ? '<div class="orow-i">' + info + '</div>' : '') + '</button>';
}
function sqRigheClasse() { return (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); }).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); }); }
function conteggiQuiz(righe) {
  var c = { superato: 0, corso: 0, fermo: 0, mai: 0, scaduto: 0, chiuso: 0 };
  righe.forEach(function (r) { c[statoQuizBreve(quizDi(r.id)).g]++; });
  return c;
}
/* scadenza del quiz più vicina tra le classi mostrate */
function scadenzaQuizVista(solo) {
  var q = (S.d.admin && S.d.admin.impostazioni && S.d.admin.impostazioni.quiz) || null; if (!q) return null;
  var cl = solo || (S.filtro.classe && S.filtro.classe !== 'tutte' ? [S.filtro.classe] : CLASSI()), now = Date.now(), best = null;
  cl.forEach(function (c) {
    var d = (q.scadenze || {})[c], p = (q.partenze || {})[c]; if (!d) return;
    var x = { fine: Date.parse(d), inizio: p ? Date.parse(p) : null };
    if (!best || x.fine < best.fine) best = x;
  });
  return best;
}
function traGiorni(ms) { var g = Math.ceil((ms - Date.now()) / 86400000); return g <= 0 ? 'oggi' : g === 1 ? 'domani' : 'tra ' + g + ' giorni'; }

/* «Oggi»: riquadro scuro del quiz, tocca → pagina del quiz */
/* quiz finito per tutta la classe: ognuno l'ha superato o ha la sua scadenza (proroghe comprese) già passata */
function quizFinitoClasse(c) {
  var now = Date.now(), rr = (S.d.panoramica || []).filter(function (r) { return (r.classe || '3E') === c; });
  if (!rr.length) return false;
  return rr.every(function (r) { var q = quizDi(r.id); return q.superata || (q.scadenza && Date.parse(q.scadenza) < now); });
}
/* «Oggi», classi con il quiz finito (12/12/2026): al posto dei progressi del quiz, un gauge con il livello medio
   della preparazione all'interrogazione degli ammessi (termini pronti rispetto all'obiettivo, come i livelli dell'app) */
var LIV_SOGLIE = [0, 0.2, 0.45, 0.7, 1], LIV_TINTE = ['#C0563A', '#E08A3C', '#E3B341', '#7DB24A', '#2FA37E'];
function gaugeLivelloClasse(f) {
  var cx = 110, cy = 100, r = 78, sw = 18, pt = function (a, rr) { return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
  var arc = function (f0, f1) { var p0 = pt(Math.PI * (1 - f0), r), p1 = pt(Math.PI * (1 - f1), r); return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1); };
  // la scala: ogni livello occupa un quinto dell'arco (Pro è la parte finale), l'ago si muove dentro il suo livello
  var pos = function (x) { if (x >= 1) return 1; var k = 0; LIV_SOGLIE.forEach(function (t, i) { if (x >= t && i < 4) k = i; }); var a = LIV_SOGLIE[k], b = LIV_SOGLIE[k + 1]; return (k + (x - a) / (b - a)) / 4.0 * 0.8 + (k >= 4 ? 0.2 : 0); };
  var seg = ''; for (var i = 0; i < 5; i++) seg += '<path d="' + arc(i / 5 + 0.006, (i + 1) / 5 - 0.006) + '" fill="none" stroke="' + LIV_TINTE[i] + '" stroke-width="' + sw + '"/>';
  var lab = ''; ['Base', 'Elem.', 'Interm.', 'Avanz.', 'Pro'].forEach(function (n, i) { var a = Math.PI * (1 - (i + 0.5) / 5), q = pt(a, r + sw / 2 + 12); lab += '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 3).toFixed(1) + '" text-anchor="middle" font-size="10" fill="#9FB0BF">' + n + '</text>'; });
  var fp = Math.min(1, pos(f)), nn = pt(Math.PI * (1 - fp), r - 6);
  return '<svg viewBox="0 -8 220 128" width="230" aria-hidden="true">' + seg + lab +
    '<g class="an-ago" style="transform-origin:' + cx + 'px ' + cy + 'px;--da:' + (-180 * fp).toFixed(1) + 'deg"><line x1="' + cx + '" y1="' + cy + '" x2="' + nn[0].toFixed(1) + '" y2="' + nn[1].toFixed(1) + '" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></g><circle cx="' + cx + '" cy="' + cy + '" r="6" fill="#fff"/></svg>';
}
function riquadroPrepClassi(classi) {
  var A = S.d.admin || {}, aperta = !!(A.allenamento && (A.allenamento.aperto || A.allenamento.dal));
  return classi.map(function (c) {
    var amm = (S.d.panoramica || []).filter(function (r) { return (r.classe || '3E') === c && quizDi(r.id).superata; });
    var cnt = [0, 0, 0, 0, 0], prep = 0, somma = 0;
    amm.forEach(function (r) { var z = (A.allena || {})[r.id], st = z && z.stima; var f = st && st.obiettivo ? Math.min(1, st.pronti / st.obiettivo) : 0; if (((A.attivita || {})[r.id] || {}).minutiAllena) prep++; somma += f; var k = 0; LIV_SOGLIE.forEach(function (t, i) { if (f >= t) k = i; }); cnt[k]++; });
    var f = amm.length ? somma / amm.length : 0, k = 0; LIV_SOGLIE.forEach(function (t, i) { if (f >= t) k = i; });
    return '<button class="oquiz oprep" data-prep-classe="' + esc(c) + '" onclick="vai(\'quiz\')">' +
      '<div class="oq-ey"><span>Preparazione all\'interrogazione · ' + esc(c) + '</span><em>quiz concluso</em></div>' +
      '<div class="opg">' + gaugeLivelloClasse(f) + '<div class="opd"><span>livello medio della classe</span><b style="color:' + LIV_TINTE[k] + '">' + LIV_NOMI[k] + '</b>' +
      '<small>' + (aperta ? prep + ' su ' + amm.length + (amm.length === 1 ? ' ammesso si è preparato' : ' ammessi si sono preparati') : 'preparazione non ancora aperta') + '</small></div></div>' +
      '<div class="oq-leg">' + LIV_NOMI.map(function (n, i) { return '<span><i style="background:' + LIV_TINTE[i] + '"></i>' + n + ' ' + cnt[i] + '</span>'; }).join('') + '</div>' +
      '<div class="oq-vai"><span>Vedi la preparazione di ogni studente</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></div></button>';
  }).join('');
}
function riquadroQuizOggi() {
  if (RO()) return '';
  var cl = S.filtro.classe && S.filtro.classe !== 'tutte' ? [S.filtro.classe] : CLASSI();
  var finite = cl.filter(quizFinitoClasse), aperte = cl.filter(function (c) { return finite.indexOf(c) < 0; });
  var prep = finite.length ? riquadroPrepClassi(finite) : '';
  if (!aperte.length) return prep;
  var sc = scadenzaQuizVista(aperte); if (!sc) return prep;
  var righe = sqRigheClasse().filter(function (r) { return aperte.indexOf(r.classe || '3E') >= 0; }); if (!righe.length) return prep;
  var c = conteggiQuiz(righe), now = Date.now(), tot = righe.length;
  var prima = sc.inizio && now < sc.inizio, finito = now > sc.fine;
  var ey = prima ? 'apre ' + traGiorni(sc.inizio) : finito ? 'chiuso' : 'chiude ' + traGiorni(sc.fine);
  var seg = [[c.superato, '#4CB782', 'superato'], [c.corso, '#F2B544', 'in corso'], [c.fermo, '#E07B39', 'fermi'], [c.mai + c.chiuso, '#5C6E7E', 'non iniziato'], [c.scaduto, '#D9667E', 'non completato']].filter(function (x) { return x[0]; });
  return '<button class="oquiz" id="oggiQuiz" onclick="vai(\'quiz\')">' +
    '<div class="oq-ey"><span>Quiz</span><em>' + esc(ey) + '</em></div>' +
    '<div class="oq-n"><b>' + c.superato + '</b><span>su ' + tot + (c.superato === 1 ? ' ha superato il quiz' : ' hanno superato il quiz') + '</span></div>' +
    '<div class="oq-bar" aria-hidden="true">' + seg.map(function (x) { return '<span style="flex:' + x[0] + ';background:' + x[1] + '"></span>'; }).join('') + '</div>' +
    '<div class="oq-leg">' + seg.map(function (x) { return '<span><i style="background:' + x[1] + '"></i>' + x[2] + ' ' + x[0] + '</span>'; }).join('') + '</div>' +
    '<div class="oq-vai"><span>Vedi il quiz di ogni studente</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></div></button>' + prep;
}
/* «Oggi»: tutti gli studenti con le due barre */
function elencoStudentiOggi() {
  var righe = sqRigheClasse(); if (!righe.length) return '';
  return '<div class="row" style="justify-content:space-between;align-items:baseline;margin-top:18px"><h2 class="dsez" style="margin:0">Studenti</h2>' +
    '<span class="muted" style="font-size:13px">tocca un nome per la scheda</span></div>' +
    '<section class="ost" id="oggiStudenti">' + righe.map(function (r) { return rigaStudente(r); }).join('') + '</section>';
}

/* pagina del quiz: elenco con barre e filtri, sopra la tabella completa */
function elencoQuizStudenti(righe) {
  righe = righe.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); });
  var c = conteggiQuiz(righe), f = S.qzFil || 'tutti';
  var fil = [['tutti', 'Tutti ' + righe.length], ['fermo', 'Fermi ' + c.fermo], ['mai', 'Non iniziato ' + (c.mai + c.chiuso)], ['corso', 'In corso ' + c.corso], ['superato', 'Superato ' + c.superato]];
  if (c.scaduto) fil.push(['scaduto', 'Non completato ' + c.scaduto]);
  var vis = righe.filter(function (r) { var g = statoQuizBreve(quizDi(r.id)).g; return f === 'tutti' || g === f || (f === 'mai' && g === 'chiuso'); });
  var info = function (r) {
    var q = quizDi(r.id), gg = giorniDaUltimaSessione(q), p = [];
    if (q.superata) p.push('superato il ' + dataBreve(q.superata));
    else if (gg != null) p.push('ultima sessione ' + (gg === 0 ? 'oggi' : gg === 1 ? 'ieri' : gg + ' giorni fa'));
    if (q.sessioni) p.push(q.sessioni + (q.sessioni === 1 ? ' sessione' : ' sessioni') + ' · ' + (q.ms < 60000 ? 'meno di 1 min' : tempoMs(q.ms).replace(/ \d+ s$/, '')));
    if (q.errori) p.push(q.errori + (q.errori === 1 ? ' errore' : ' errori'));
    if (q.dimezzate) p.push(q.dimezzate + (q.dimezzate === 1 ? ' dimezzamento' : ' dimezzamenti'));
    if (q.abbandoni) p.push(q.abbandoni + (q.abbandoni === 1 ? ' abbandono' : ' abbandoni'));
    if (r.escluso) p.push('escluso dallo scritto');
    return esc(p.join(' · ') || 'nessuna sessione');
  };
  return '<section class="card stack" id="quizElenco" style="gap:12px"><h2 style="margin:0;font-size:22px">Il quiz di ogni studente</h2>' +
    '<div class="ofil" role="group" aria-label="Filtra">' + fil.map(function (x) { return '<button class="' + (f === x[0] ? 'on' : '') + '" aria-pressed="' + (f === x[0]) + '" data-qfil="' + x[0] + '" onclick="S.qzFil=\'' + x[0] + '\';var y=window.scrollY;vistaDocente();window.scrollTo(0,y)">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<div class="ost">' + (vis.length ? vis.map(function (r) { return rigaStudente(r, info(r)); }).join('') : '<div class="orow" style="cursor:default">Nessuno studente in questo gruppo.</div>') + '</div>' +
    '<p class="muted" style="margin:0;font-size:13px">«Fermo»: quiz iniziato ma nessuna sessione da almeno ' + GIORNI_FERMO + ' giorni. La tabella completa, con sessioni e regole personali, è qui sotto.</p></section>';
}
