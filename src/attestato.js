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
  var pagine = ids.map(function (id) {
    var r = (S.d.panoramica || []).filter(function (x) { return x.id === id; })[0] || { nome: nomeAlunno(id) };
    var v = voti[id] || {}, x = att[id] || {}, q = quizDi(id), c = classeAl(id);
    var ts = S.d.termini.filter(function (t) { return t.alunno === id; });
    var appr = ts.filter(function (t) { return t.statoIt === 'approvata'; }).length;
    var area = S.d.aree[(r.gruppo || 1) - 1];
    var fine = (v.orale && v.orale.data) || (q.superata) || null;
    var periodo = partenzaDi(c) ? 'dal ' + giornoIt(partenzaDi(c)) + (fine ? ' al ' + giornoIt(fine) : '') : '';
    var voci = [];
    voci.push(['Termini del glossario curati', ts.length + (ts.length === 1 ? ' termine' : ' termini') + (area ? ' dell\'area «' + area.it + '»' : '') + ', con ' + appr + (appr === 1 ? ' definizione approvata' : ' definizioni approvate') + ' dal docente' + (EN_ ? ', in italiano e in inglese' : '')]);
    if (q.superata) voci.push(['Quiz di autoverifica', 'superato il ' + giornoIt(q.superata) + ': ' + q.soglia + ' termini riconosciuti dalla loro definizione']);
    else if (q.sessioni) voci.push(['Quiz di autoverifica', 'svolto (' + q.indovinati + ' termini su ' + q.soglia + ')']);
    if (v.orale) voci.push(['Interrogazione orale', 'sostenuta' + (v.orale.data ? ' il ' + giornoIt(v.orale.data) : '') + ' sui termini del glossario']);
    if (x.minuti) voci.push(['Tempo di lavoro', durata(x.minuti) + (x.giorni ? ' in ' + x.giorni + (x.giorni === 1 ? ' giorno' : ' giorni') : '') + ' di studio con l\'app e la pagina del glossario']);
    var comp = ['Conoscenza e uso corretto del lessico tecnico del laboratorio odontotecnico' + (EN_ ? ', in italiano e in inglese' : ''),
      'Lettura critica: riconoscere la definizione corretta tra definizioni simili',
      'Uso consapevole di strumenti digitali per lo studio e la documentazione',
      'Autovalutazione, rispetto delle scadenze e gestione del proprio tempo di studio'];
    if (v.orale) comp.push('Esposizione orale di contenuti tecnici');
    var esito = opz.voti && (v.voto != null || (v.orale && v.orale.voto != null) || v.finale != null) ?
      '<div class="esito">' + [['Scritto', v.voto], ['Orale', v.orale ? v.orale.voto : null], ['Voto finale', v.finale]].map(function (k, i) {
        return '<div' + (i === 2 ? ' class="fin"' : '') + '><span>' + k[0] + '</span><b>' + (k[1] != null ? fv(k[1]) : '—') + '</b></div>';
      }).join('') + '</div>' : '';
    return '<section class="pg"><div class="cornice">' +
      '<header>' + Poster.logo(26) + '<div class="sc"><b>IIS «E. Barsanti» · sede Salvetti · Massa (MS)</b><span>' + (materia ? esc(materia) + ' · ' : '') + (as ? 'a.s. ' + esc(as) : '') + '</span></div></header>' +
      '<h1>Attestato di partecipazione</h1>' +
      '<p class="intro">Si attesta che</p><p class="nome">' + esc(r.nome) + '</p>' +
      '<p class="intro">della classe <b>' + esc(c) + '</b> ha partecipato al progetto didattico</p>' +
      '<p class="prog">«' + titoloProg + '»</p>' +
      (periodo ? '<p class="intro piccolo">svolto ' + esc(periodo) + '</p>' : '') +
      '<h2>Attività svolte</h2><table class="vv">' + voci.map(function (k) { return '<tr><th>' + esc(k[0]) + '</th><td>' + esc(k[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<h2>Competenze sviluppate</h2><ul>' + comp.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      esito +
      '<div class="firme"><div class="ld"><span>' + esc(opz.luogo) + ', ' + (opz.data ? esc(giornoIt(opz.data)) : '<i class="riga corta"></i>') + '</span></div>' +
      '<div class="fr"><span class="ruolo">Il docente referente del progetto</span><div class="spazio"></div><i class="riga"></i><span class="chi">' + esc(docente) + '</span></div></div>' +
      '</div></section>';
  }).join('');
  var css = '@page{size:A4 portrait;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#15212B;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.pg{width:210mm;height:297mm;padding:12mm;page-break-after:always;break-after:page;overflow:hidden}.pg:last-child{page-break-after:auto;break-after:auto}' +
    '.cornice{height:100%;border:.6mm solid #15212B;outline:.25mm solid #15212B;outline-offset:-2.2mm;padding:12mm 16mm 10mm;display:flex;flex-direction:column}' +
    'header{display:flex;align-items:center;gap:5mm;padding-bottom:4mm;border-bottom:.3mm solid #B9C3CC}header .sc b{display:block;font-size:12pt}header .sc span{display:block;font-size:9.5pt;color:#5B6976;margin-top:1mm}' +
    'h1{font-family:Georgia,"Times New Roman",serif;font-weight:400;font-size:27pt;text-align:center;letter-spacing:.02em;margin:9mm 0 5mm}' +
    '.intro{text-align:center;font-size:11.5pt;margin:1.5mm 0}.intro.piccolo{font-size:10pt;color:#5B6976}.nome{text-align:center;font-family:Georgia,"Times New Roman",serif;font-size:24pt;font-weight:700;margin:2mm 0 3mm}' +
    '.prog{text-align:center;font-size:13.5pt;font-weight:700;margin:2mm 0 1mm}' +
    'h2{font-size:9pt;letter-spacing:.14em;text-transform:uppercase;color:#5B6976;margin:7mm 0 2mm;border-bottom:.3mm solid #E3E9EE;padding-bottom:1.2mm}' +
    '.vv{width:100%;border-collapse:collapse;font-size:10pt}.vv th{text-align:left;width:42mm;vertical-align:top;padding:1.4mm 3mm 1.4mm 0;font-weight:700}.vv td{padding:1.4mm 0;line-height:1.35}' +
    'ul{margin:0;padding-left:5mm;font-size:10pt;line-height:1.45}' +
    '.esito{display:flex;gap:4mm;margin-top:6mm}.esito div{flex:1;border:.3mm solid #B9C3CC;border-radius:2mm;padding:2.5mm 3mm;text-align:center}.esito span{display:block;font-size:8.5pt;color:#5B6976;text-transform:uppercase;letter-spacing:.08em}.esito b{display:block;font-size:17pt;margin-top:1mm}.esito .fin{border-color:#15212B;border-width:.5mm}' +
    '.firme{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;gap:10mm;padding-top:6mm}.ld span{font-size:10.5pt}' +
    '.fr{width:72mm;text-align:center;display:flex;flex-direction:column;align-items:center}.fr .ruolo{font-size:10pt}.fr .spazio{height:22mm}.fr .chi{font-size:10.5pt;font-weight:700;margin-top:1.5mm}' +
    'i.riga{display:block;width:100%;border-bottom:.3mm solid #15212B}i.riga.corta{display:inline-block;width:40mm;vertical-align:baseline}';
  var titolo = ids.length === 1 ? 'Attestato ' + nomeAlunno(ids[0]) : 'Attestati Glossario';
  w.document.write('<!doctype html><html lang="it"><head><meta charset="utf-8"><title>' + esc(titolo) + '</title><style>' + css + '</style></head><body>' + pagine +
    '<scr' + 'ipt>window.onload=function(){document.body.setAttribute("data-pronto","1");setTimeout(function(){window.print()},400)}</scr' + 'ipt></body></html>');
  w.document.close();
}
