/* ---------- «Il punto della situazione» per lo studente (30/11/2026) ----------
   A ogni apertura dell'app, prima di tutto il resto: in che fase è (scritto → quiz → interrogazione → voto finale),
   il voto a cui è arrivato, quanto manca e cosa deve fare adesso. Un tocco su «Continua» e si va all'app di sempre. */
function puntoSituazione() {
  var u = S.d.utente, v = S.d.voto || {}, q = v.quiz || null, EN_ = EN();
  var miei = S.d.termini.filter(function (t) { return t.alunno === u.id; }), n = miei.length;
  var conta = function (l, st) { return miei.filter(function (t) { return (st === '' ? !T(t, l, 'stato') : T(t, l, 'stato') === st); }).length; };
  var appr = conta('it', 'approvata'), rived = conta('it', 'correggere'), attesa = conta('it', 'inviata'), mancano = conta('it', '');
  var apprEn = EN_ ? conta('en', 'approvata') : 0, rivedEn = EN_ ? conta('en', 'correggere') : 0, mancEn = EN_ ? miei.filter(function (t) { return t.statoIt === 'approvata' && !t.statoEn; }).length : 0;
  var c = S.d.config, ora = Date.now(), scadIt = c.scadenzaIt ? Date.parse(c.scadenzaIt) : null;
  var scrittoAperto = !c.chiusa && (!scadIt || scadIt > ora);
  var quizSup = q && q.stato === 'superato';
  // fase attuale: 1 scritto, 2 quiz, 3 interrogazione, 4 concluso
  var fase = v.orale ? 4 : quizSup ? 3 : (q && q.stato !== 'chiuso') ? 2 : 1;
  var nome = esc(nomeProprio(u.nome));
  // il voto da mostrare
  var vt, vtLab, vtNota;
  if (v.finale != null) { vt = v.finale; vtLab = 'Voto finale'; vtNota = 'scritto ' + fv(v.voto) + ' · interrogazione ' + fv(v.orale && v.orale.voto); }
  else if (v.orale) { vt = v.orale.voto; vtLab = 'Interrogazione'; vtNota = 'il voto finale è sul registro'; }
  else { vt = v.voto; vtLab = v.manuale ? 'Voto dello scritto' : 'Voto dello scritto (per ora)'; vtNota = vt == null ? 'compare dalla prima risposta inviata' : 'massimo possibile: ' + fv(v.votoMax || 8) + (v.errIt ? ' · ' + (v.errIt === 1 ? '1 errore' : v.errIt + ' errori') + ' finora' : ' · nessun errore finora'); }
  // cosa fare adesso
  var fare, bott = '';
  if (fase === 4) fare = 'Hai concluso il percorso del glossario. Complimenti!';
  else if (fase === 3) fare = q.piano ? 'Preparati all\'interrogazione di <b>' + esc(giornoOrale(q.piano)) + '</b>: ripassa termini e definizioni sulla pagina del glossario.' : 'Hai superato il quiz. Il prof. fisserà la data dell\'interrogazione: la troverai qui.';
  else if (rived || rivedEn) fare = 'Rivedi <b>' + (rived + rivedEn) + (rived + rivedEn === 1 ? ' definizione rimandata' : ' definizioni rimandate') + '</b> dal prof.: scegline un\'altra.';
  else if (scrittoAperto && mancano) fare = 'Scegli la definizione per <b>' + mancano + (mancano === 1 ? ' termine' : ' termini') + '</b> che ' + (mancano === 1 ? 'manca' : 'mancano') + (scadIt ? ', entro ' + esc(oraIt(c.scadenzaIt)) : '') + '.';
  else if (scrittoAperto && mancEn) fare = 'Ora l\'inglese: scegli la definizione per <b>' + mancEn + (mancEn === 1 ? ' termine' : ' termini') + '</b>.';
  else if (fase === 2 && q.stato !== 'scaduto') { fare = 'Fai il quiz: ti mancano <b>' + Math.max(0, q.soglia - q.indovinati) + ' termini</b> su ' + q.soglia + (q.scadenza ? ', entro ' + esc(oraIt(q.scadenza)) : '') + '.'; bott = '<a class="btn" href="/quiz" target="_blank" rel="noopener" style="justify-content:center">Apri il quiz</a>'; }
  else if (fase === 2) fare = 'Il quiz è scaduto senza raggiungere la soglia: parlane con il prof.';
  else if (attesa) fare = 'Hai risposto a tutto: aspetta che il prof. approvi le <b>' + attesa + '</b> ' + (attesa === 1 ? 'scelta inviata' : 'scelte inviate') + '.';
  else if (q && q.stato === 'chiuso' && q.partenza) fare = 'Scritto fatto. Il quiz si apre <b>' + esc(oraIt(q.partenza)) + '</b>.';
  else fare = 'Scritto completato: il prof. ti dirà quando si apre il quiz.';
  var tappe = [['Scritto', 1], ['Quiz', 2], ['Interrogazione', 3], ['Voto finale', 4]].map(function (x) {
    var st = fase > x[1] ? 'fatta' : fase === x[1] ? 'ora' : '';
    return '<li class="' + st + '"><span>' + (fase > x[1] ? '✓' : x[1]) + '</span>' + x[0] + '</li>';
  }).join('');
  var barra = function (val, tot, col) { var p = tot ? Math.round(val / tot * 100) : 0; return '<div class="pt-barra"><i style="width:' + p + '%;background:' + col + '"></i></div>'; };
  var righe = '';
  righe += '<div class="pt-r"><div class="pt-rt"><b>Scritto</b><span>' + appr + ' su ' + n + ' approvate' + (EN_ ? ' · inglese ' + apprEn + '/' + n : '') + '</span></div>' + barra(appr, n, '#2E7D32') +
    '<div class="pt-rs">' + [rived ? rived + ' da rivedere' : '', attesa ? attesa + ' in attesa del prof.' : '', mancano ? mancano + ' senza risposta' : ''].filter(Boolean).join(' · ') + (scrittoAperto && scadIt ? (rived || attesa || mancano ? ' · ' : '') + 'scade ' + esc(oraIt(c.scadenzaIt)) : '') + '</div></div>';
  if (q && q.stato !== 'chiuso') righe += '<div class="pt-r"><div class="pt-rt"><b>Quiz</b><span>' + (quizSup ? 'superato ✓' : q.indovinati + ' su ' + q.soglia + ' termini') + '</span></div>' + barra(quizSup ? 1 : q.indovinati, quizSup ? 1 : q.soglia, '#1F5F8B') +
    (!quizSup && q.scadenza ? '<div class="pt-rs">scade ' + esc(oraIt(q.scadenza)) + '</div>' : '') + '</div>';
  else if (q && q.partenza) righe += '<div class="pt-r"><div class="pt-rt"><b>Quiz</b><span>si apre ' + esc(oraIt(q.partenza)) + '</span></div></div>';
  if (q && q.piano && !v.orale) righe += '<div class="pt-r"><div class="pt-rt"><b>Interrogazione</b><span>' + esc(giornoOrale(q.piano)) + '</span></div></div>';
  if (v.orale) righe += '<div class="pt-r"><div class="pt-rt"><b>Interrogazione</b><span>voto ' + fv(v.orale.voto) + '</span></div></div>';
  // modulo privacy: se non l'ha ancora firmato, glielo ricorda con il link diretto (il suo codice è già dentro)
  var priv = '';
  if (S.d.privacy == null) priv = '<div class="pt-priv"><div class="pt-su">Modulo privacy da firmare</div><p>Non hai ancora consegnato il <b>modulo privacy</b>. Senza modulo il tuo nome non compare sui cartelloni e sulla pagina del glossario. Se sei minorenne lo firmano i tuoi genitori.</p>' +
    '<a class="btn sec" href="/consenso?c=' + encodeURIComponent(S.codice || '') + '" target="_blank" rel="noopener">Compila e firma il modulo</a></div>';
  var o = document.createElement('div'); o.id = 'puntoSit';
  o.innerHTML = '<div class="pt-card" role="dialog" aria-modal="true" aria-labelledby="ptT">' +
    '<div class="pt-su">Il punto della situazione</div><h2 id="ptT">Ciao ' + nome + '!</h2>' +
    '<ol class="pt-tappe">' + tappe + '</ol>' +
    '<div class="pt-voto"><div><div class="pt-su">' + vtLab + '</div><div class="pt-n">' + fv(vt) + (vt != null && v.finale == null && !v.orale ? '<small>/' + fv(v.votoMax || 8) + '</small>' : '') + '</div></div><div class="pt-vn">' + vtNota + '</div></div>' +
    righe +
    '<div class="pt-fare"><div class="pt-su">Cosa fare adesso</div><p>' + fare + '</p></div>' +
    priv + '<div class="pt-bott">' + bott + '<button class="btn' + (bott ? ' sec' : '') + '" id="ptOk">Continua</button></div></div>';
  document.body.appendChild(o);
  var chiudi = function () { o.remove(); document.removeEventListener('keydown', esc_); };
  var esc_ = function (e) { if (e.key === 'Escape') chiudi(); };
  document.addEventListener('keydown', esc_);
  o.querySelector('#ptOk').onclick = chiudi;
  var a = o.querySelector('a.btn'); if (a) a.addEventListener('click', function () { setTimeout(chiudi, 300); });
  setTimeout(function () { var b = o.querySelector('#ptOk'); if (b) b.focus(); }, 50);
}
