/* ---------- Attestato di partecipazione per lo studente (29/11/2026) ----------
   Una pagina A4 per studente: attività svolta, termini curati, quiz, interrogazione, ore di lavoro, competenze,
   voti (se si sceglie di includerli), luogo e data, e lo spazio per la firma del docente referente.
   Niente etichette BES né misure personalizzate. Gli esclusi dal compito non ricevono l'attestato. */
function finestraAttestati() {
  var PAN = (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); });
  var voti = {}; (S.d.admin.voti || []).forEach(function (v) { voti[v.id] = v; });
  var ok = PAN.filter(function (r) { return !(voti[r.id] && voti[r.id].escluso); }), escl = PAN.length - ok.length;
  var cl = S.filtro.classe && S.filtro.classe !== 'tutte' ? 'classe ' + S.filtro.classe : (CLASSI().length > 1 ? 'classi ' + CLASSI().join(' e ') : 'classe ' + (CLASSI()[0] || ''));
  var o = document.createElement('div'); o.id = 'riamm';
  o.setAttribute('style', 'position:fixed;inset:0;background:rgba(21,33,43,.55);z-index:50;display:flex;align-items:center;justify-content:center;padding:16px');
  o.innerHTML = '<div class="card stack" role="dialog" aria-modal="true" aria-labelledby="attT" style="max-width:560px;width:100%;max-height:90vh;overflow:auto;background:#fff">' +
    '<h2 id="attT" style="margin:0;font-size:21px">Attestati di partecipazione</h2>' +
    '<p style="margin:0">Un attestato A4 per ogni studente della ' + esc(cl) + ': <b>' + ok.length + '</b>' + (escl ? ' (esclusi dal compito: ' + escl + ', senza attestato)' : '') + '. In fondo c\'è lo spazio per la tua firma.</p>' +
    '<label class="row" style="gap:10px"><input type="checkbox" id="attVoti" checked style="width:22px;height:22px"> Includi i voti (scritto, orale, finale)</label>' +
    '<label class="stack" style="gap:4px"><span class="muted" style="font-size:14px">Luogo e data sotto la firma</span><div class="row" style="gap:8px"><input id="attLuogo" value="Massa" style="max-width:160px"><input id="attData" type="date" value="' + oggiIso() + '" style="max-width:190px"></div></label>' +
    '<label class="row" style="gap:10px"><input type="checkbox" id="attDataVuota" style="width:22px;height:22px"> Lascia la data in bianco (la scrivo a mano)</label>' +
    '<div class="row" style="gap:8px;justify-content:flex-end"><button class="btn sec" id="attNo">Annulla</button><button class="btn" id="attSi"' + (ok.length ? '' : ' disabled') + '>Crea gli attestati (PDF)</button></div></div>';
  document.body.appendChild(o);
  var chiudi = function () { o.remove(); };
  o.querySelector('#attNo').onclick = chiudi;
  o.addEventListener('click', function (e) { if (e.target === o) chiudi(); });
  o.querySelector('#attSi').onclick = function () {
    var opz = { voti: $('attVoti').checked, luogo: $('attLuogo').value.trim() || 'Massa', data: $('attDataVuota').checked ? '' : $('attData').value };
    chiudi(); attestatiPdf(ok.map(function (r) { return r.id; }), opz);
  };
}
/* dalla scheda dello studente: il suo attestato */
function attestatoDi(id) {
  var v = (S.d.admin.voti || []).filter(function (x) { return x.id === id; })[0];
  if (v && v.escluso) { toast('Studente escluso dal compito: niente attestato', true); return; }
  attestatiPdf([id], { voti: true, luogo: 'Massa', data: oggiIso() });
}

/* il nome sta tra i due rametti (spazio utile circa 100 mm): i nomi lunghi rimpiccioliscono, e oltre un certo punto vanno a capo */
function misuraNome(n) { var l = String(n || '').length; return Math.max(18, Math.min(27, Math.round(100 / (l * .5 * .3528) * 10) / 10)); }
function attestatiPdf(ids, opz) {
  var w = window.open('', '_blank');
  if (!w) { toast('Consenti le finestre popup per creare il PDF', true); return; }
  var A = S.d.admin, imp = A.impostazioni || {}, att = A.attivita || {}, voti = {};
  (A.voti || []).forEach(function (v) { voti[v.id] = v; });
  var EN_ = EN(), conc = Poster.conc(), docente = conc ? conc.docente : 'Prof. Danilo Cerrato';
  var as = (S.d.config.edizione || {}).as || (imp.edizione || {}).as || '';
  var giornoIt = function (iso) { return iso ? new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }) : ''; };
  var partenzaDi = function (c) { var k = (imp.calendario || {})[c] || {}; return k.partenza || imp.partenza || null; };
  var materia = Poster.materia ? Poster.materia() : '';
  var titoloProg = esc(Poster.titolo()) + (EN_ ? ' bilingue italiano–inglese' : '');
  var AL = A.allena || {};
  var SIGILLO = !conc && Poster.sigillo ? Poster.sigillo(30).replace(/width="[^"]*" height="[^"]*"/, 'width="100%" height="100%"') : '';
  function sigilloPg() { return Poster.sigillo(30).replace(/width="[^"]*" height="[^"]*"/, 'width="100%" height="100%"'); }
  /* cornice decorata: SVG con un motivo ripetuto (funziona anche in Safari e nell'anteprima di stampa del Mac, dove border-image con immagini SVG non sempre si vede) */
  var nCor = 0;
  function CORNICE() {
    var id = 'cr' + (++nCor), W = 198, H = 285, b = 6;
    return '<svg class="cor" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + 'mm" height="' + H + 'mm" aria-hidden="true"><defs><pattern id="' + id + '" patternUnits="userSpaceOnUse" width="6" height="6" viewBox="0 0 24 24">' +
      '<rect width="24" height="24" fill="#8A6A2F"/><path d="M12 3C15 7 15 9 12 12C9 9 9 7 12 3Z M12 21C9 17 9 15 12 12C15 15 15 17 12 21Z" fill="#FBF7EE" opacity=".9"/><path d="M3 12C7 9 9 9 12 12C9 15 7 15 3 12Z M21 12C17 15 15 15 12 12C15 9 17 9 21 12Z" fill="#6E8F3A"/></pattern></defs>' +
      '<path fill-rule="evenodd" fill="url(#' + id + ')" d="M0 0H' + W + 'V' + H + 'H0Z M' + b + ' ' + b + 'V' + (H - b) + 'H' + (W - b) + 'V' + b + 'Z"/></svg>';
  }
  var RAM_SX = '<svg class="ram" viewBox="0 0 96 44" aria-hidden="true"><g transform="translate(0,2) scale(.75,1)"><path d="M118 30 Q70 32 30 6" fill="none" stroke="#3B6D11" stroke-width="1.3" stroke-linecap="round"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(106.6 30.1) rotate(-216) scale(1.00)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(106.6 30.1) rotate(-140) scale(1.00)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(94.0 29.2) rotate(-212) scale(0.96)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(94.0 29.2) rotate(-136) scale(0.96)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(81.8 27.3) rotate(-207) scale(0.92)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(81.8 27.3) rotate(-131) scale(0.92)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(69.8 24.4) rotate(-202) scale(0.88)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(69.8 24.4) rotate(-126) scale(0.88)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(58.1 20.4) rotate(-197) scale(0.84)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(58.1 20.4) rotate(-121) scale(0.84)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(46.7 15.5) rotate(-192) scale(0.80)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(46.7 15.5) rotate(-116) scale(0.80)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(35.6 9.5) rotate(-187) scale(0.76)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(35.6 9.5) rotate(-111) scale(0.76)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(31.0 7.0) rotate(-147) scale(.9)"/></g></svg>', RAM_DX = '<svg class="ram" viewBox="0 0 96 44" aria-hidden="true"><g transform="translate(96,2) scale(-.75,1)"><path d="M118 30 Q70 32 30 6" fill="none" stroke="#3B6D11" stroke-width="1.3" stroke-linecap="round"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(106.6 30.1) rotate(-216) scale(1.00)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(106.6 30.1) rotate(-140) scale(1.00)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(94.0 29.2) rotate(-212) scale(0.96)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(94.0 29.2) rotate(-136) scale(0.96)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(81.8 27.3) rotate(-207) scale(0.92)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(81.8 27.3) rotate(-131) scale(0.92)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(69.8 24.4) rotate(-202) scale(0.88)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(69.8 24.4) rotate(-126) scale(0.88)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(58.1 20.4) rotate(-197) scale(0.84)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(58.1 20.4) rotate(-121) scale(0.84)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(46.7 15.5) rotate(-192) scale(0.80)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(46.7 15.5) rotate(-116) scale(0.80)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(35.6 9.5) rotate(-187) scale(0.76)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(35.6 9.5) rotate(-111) scale(0.76)"/><path d="M0 0C3 -3.2 8 -3.4 12 0C8 3.4 3 3.2 0 0Z" fill="#3B6D11" transform="translate(31.0 7.0) rotate(-147) scale(.9)"/></g></svg>';
  var foglia = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10C2 5 5 2 10 2C10 7 7 10 2 10Z" fill="#3B6D11"/><path d="M2.5 9.5L7 5" stroke="#F5EDDC" stroke-width=".7"/></svg>';
  var pagine = ids.map(function (id) {
    var r = (S.d.panoramica || []).filter(function (x) { return x.id === id; })[0] || { nome: nomeAlunno(id) };
    var v = voti[id] || {}, x = att[id] || {}, q = quizDi(id), c = classeAl(id), z = AL[id];
    var ts = S.d.termini.filter(function (t) { return t.alunno === id; });
    var appr = ts.filter(function (t) { return t.statoIt === 'approvata'; }).length;
    var area = S.d.aree[(r.gruppo || 1) - 1];
    // fine del periodo: l'ultima attività registrata dall'app (interrogazione, quiz superato o ultimo accesso), la più recente
    var fini = [v.orale && v.orale.data, q.superata, x.ultimo].filter(Boolean).map(function (d) { return new Date(d).getTime(); }).filter(function (t) { return !isNaN(t); });
    var fine = fini.length ? new Date(Math.max.apply(null, fini)).toISOString() : null;
    var periodo = partenzaDi(c) ? (fine ? 'nel periodo ' + giornoIt(partenzaDi(c)) + ' - ' + giornoIt(fine) : 'dal ' + giornoIt(partenzaDi(c))) : '';
    var liv = nomeLivello(z), nGiorniAll = (x.giorniAllena || []).length, nSim = z && z.sim ? z.sim.length : 0;
    /* tessere: [numero grande, etichetta, dettaglio] */
    var tess = [];
    tess.push([String(ts.length), ts.length === 1 ? 'termine curato' : 'termini curati', (area ? 'area «' + area.it + '» · ' : '') + appr + (appr === 1 ? ' definizione approvata' : ' definizioni approvate') + (EN_ ? ', in italiano e in inglese' : '')]);
    if (q.superata) tess.push(['✓', 'quiz superato', 'il ' + giornoIt(q.superata) + ': ' + q.soglia + ' termini riconosciuti dalla definizione']);
    else if (q.sessioni) tess.push([q.indovinati + '/' + q.soglia, 'quiz svolto', 'termini riconosciuti dalla definizione']);
    if (x.minutiAllena) tess.push([durata(x.minutiAllena), 'di preparazione', 'per l\'interrogazione' + (nGiorniAll ? ', in ' + nGiorniAll + (nGiorniAll === 1 ? ' giorno' : ' giorni') : '') + (liv ? ' · livello raggiunto: ' + liv : '') + (nSim ? ' · ' + nSim + (nSim === 1 ? ' simulazione' : ' simulazioni') : '')]);
    if (v.orale) tess.push(['✓', 'interrogazione', 'sostenuta' + (v.orale.data ? ' il ' + giornoIt(v.orale.data) : '') + ' sui termini del glossario']);
    if (x.minuti) tess.push([durata(x.minuti), 'di studio in totale', 'tra scritto, quiz e preparazione' + (x.giorni ? ', in ' + x.giorni + (x.giorni === 1 ? ' giorno' : ' giorni') : '')]);
    var comp = ['Conoscenza e uso corretto del lessico tecnico del laboratorio odontotecnico' + (EN_ ? ', in italiano e in inglese' : ''),
      'Lettura critica: riconoscere la definizione corretta tra definizioni simili',
      'Uso consapevole di strumenti digitali per lo studio e la documentazione',
      'Autovalutazione, rispetto delle scadenze e gestione del proprio tempo di studio'];
    if (x.minutiAllena) comp.push('Preparazione autonoma all\'interrogazione e verifica del proprio livello');
    if (v.orale) comp.push('Esposizione orale di contenuti tecnici');
    var esito = opz.voti && (v.voto != null || (v.orale && v.orale.voto != null) || v.finale != null) ?
      '<div class="esito">' + [['Scritto', v.voto], ['Orale', v.orale ? v.orale.voto : null], ['Voto finale', v.finale]].map(function (k, i) {
        return '<div' + (i === 2 ? ' class="fin"' : '') + '><span>' + k[0] + '</span><b>' + (k[1] != null ? fv(k[1]) : '—') + '</b></div>';
      }).join('') + '</div>' : '';
    return '<section class="pg"><div class="cornice">' +
      '<header><div class="sc">IIS «E. Barsanti» · sede Salvetti · Massa (MS)</div><div class="sub">' + (materia ? esc(materia) + ' · ' : '') + (as ? 'anno scolastico ' + esc(as) : '') + '</div></header>' +
      '<h1>Attestato</h1><div class="h1s">di partecipazione</div>' +
      '<div class="riga-nome">' + RAM_SX + '<p class="nome" style="font-size:' + misuraNome(r.nome) + 'pt">' + esc(r.nome) + '</p>' + RAM_DX + '</div>' +
      '<p class="intro">classe <b>' + esc(c) + '</b>, ha portato a termine il progetto</p>' +
      '<p class="prog">«' + titoloProg + '»</p>' +
      (periodo ? '<p class="intro piccolo">svolto ' + esc(periodo) + '</p>' : '') +
      '<h2><span>Attività svolte</span></h2><div class="tess n' + tess.length + '">' + tess.map(function (k) { return '<div><b>' + esc(k[0]) + '</b><span class="et">' + esc(k[1]) + '</span><span class="dt">' + esc(k[2]) + '</span></div>'; }).join('') + '</div>' +
      '<h2><span>Competenze sviluppate</span></h2><ul class="comp">' + comp.map(function (t) { return '<li>' + foglia + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' +
      esito +
      '<div class="firme"><div class="ld"><span class="val">' + esc(opz.luogo) + ', ' + (opz.data ? esc(giornoIt(opz.data)) : '') + '</span><i class="riga"></i></div>' +
      '<div class="fr"><span class="ruolo">Il docente referente del progetto</span><div class="spazio"></div><i class="riga"></i><span class="chi">' + esc(docente) + '</span>' + (conc ? '' : '<span class="lab">Laboratorio Odontotecnico</span>') + '</div></div>' +
      CORNICE() + (SIGILLO ? '<div class="sigillo">' + sigilloPg() + '</div>' : '') +
      '</div></section>';
  }).join('');
  var O = '#8A6A2F', OL = '#E8DCC2', V = '#3B6D11', K = '#2A1F1A', M = '#6E6155', CR = '#FBF7EE', CT = '#F6EFDF';
  /* cornice decorata: tessera oro con foglie avorio e verdi, ripetuta lungo il bordo */
  var BORDO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="' + O + '"/><path d="M12 3C15 7 15 9 12 12C9 9 9 7 12 3Z M12 21C9 17 9 15 12 12C15 15 15 17 12 21Z" fill="' + CR + '" opacity=".9"/><path d="M3 12C7 9 9 9 12 12C9 15 7 15 3 12Z M21 12C17 15 15 15 12 12C15 9 17 9 21 12Z" fill="#6E8F3A"/></svg>');
  var css = '@page{size:A4 portrait;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;color:' + K + ';-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.pg{width:210mm;height:297mm;padding:6mm;background:' + CR + ';page-break-after:always;break-after:page;overflow:hidden}.pg:last-child{page-break-after:auto;break-after:auto}' +
    '.cornice{position:relative;height:100%;background:#FFFDF8;padding:15mm 21mm 0;display:flex;flex-direction:column}.cor{position:absolute;left:0;top:0;pointer-events:none}' +
    'header{text-align:center}header .sc{font-family:Archivo,Arial,sans-serif;font-weight:800;font-size:11pt;letter-spacing:.06em;color:' + K + '}header .sub{font-size:9pt;color:' + M + ';margin-top:.8mm;letter-spacing:.04em}' +
    'h1{font-family:"Source Serif 4",Georgia,serif;font-weight:700;font-size:34pt;text-align:center;color:' + O + ';margin:6mm 0 0;letter-spacing:.06em;line-height:1}' +
    '.h1s{text-align:center;font-family:Archivo,Arial,sans-serif;font-weight:700;font-size:9.5pt;letter-spacing:.32em;text-transform:uppercase;color:' + V + ';margin-top:1.5mm}' +
    '.riga-nome{display:flex;align-items:center;justify-content:center;gap:3mm;margin:6mm 0 4mm}.ram{flex:none;width:30mm;height:14mm}' +
    '.intro{text-align:center;font-size:11pt;margin:1.2mm 0;color:' + K + '}.intro.piccolo{font-size:9.5pt;color:' + M + '}' +
    '.nome{flex:0 1 auto;min-width:0;text-align:center;font-family:"Source Serif 4",Georgia,serif;font-size:27pt;font-weight:700;margin:0;text-wrap:balance;color:' + K + ';line-height:1.1}' +
    '.prog{text-align:center;font-family:"Source Serif 4",Georgia,serif;font-size:14pt;font-weight:700;margin:1.5mm 0 .5mm;color:' + O + '}' +
    'h2{display:flex;align-items:center;gap:3mm;font-family:Archivo,Arial,sans-serif;font-size:8.5pt;letter-spacing:.2em;text-transform:uppercase;color:' + O + ';margin:4.5mm 0 2.2mm}h2::before,h2::after{content:"";flex:1;border-top:.25mm solid ' + OL + '}' +
    '.tess{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5mm}.tess.n2,.tess.n4{grid-template-columns:repeat(2,1fr)}.tess.n1{grid-template-columns:1fr}.tess.n5{grid-template-columns:repeat(6,1fr)}.tess.n5 div{grid-column:span 2}.tess.n5 div:nth-child(n+4){grid-column:span 3}' +
    '.tess div{background:' + CT + ';border-radius:2mm;padding:2.6mm 3mm 2.8mm;display:flex;flex-direction:column}.tess b{font-family:"Source Serif 4",Georgia,serif;font-size:17pt;color:' + O + ';line-height:1.05}.tess .et{font-weight:700;font-size:9.5pt;margin-top:.6mm}.tess .dt{font-size:8.3pt;color:' + M + ';line-height:1.3;margin-top:.5mm}' +
    '.comp{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 6mm;font-size:9.3pt;line-height:1.35}.comp li{display:flex;gap:1.8mm;align-items:flex-start}.comp svg{flex:none;width:3.2mm;height:3.2mm;margin-top:.5mm}' +
    '.esito{display:flex;gap:3mm;margin-top:4.5mm}.esito div{flex:1;border-radius:2.5mm;padding:2mm 3mm;text-align:center;background:' + CT + '}.esito span{display:block;font-size:8pt;color:' + M + ';text-transform:uppercase;letter-spacing:.1em}.esito b{display:block;font-family:"Source Serif 4",Georgia,serif;font-size:18pt;margin-top:.5mm;color:' + K + '}.esito .fin{background:' + O + '}.esito .fin span{color:#F3EAD6}.esito .fin b{color:#fff}' +
    /* firme: due colonne uguali ai lati, il sigillo al centro appoggiato sulla cornice */
    '.firme{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding:6mm 0 21mm}' +
    '.ld,.fr{width:58mm;display:flex;flex-direction:column;align-items:center;text-align:center}.ruolo{font-size:8.5pt;color:' + M + ';letter-spacing:.02em}' +
    '.ld .val{font-size:10.5pt;margin-top:auto;padding-bottom:1.2mm}.ld{align-self:stretch}.ld .riga{margin-bottom:9.2mm}' +
    '.fr .spazio{height:13mm}.fr .chi{font-size:10.5pt;font-weight:700;margin-top:1.3mm}.fr .lab{font-size:8.5pt;color:' + M + '}' +
    'i.riga{display:block;width:100%;border-bottom:.3mm solid ' + K + '}' +
    '.sigillo{position:absolute;bottom:-4mm;left:50%;transform:translateX(-50%);width:40mm;height:40mm;background:#FFFDF8;border-radius:50%;padding:2mm}.sigillo svg{display:block}';
  var titolo = ids.length === 1 ? 'Attestato ' + nomeAlunno(ids[0]) : 'Attestati Glossario';
  var doc = '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>' + esc(titolo) + '</title><style>' + cssFonti(location.origin) + css + '</style></head><body>' + pagine +
    scriptStampa('document.body.setAttribute("data-pronto","1");setTimeout(function(){window.print()},400)') + '</body></html>';
  var url = URL.createObjectURL(new Blob([doc], { type: 'text/html' }));
  w.location.href = url; setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
}
