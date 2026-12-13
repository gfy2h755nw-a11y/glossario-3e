/* Glossario – funzioni del docente: da sollecitare, proroghe e passaggio dei termini, edizioni e archivio, generatore di termini */

/* ---------- utilità ---------- */
function finestra(titolo, testo, scelte, largo) {
  var o = document.createElement('div');
  o.id = 'riamm';
  o.setAttribute('style', 'position:fixed;inset:0;background:rgba(21,33,43,.55);z-index:50;display:flex;align-items:center;justify-content:center;padding:16px');
  o.innerHTML = '<div class="card stack" role="dialog" aria-modal="true" aria-labelledby="riammT" style="max-width:' + (largo ? 720 : 560) + 'px;width:100%;max-height:90vh;overflow:auto;background:#fff"><h2 id="riammT" style="margin:0;font-size:21px">' + esc(titolo) + '</h2>' + testo +
    '<div class="stack" style="gap:8px">' + scelte.map(function (c, i) { return '<button class="btn' + (c.warn ? ' warn' : '') + '" data-i="' + i + '" style="text-align:left;height:auto;padding:10px 14px;display:block">' + esc(c.t) + (c.s ? '<br><span style="font-weight:400;font-size:14px;opacity:.85">' + esc(c.s) + '</span>' : '') + '</button>'; }).join('') +
    '<button class="btn sec" data-i="x">' + (largo === 'chiudi' ? 'Chiudi' : 'Annulla') + '</button></div></div>';
  document.body.appendChild(o);
  var chiudi = function () { o.remove(); document.removeEventListener('keydown', tasto); };
  var tasto = function (e) { if (e.key === 'Escape') chiudi(); };
  document.addEventListener('keydown', tasto);
  o.addEventListener('click', function (e) { if (e.target === o) chiudi(); });
  o.querySelectorAll('button[data-i]').forEach(function (b) { b.onclick = function () { var i = b.getAttribute('data-i'); chiudi(); if (i !== 'x') scelte[Number(i)].f(); }; });
  o.querySelector('button').focus();
}
function scaricaB64(nome, b64, tipo) {
  var bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  var url = URL.createObjectURL(new Blob([u8], { type: tipo }));
  var a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
function fraTempo(ms) {
  if (ms <= 0) return 'scaduta';
  var g = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24;
  if (!g) return h ? h + (h === 1 ? ' ora' : ' ore') : 'meno di un\'ora';
  return g + (g === 1 ? ' giorno' : ' giorni') + (h ? ' e ' + h + (h === 1 ? ' ora' : ' ore') : '');
}
function localeTra(giorni, ora) { var d = new Date(Date.now() + giorni * 86400000); d.setHours(ora == null ? 23 : ora, ora == null ? 59 : 0, 0, 0); return isoLocale(d.toISOString()); }
function datePerClasse(c) { var A = S.d.admin; return (A && A.date && A.date[c]) || { partenza: S.d.config.partenza, scadenzaIt: S.d.config.scadenzaIt }; }
function RO() { return !!(S.d && S.d.solaLettura); }
function panDi(id) { return (S.d.panoramica || []).filter(function (r) { return r.id === id; })[0] || {}; }

/* ---------- da sollecitare ---------- */
function bloccoSollecito() {
  var now = Date.now();
  var righe = (S.d.panoramica || []).filter(function (r) { return inClasse(r.id) && !r.escluso && ((r.mancaIt || 0) > 0 || (r.rimandate || 0) > 0 || (r.mancaRicevuti || 0) > 0); }).map(function (r) {
    var mieiMancanti = Math.max(0, (r.mancaIt || 0) - (r.mancaRicevuti || 0));
    var sc = mieiMancanti || r.rimandate ? Date.parse(r.scadenza) : Infinity, scR = r.mancaRicevuti && r.scadenzaRicevuti ? Date.parse(r.scadenzaRicevuti) : Infinity;
    return { r: r, mai: mieiMancanti, rim: r.rimandate || 0, ric: r.mancaRicevuti || 0, prima: Math.min(sc, scR), sc: sc, scR: scR };
  }).sort(function (a, b) { return a.prima - b.prima || (b.mai + b.ric) - (a.mai + a.ric) || a.r.nome.localeCompare(b.r.nome, 'it'); });
  var cella = function (ms) {
    if (!isFinite(ms)) return '<span class="muted">—</span>';
    var resta = ms - now, col = resta <= 0 ? 'var(--err)' : resta < 2 * 86400000 ? '#9A4A00' : 'var(--ink)';
    return '<span style="white-space:nowrap">' + esc(oraIt(new Date(ms).toISOString())) + '</span><br><b style="color:' + col + '">' + (resta <= 0 ? 'scaduta' : 'mancano ' + esc(fraTempo(resta))) + '</b>';
  };
  var partenza = function (r) { var p = datePerClasse(r.classe || '3E').partenza; return p && Date.parse(p) > now ? '<br><span class="muted" style="font-size:13px">la classe parte ' + esc(oraIt(p)) + '</span>' : ''; };
  var corpo = righe.map(function (x) {
    var r = x.r;
    return '<tr><td>' + esc(r.nome) + (r.proroga ? ' <span class="chip s-inviata" title="Proroga individuale">proroga</span>' : '') + partenza(r) + '</td><td class="n">' + esc(etich(r)) + '</td>' +
      '<td class="n">' + (x.mai ? '<b>' + x.mai + '</b>' : '0') + '</td><td class="n">' + (x.rim ? '<b style="color:#9A4A00">' + x.rim + '</b>' : '0') + '</td><td>' + cella(x.sc) + '</td>' +
      '<td class="n">' + (x.ric ? '<b>' + x.ric + '</b><br>' + cella(x.scR) : '—') + '</td></tr>';
  }).join('');
  return '<section class="card stack" id="sollecito"><h2 style="margin:0;font-size:22px">Da sollecitare' + (righe.length ? ' (' + righe.length + ')' : '') + '</h2>' +
    (righe.length ? '<p class="muted" style="margin:0;font-size:15px">Studenti non esclusi con termini ancora senza risposta o rimandati da correggere, in ordine di scadenza. La scadenza è quella personale (della classe o della proroga).</p>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Alunno</th><th style="text-align:right">Classe</th><th style="text-align:right">Senza risposta</th><th style="text-align:right">Da correggere</th><th>Scadenza</th><th style="text-align:right">Termini ricevuti senza risposta</th></tr></thead><tbody>' + corpo + '</tbody></table></div>' +
      '<p class="muted" style="margin:0;font-size:14px">«Senza risposta» porta all\'esclusione alla scadenza; «Da correggere» sono risposte rimandate: non escludono, ma vanno riviste.</p>'
      : '<p style="margin:0">Nessuno da sollecitare' + (S.filtro.classe && S.filtro.classe !== 'tutte' ? ' nella ' + esc(S.filtro.classe) : '') + ': tutti hanno risposto a tutti i loro termini.</p>') + '</section>';
}

/* ---------- proroghe e passaggio dei termini ---------- */
function bloccoGestione() {
  S.gs = S.gs || { classe: CLASSI()[0], id: '' };
  if (S.filtro && S.filtro.classe && S.filtro.classe !== 'tutte' && S.gs.classe !== S.filtro.classe) { S.gs.classe = S.filtro.classe; S.gs.id = ''; }
  if (CLASSI().indexOf(S.gs.classe) < 0) S.gs.classe = CLASSI()[0];
  var cl = CLASSI().map(function (c) { return '<option value="' + c + '"' + (S.gs.classe === c ? ' selected' : '') + '>' + c + '</option>'; }).join('');
  return '<section class="card stack admin" id="gestione"><div class="row" style="justify-content:space-between"><h2 style="margin:0;font-size:22px">Proroghe e passaggio dei termini</h2><span class="chip s-vuota">Solo prof. Cerrato</span></div>' +
    '<p class="muted" style="margin:0;font-size:15px">Per un singolo studente: sposti la sua scadenza (assenze lunghe, PDP/DSA, problemi tecnici), impedisci che i suoi termini passino in automatico a un compagno, oppure li passi tu a chi decidi.</p>' +
    '<div class="grid2"><div><label for="gsc">Classe</label><select id="gsc" onchange="S.gs.classe=this.value;S.gs.id=\'\';selGestione();disegnaGestione()">' + cl + '</select></div>' +
    '<div><label for="gss">Studente</label><select id="gss" onchange="S.gs.id=this.value;disegnaGestione()"></select></div></div><div id="gsbox" class="stack"></div></section>';
}
function selGestione() {
  var el = $('gss'); if (!el) return;
  var al = S.d.alunni.filter(function (a) { return (a.classe || '3E') === S.gs.classe; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); });
  if (!S.gs.id || !al.some(function (a) { return a.id === S.gs.id; })) S.gs.id = al[0] ? al[0].id : '';
  el.innerHTML = al.map(function (a) { var r = panDi(a.id); return '<option value="' + a.id + '"' + (a.id === S.gs.id ? ' selected' : '') + '>' + esc(a.nome) + (r.escluso ? ' (escluso)' : r.proroga ? ' (proroga)' : '') + '</option>'; }).join('');
}
function disegnaGestione() {
  var box = $('gsbox'); if (!box) return;
  var id = S.gs.id; if (!id) { box.innerHTML = '<p class="muted" style="margin:0">Nessuno studente in questa classe.</p>'; return; }
  var r = panDi(id), A = S.d.admin, imp = A.impostazioni, dc = datePerClasse(r.classe || '3E'), now = Date.now();
  var miei = S.d.termini.filter(function (t) { return t.alunno === id; }).sort(function (a, b) { return (a.ereditato ? 1 : 0) - (b.ereditato ? 1 : 0) || a.area - b.area || a.it.localeCompare(b.it, 'it'); });
  var passati = S.d.termini.filter(function (t) { return t.alunnoOrig === id && t.alunno !== id; });
  var manuale = imp.riassegnazione === 'manuale';
  var stato = '<div class="note' + (r.escluso ? ' err' : '') + '" style="margin:0">' +
    (r.escluso ? '<b>Escluso</b> (' + esc(r.motivo || 'scadenza') + '). ' : '') +
    'Scadenza personale: <b>' + esc(oraIt(r.scadenza)) + '</b>' + (r.proroga ? ' — <b>proroga</b> (la classe scade ' + esc(oraIt(dc.scadenzaIt)) + ')' : ' (quella della classe)') +
    (Date.parse(r.scadenza) > now ? ' · mancano ' + esc(fraTempo(Date.parse(r.scadenza) - now)) : ' · <b>passata</b>') + '.</div>';
  var defPr = r.proroga ? isoLocale(r.proroga) : isoLocale(new Date(Math.max(Date.parse(dc.scadenzaIt), now) + 3 * 86400000).toISOString());
  var proroga = '<div class="stack" style="gap:8px;border-top:1px solid var(--line);padding-top:12px"><b>Proroga individuale</b>' +
    '<div class="grid2"><div><label for="gsPr">Nuova scadenza per ' + esc(r.nome) + '</label><input id="gsPr" type="datetime-local" value="' + defPr + '"></div>' +
    '<div class="row" style="align-self:end"><button class="btn" onclick="concediProroga(this)">' + (r.proroga ? 'Aggiorna la proroga' : 'Concedi la proroga') + '</button>' +
    (r.proroga ? '<button class="btn sec" onclick="togliProroga(this)">Togli la proroga</button>' : '') + '</div></div>' +
    '<span class="muted" style="font-size:14px">Deve essere dopo la scadenza della classe. Vale per tutti i suoi termini; se era già escluso, torna nel compito' + (passati.length ? ' e puoi scegliere se riprendere i termini già passati ad altri' : '') + '.</span></div>';
  var blocco = '<div class="stack" style="gap:6px;border-top:1px solid var(--line);padding-top:12px"><b>Riassegnazione automatica</b>' +
    (manuale ? '<p class="muted" style="margin:0;font-size:15px">È impostata su «decido io» per tutti (pagina «Scadenze e valutazione»): i termini degli esclusi non passano mai in automatico.</p>'
      : '<label class="row" style="gap:10px;font-weight:400;cursor:pointer"><input type="checkbox" id="gsBl"' + (r.bloccoRiass ? ' checked' : '') + ' onchange="setBloccoRiass(this)" style="width:22px;height:22px"> Se viene escluso, <b>non</b> passare i suoi termini in automatico: decido io</label>') + '</div>';
  var tab = miei.length ? '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th style="width:36px"></th><th>Termine</th><th>Area</th><th>Stato</th><th style="text-align:right">Tentativi</th></tr></thead><tbody>' + miei.map(function (t) {
    var z = area(t.area) || {}, app = t.statoIt === 'approvata';
    return '<tr><td><input type="checkbox" class="gsT" value="' + t.id + '"' + (app && !r.escluso ? ' disabled title="Già approvato: non si passa"' : '') + ' style="width:20px;height:20px" aria-label="Seleziona ' + esc(t.it) + '"></td>' +
      '<td><b>' + esc(t.it) + '</b>' + (t.ereditato ? '<br><span class="muted" style="font-size:13px">ricevuto da ' + esc(nomeAlunno(t.alunnoOrig)) + '</span>' : '') + '</td>' +
      '<td><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + esc(z.colore || '#15212B') + ';margin-right:6px"></i>' + t.area + '</td><td>' + chip(t.statoIt) + '</td><td class="n">' + (t.tentIt || 0) + '</td></tr>';
  }).join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nessun termine assegnato in questo momento.</p>';
  var dest = S.d.alunni.filter(function (a) { return a.id !== id && (S.gs.altre || (a.classe || '3E') === (r.classe || '3E')); }).sort(function (a, b) { return (a.classe === r.classe ? 0 : 1) - (b.classe === r.classe ? 0 : 1) || (a.classe || '').localeCompare(b.classe || '') || a.nome.localeCompare(b.nome, 'it'); });
  var gruppi = {}; dest.forEach(function (a) { (gruppi[a.classe || '3E'] = gruppi[a.classe || '3E'] || []).push(a); });
  var opz = Object.keys(gruppi).sort(function (x, y) { return (x === r.classe ? -1 : y === r.classe ? 1 : x.localeCompare(y)); }).map(function (c) {
    return '<optgroup label="' + esc(c) + (c === r.classe ? ' (stessa classe)' : '') + '">' + gruppi[c].map(function (a) { var p = panDi(a.id); return '<option value="' + a.id + '"' + (p.escluso ? ' disabled' : '') + '>' + esc(a.nome) + (p.escluso ? ' — escluso' : p.ereditati ? ' — ha già ' + p.ereditati + ' carico ricevuto' : '') + '</option>'; }).join('') + '</optgroup>';
  }).join('');
  var passa = '<div class="stack" style="gap:8px;border-top:1px solid var(--line);padding-top:12px"><b>Passa i suoi termini a un compagno</b>' + tab +
    (miei.length ? '<div class="row" style="gap:8px"><button class="btn sec" style="min-height:38px" onclick="selTermini(\'vuoti\')">Seleziona quelli senza risposta</button><button class="btn sec" style="min-height:38px" onclick="selTermini(\'tutti\')">Seleziona tutti</button><button class="btn sec" style="min-height:38px" onclick="selTermini(\'nessuno\')">Nessuno</button></div>' +
      '<div class="grid2"><div><label for="gsDst">Compagno che li riceve</label><select id="gsDst"><option value="">— scegli —</option>' + opz + '</select></div>' +
      (CLASSI().length > 1 ? '<label class="row" style="gap:8px;font-weight:400;font-size:15px;cursor:pointer;grid-column:1/-1"><input type="checkbox"' + (S.gs.altre ? ' checked' : '') + ' onchange="S.gs.altre=this.checked;disegnaGestione()" style="width:20px;height:20px"> Mostra anche gli alunni delle altre classi</label>' : '') +
      '<div><label for="gsSc">Scadenza per chi li riceve</label><input id="gsSc" type="datetime-local" value="' + localeTra(imp.giorniIt) + '"></div></div>' +
      '<div class="row"><button class="btn" onclick="passaTermini(this)">Passa i termini selezionati</button></div>' +
      '<span class="muted" style="font-size:14px">Chi li riceve ripartirà da zero su quei termini e potrà arrivare a ' + fv(imp.votoMaxErede) + '. Dopo un passaggio fatto da te, l\'app non sposterà più in automatico i termini rimasti a ' + esc(r.nome) + '.</span>' : '') + '</div>';
  var giaPassati = passati.length ? '<div class="stack" style="gap:6px;border-top:1px solid var(--line);padding-top:12px"><b>Termini di ' + esc(r.nome) + ' che ora ha un compagno (' + passati.length + ')</b><ul style="margin:0;padding-left:20px">' +
    passati.map(function (t) { return '<li><b>' + esc(t.it) + '</b> → ' + esc(nomeAlunno(t.alunno)) + ' · ' + chip(t.statoIt) + '</li>'; }).join('') + '</ul>' +
    '<span class="muted" style="font-size:14px">Per riprenderli: proroga qui sopra oppure «Riammetti» nel tabellone dei voti.</span></div>' : '';
  box.innerHTML = stato + proroga + blocco + passa + giaPassati;
}
function selTermini(modo) {
  document.querySelectorAll('.gsT').forEach(function (c) {
    if (c.disabled) return;
    var t = S.d.termini.filter(function (x) { return x.id === c.value; })[0];
    c.checked = modo === 'tutti' ? true : modo === 'nessuno' ? false : !(t && (t.tentIt > 0 || t.statoIt));
  });
}
function concediProroga(btn) {
  var v = $('gsPr').value, id = S.gs.id, r = panDi(id);
  if (!v) { toast('Scegli la data della proroga.', true); return; }
  var iso = new Date(v).toISOString();
  var esegui = function (modo) {
    btn.disabled = true;
    api('proroga', { alunno: id, data: iso, modo: modo || 'tutti' }).then(function (x) { return ricarica('Proroga per ' + r.nome + ' fino a ' + oraIt(iso) + (x.restituiti ? ': ' + x.restituiti + ' termini tornati a lui' : '')); })
      .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
  };
  api('anteprimariammissione', { alunno: id }).then(function (a) {
    if (!a.termini) return esegui('tutti');
    var chi = a.eredi.map(function (e) { return '<b>' + esc(e.nome) + '</b> (' + e.termini + ', ' + (e.risposti ? 'a ' + e.risposti + ' ha già risposto' : 'nessuna risposta') + ')'; }).join(', ');
    var testo = '<p style="margin:0">' + esc(a.nome) + ' torna nel compito fino a <b>' + esc(oraIt(iso)) + '</b>. ' + a.termini + ' suoi termini sono ora di ' + chi + '.</p>';
    if (!a.risposti) finestra('Proroga', testo + '<p style="margin:0">Tutti i termini tornano a ' + esc(a.nome) + '.</p>', [{ t: 'Concedi la proroga e restituisci i termini', f: function () { esegui('tutti'); } }]);
    else finestra('Proroga', testo + '<p class="note warn" style="margin:0">A ' + a.risposti + ' di questi termini il compagno ha già risposto.</p>',
      [{ t: 'Restituisci tutti i ' + a.termini + ' termini', s: 'le risposte già date dal compagno si cancellano', f: function () { esegui('tutti'); } },
       { t: 'Restituisci solo i ' + (a.termini - a.risposti) + ' senza risposta', s: 'gli altri restano al compagno', f: function () { esegui('non_risposti'); } }]);
  }).catch(function (e) { toast(errMsg(e), true); });
}
function togliProroga(btn) {
  var id = S.gs.id, r = panDi(id), dc = datePerClasse(r.classe || '3E');
  var scaduta = Date.parse(dc.scadenzaIt) < Date.now();
  finestra('Togli la proroga', '<p style="margin:0">' + esc(r.nome) + ' torna alla scadenza della classe: <b>' + esc(oraIt(dc.scadenzaIt)) + '</b>.</p>' +
    (scaduta && (r.mancaIt || 0) > 0 ? '<p class="note err" style="margin:0">Quella scadenza è già passata e ha ancora ' + r.mancaIt + ' termini senza risposta: sarà <b>escluso</b> al prossimo accesso di chiunque all\'app.</p>' : ''),
    [{ t: 'Togli la proroga', warn: scaduta, f: function () { btn.disabled = true; api('proroga', { alunno: id, data: null }).then(function () { return ricarica('Proroga tolta a ' + r.nome); }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); }); } }]);
}
function setBloccoRiass(chk) {
  var id = S.gs.id, v = chk.checked; chk.disabled = true;
  api('bloccoriassegnazione', { alunno: id, blocco: v }).then(function () { return ricarica(v ? 'I termini di ' + nomeAlunno(id) + ' non passeranno in automatico' : 'Riassegnazione automatica riattivata per ' + nomeAlunno(id)); })
    .catch(function (e) { chk.disabled = false; chk.checked = !v; toast(errMsg(e), true); });
}
function passaTermini(btn) {
  var id = S.gs.id, sel = [].slice.call(document.querySelectorAll('.gsT:checked')).map(function (c) { return c.value; });
  var dst = $('gsDst').value, sc = $('gsSc').value;
  if (!sel.length) { toast('Seleziona almeno un termine.', true); return; }
  if (!dst) { toast('Scegli il compagno che riceve i termini.', true); return; }
  if (!sc) { toast('Indica la scadenza per chi riceve i termini.', true); return; }
  var iso = new Date(sc).toISOString();
  var ts = S.d.termini.filter(function (t) { return sel.indexOf(t.id) >= 0; });
  var risp = ts.filter(function (t) { return t.tentIt > 0 || t.statoIt; }).length;
  var A = S.d.admin.impostazioni;
  finestra('Passaggio dei termini', '<p style="margin:0">Passi <b>' + ts.length + (ts.length === 1 ? ' termine' : ' termini') + '</b> di ' + esc(nomeAlunno(id)) + ' a <b>' + esc(nomeAlunno(dst)) + '</b>, con scadenza <b>' + esc(oraIt(iso)) + '</b>.</p>' +
    '<ul style="margin:0;padding-left:20px">' + ts.map(function (t) { return '<li>' + esc(t.it) + '</li>'; }).join('') + '</ul>' +
    '<p style="margin:0">' + esc(nomeAlunno(dst)) + ' potrà arrivare a ' + fv(A.votoMaxErede) + '; se non risponde in tempo non viene escluso, ma il voto finale scende a ' + A.tetto + '.</p>' +
    (risp ? '<p class="note warn" style="margin:0">' + risp + (risp === 1 ? ' termine ha' : ' termini hanno') + ' già una risposta di ' + esc(nomeAlunno(id)) + ': verrà cancellata e il compagno ripartirà da zero.</p>' : ''),
    [{ t: 'Passa i termini', f: function () {
      btn.disabled = true;
      api('trasferisci', { da: id, a: dst, termini: sel, scadenza: iso }).then(function (x) { return ricarica(x.passati + ' termini passati a ' + nomeAlunno(dst)); })
        .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
    } }]);
}

/* ---------- chiusura dell'edizione in corso (pulsante rosso in cima) ---------- */
function bloccoChiusuraEdizione() {
  var A = S.d.admin, ed = A.impostazioni.edizione, arch = A.archiviata === ed.id, chiusa = !!S.d.config.chiusa;
  if (!arch) return '<section class="card admin" id="chiusuraEd" style="border-color:var(--err);display:flex;gap:16px;align-items:center;flex-wrap:wrap">' +
    '<div style="flex:1;min-width:240px"><div class="muted disp" style="font-weight:800;letter-spacing:.1em;text-transform:uppercase;font-size:12px">Edizione in corso</div>' +
    '<b style="font-size:19px">' + esc(ed.nome) + '</b><div class="muted" style="font-size:14px">a.s. ' + esc(ed.as) + ' · classi ' + esc(elencoClassi()) + (chiusa ? ' · app già chiusa agli alunni' : ' · aperta agli alunni') + '</div></div>' +
    '<button class="btn" id="bChiudiEd2" style="background:var(--err);border-color:var(--err);min-height:54px;font-size:18px;padding:0 24px" onclick="chiudiEdizione(this)">Chiudi l\'edizione in corso</button></section>';
  return '<section class="card admin" id="chiusuraEd" style="border-color:var(--ok);display:flex;gap:16px;align-items:center;flex-wrap:wrap">' +
    '<div style="flex:1;min-width:240px"><div class="muted disp" style="font-weight:800;letter-spacing:.1em;text-transform:uppercase;font-size:12px">Edizione chiusa e archiviata</div>' +
    '<b style="font-size:19px">' + esc(ed.nome) + '</b><div class="muted" style="font-size:14px">a.s. ' + esc(ed.as) + ' · gli alunni ' + (chiusa ? 'non possono più entrare' : 'possono ancora entrare (app riaperta)') + '. Resta consultabile nell\'archivio.</div></div>' +
    '<button class="btn" style="min-height:54px;font-size:18px;padding:0 24px" onclick="apriWizard(\'edizione\')">Nuova edizione</button></section>';
}
function chiudiEdizione(btn) {
  var ed = S.d.admin.impostazioni.edizione, mancano = (S.d.panoramica || []).filter(function (r) { return !r.escluso && (r.mancaIt || 0) > 0; }).length;
  var daRivedere = (S.d.termini || []).filter(function (t) { return t.statoIt === 'inviata'; }).length;
  finestra('Chiudi l\'edizione in corso',
    '<p style="margin:0">Chiudi <b>' + esc(ed.nome) + '</b> (a.s. ' + esc(ed.as) + '):</p><ul style="margin:0;padding-left:20px"><li>gli alunni non potranno più entrare né rispondere;</li><li>l\'edizione va in archivio con risposte, voti, definizioni e registro, e resta consultabile;</li><li>tu continui a vedere tutto e puoi ancora approvare, scaricare report, Word e cartelloni (poi «Aggiorna la copia in archivio»).</li></ul>' +
    (mancano || daRivedere ? '<p class="note warn" style="margin:0">' + (mancano ? mancano + (mancano === 1 ? ' alunno ha' : ' alunni hanno') + ' ancora termini senza risposta. ' : '') + (daRivedere ? daRivedere + (daRivedere === 1 ? ' risposta aspetta' : ' risposte aspettano') + ' la tua revisione.' : '') + '</p>' : ''),
    [{ t: 'Chiudi l\'edizione e archiviala', warn: true, f: function () {
      btn.disabled = true;
      api('chiudiedizione', {}).then(function (x) { return ricarica('Edizione chiusa e archiviata' + (x.dropbox === 'ok' ? ' (copia anche su Dropbox)' : '')); })
        .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
    } }]);
}

/* ---------- edizioni e archivio ---------- */
function bloccoEdizioni() {
  var A = S.d.admin, ed = A.impostazioni.edizione, arch = A.archiviata === ed.id, chiusa = !!S.d.config.chiusa;
  var lista = (A.archivio || []).map(function (m) {
    return '<tr><td><b>' + esc(m.nome) + '</b><br><span class="muted" style="font-size:13px">archiviata ' + esc(quando(m.archiviata)) + '</span></td><td>' + esc(m.as) + '</td><td>' + esc((m.classi || []).join(', ')) + '</td>' +
      '<td class="n">' + (m.alunni || 0) + '</td><td class="n">' + (m.approvate || 0) + '/' + (m.termini || 0) + '</td><td class="n">' + fv(m.mediaVoto) + '</td>' +
      '<td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sec" style="min-height:36px;padding:0 10px" onclick="apriArchivio(\'' + esc(m.id) + '\',this)">Apri</button>' +
      '<a class="btn sec" style="min-height:36px;padding:0 10px;display:inline-flex;align-items:center" href="/glossario?ed=' + encodeURIComponent(m.id) + '" target="_blank" rel="noopener">Pagina pubblica</a>' +
      '<button class="btn sec" style="min-height:36px;padding:0 10px" onclick="scaricaArchivio(\'' + esc(m.id) + '\',\'word\',this)">Word</button>' +
      '<button class="btn sec" style="min-height:36px;padding:0 10px" onclick="scaricaArchivio(\'' + esc(m.id) + '\',\'json\',this)">Dati</button></div></td></tr>';
  }).join('');
  var principale = !S.d.att || S.d.att === 'main';
  return bloccoAttivitaParallele() + '<section class="card stack admin" id="edizioni"><div class="row" style="justify-content:space-between"><h2 style="margin:0;font-size:22px">Edizioni e archivio</h2><span class="chip s-vuota">Solo prof. Cerrato</span></div>' +
    '<p style="margin:0">Edizione in corso: <b>' + esc(ed.nome) + '</b> · a.s. ' + esc(ed.as) + ' · classi ' + esc(CLASSI().join(', ')) + (arch ? ' <span class="chip s-approvata">in archivio</span>' : '') + '</p>' +
    (!arch ? '<div class="stack" style="gap:8px"><div class="row">' +
      (principale ? '<button class="btn" onclick="apriWizard(\'edizione\')">Nuova edizione</button>' : '') +
      '<button class="btn sec" onclick="apriWizard(\'classe\')">Aggiungi una classe a questa ' + (principale ? 'edizione' : 'attività') + '</button>' +
      '<button class="btn sec" onclick="archiviaEdizione(false,this)"' + (chiusa ? '' : ' disabled') + '>Archivia questa edizione</button></div>' +
      '<p class="muted" style="margin:0;font-size:14px"><b>Nuova edizione</b>: stesse classi o classi nuove, termini nuovi che escludono quelli già fatti, periodi e scadenze nuovi; l\'edizione in corso viene chiusa agli alunni e archiviata in automatico. ' +
      '<b>Aggiungi una classe</b>: nuova classe con i suoi alunni, termini nuovi (mai usati prima) e date proprie; le sue definizioni vanno sugli stessi cartelloni. ' +
      '<b>Archivia</b>: a lavoro concluso fotografa l\'edizione (risposte, voti, definizioni, registro), che resta consultabile qui e nella pagina pubblica; poi potrai crearne una nuova.' +
      (chiusa ? '' : ' Per archiviare chiudi prima l\'app agli alunni (pagina «Scadenze e valutazione», riquadro «Accesso degli alunni»).') + '</p></div>'
      : '<div class="row"><button class="btn" onclick="apriWizard(\'edizione\')">Nuova edizione</button><button class="btn sec" onclick="archiviaEdizione(true,this)">Aggiorna la copia in archivio</button></div>' +
      '<p class="muted" style="margin:0;font-size:14px"><b>Nuova edizione</b>: stesse classi o classi nuove, termini nuovi che escludono quelli già fatti, periodi e scadenze nuovi. Gli alunni che riprendi tengono il loro codice.</p>') +
    (lista ? '<h3 style="margin:8px 0 0;font-size:18px">Archivio</h3><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Edizione</th><th>a.s.</th><th>Classi</th><th style="text-align:right">Alunni</th><th style="text-align:right">Approvate</th><th style="text-align:right">Media</th><th></th></tr></thead><tbody>' + lista + '</tbody></table></div>'
      : '<p class="muted" style="margin:0;font-size:14px">Archivio vuoto: nessuna edizione conclusa finora.</p>') + '</section>';
}
/* cartelloni con le 4 aree del laboratorio: si può cambiare il numero grande nella testata */
function bloccoNumeri() {
  return '<details class="card stack" id="numeriCart"><summary style="cursor:pointer"><b style="font-size:18px">Numeri dei cartelloni</b> <span class="muted" style="font-size:14px">· il numero grande nella testata</span></summary>' +
    '<p class="muted" style="margin:8px 0;font-size:14px">Scrivi il numero da stampare in alto su ogni cartellone (fino a 3 caratteri: 01, 7, A1…). Lascia vuoto per il numero normale.</p>' +
    '<div class="grid4">' + S.d.aree.map(function (a) {
      return '<div><label for="nuC' + a.n + '"><span class="wzq" style="background:' + esc(a.colore) + '"></span> ' + esc(a.it) + '</label><input id="nuC' + a.n + '" type="text" maxlength="3" placeholder="0' + a.n + '" value="' + esc(a.numero || '') + '"></div>';
    }).join('') + '</div><div><button class="btn" onclick="salvaNumeri(this)">Salva i numeri</button></div></details>';
}
function salvaNumeri(btn) {
  var numeri = {}; S.d.aree.forEach(function (a) { numeri[a.n] = $('nuC' + a.n).value; });
  btn.disabled = true;
  api('numericartelloni', { numeri: numeri }).then(function () { return ricarica('Numeri dei cartelloni salvati'); }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}
/* cartelloni di un'attività con aree proprie: nome, colore, numero in alto e motto, modificabili anche dopo la creazione */
function bloccoAreeMie() {
  return '<section class="card stack admin" id="areeMie"><details' + (S.areeAperte ? ' open' : '') + ' ontoggle="S.areeAperte=this.open"><summary style="cursor:pointer;font-weight:800;font-size:18px">Nomi, numeri e motti dei cartelloni</summary>' +
    '<p class="muted" style="margin:6px 0;font-size:14px">Il <b>numero</b> è quello grande nella testata del cartellone (fino a 3 caratteri: 01, 7, A1…); il <b>motto</b> è la parola o la frase in grande sopra il nastro colorato, in basso. Lascia il motto vuoto per non metterlo.</p><div class="stack" style="gap:8px">' +
    S.d.aree.map(function (a, i) {
      return '<div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap"><div style="flex:1;min-width:180px"><label for="amN' + i + '">Area ' + (i + 1) + '</label><input id="amN' + i + '" type="text" maxlength="60" value="' + esc(a.it) + '"></div>' +
        '<div><label for="amC' + i + '">Colore</label><input id="amC' + i + '" type="color" value="' + esc(a.colore) + '" style="width:56px;height:44px;padding:2px"></div>' +
        '<div style="width:96px"><label for="amU' + i + '">Numero</label><input id="amU' + i + '" type="text" maxlength="3" value="' + esc(a.numero || '') + '"></div>' +
        '<div style="flex:2;min-width:220px"><label for="amM' + i + '">Motto</label><input id="amM' + i + '" type="text" maxlength="60" value="' + esc(a.motto || '') + '"></div></div>';
    }).join('') + '<div><button class="btn" id="amSalva" onclick="salvaAreeMie(this)">Salva i cartelloni</button></div></div></details></section>';
}
function salvaAreeMie(btn) {
  var aree = S.d.aree.map(function (a, i) { return { it: $('amN' + i).value, colore: $('amC' + i).value, numero: $('amU' + i).value, motto: $('amM' + i).value }; });
  btn.disabled = true;
  api('salvaaree', { aree: aree }).then(function () { return ricarica('Cartelloni aggiornati'); }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}
/* attività parallele: elenco, nuova attività, apertura, rimozione dall'elenco (con archiviazione) */
function bloccoAttivitaParallele() {
  var sp = S.d.spazi || [], cur = S.d.att || 'main';
  var righe = sp.map(function (x) {
    return '<tr><td><b>' + esc(x.nome) + '</b>' + (x.id === cur ? ' <span class="chip s-approvata">aperta</span>' : '') + (x.bozza ? ' <span class="chip s-correggere">in preparazione</span>' : '') + (x.id === 'main' ? '<br><span class="muted" style="font-size:13px">attività principale</span>' : '') + '</td><td>' + esc(x.as || '') + '</td><td>' + esc((x.classi || []).join(', ')) + '</td>' +
      '<td><div class="row" style="gap:6px;flex-wrap:wrap">' + (x.id !== cur ? '<button class="btn sec" style="min-height:36px;padding:0 10px" onclick="cambiaAttivita(\'' + esc(x.id) + '\')">Apri</button>' : '') +
      (x.bozza ? '' : '<a class="btn sec" style="min-height:36px;padding:0 10px;display:inline-flex;align-items:center" href="/glossario' + (x.id !== 'main' ? '?att=' + encodeURIComponent(x.id) : '') + '" target="_blank" rel="noopener">Pagina pubblica</a>') +
      (x.id !== 'main' ? '<button class="btn sec" style="min-height:36px;padding:0 10px" onclick="togliAttivita(\'' + esc(x.id) + '\',this)">Chiudi e archivia</button>' : '') + '</div></td></tr>';
  }).join('');
  return '<section class="card stack admin" id="attivitaPar"><div class="row" style="justify-content:space-between"><h2 style="margin:0;font-size:22px">Attività in parallelo</h2><button class="btn" onclick="apriWizard(\'attivita\')">+ Nuova attività</button></div>' +
    '<p class="muted" style="margin:0;font-size:14px">Ogni attività ha classi, alunni, cartelloni (aree), termini e regole propri per scritto, quiz, interrogazione e voto finale, e non tocca le altre. Nella barra a sinistra scegli su quale lavorare; gli alunni entrano con il loro codice e finiscono nella loro attività.</p>' +
    (sp.length > 1 ? '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Attività</th><th>a.s.</th><th>Classi</th><th></th></tr></thead><tbody>' + righe + '</tbody></table></div>' : '<p class="muted" style="margin:0;font-size:14px">Per ora c\'è solo l\'attività principale (' + esc(((sp[0] || {}).nome) || '') + ').</p>') + '</section>';
}
function togliAttivita(id, btn) {
  var x = (S.d.spazi || []).filter(function (y) { return y.id === id; })[0] || { nome: id };
  finestra('Chiudi e archivia l\'attività', '<p style="margin:0"><b>' + esc(x.nome) + '</b> viene chiusa agli alunni, archiviata (risposte, voti, definizioni, registro) e tolta dall\'elenco delle attività. Resta consultabile in «Archivio» e nella pagina pubblica.</p><p class="note warn" style="margin:0">I codici dei suoi alunni non funzioneranno più.</p>',
    [{ t: 'Chiudi e archivia', warn: true, f: function () {
      btn.disabled = true;
      api('rimuoviattivita', { id: id }).then(function () { if (S.d.att === id) { cambiaAttivita('main'); return; } return ricarica('Attività archiviata e tolta dall\'elenco'); })
        .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
    } }]);
}
function archiviaEdizione(sovrascrivi, btn) {
  var ed = S.d.admin.impostazioni.edizione;
  finestra(sovrascrivi ? 'Aggiorna la copia in archivio' : 'Archivia l\'edizione',
    '<p style="margin:0">' + (sovrascrivi ? 'La copia archiviata di <b>' + esc(ed.nome) + '</b> verrà sostituita con i dati di adesso.' : 'Archivio <b>' + esc(ed.nome) + '</b> (a.s. ' + esc(ed.as) + '): risposte, voti, definizioni approvate, codici e registro degli accessi.') + '</p>' +
    '<p style="margin:0">L\'edizione resta consultabile qui (in sola lettura) e nella pagina pubblica. Se Dropbox è collegato, ci va anche una copia (dati completi, Word, report e tabella dei voti con i giudizi) nella cartella <b>Archivio</b>. Gli alunni continuano a vedere l\'app chiusa finché non crei una nuova edizione.</p>',
    [{ t: sovrascrivi ? 'Aggiorna la copia' : 'Archivia', f: function () {
      btn.disabled = true;
      api('archivia', { sovrascrivi: !!sovrascrivi }).then(function (x) { return ricarica('Edizione archiviata' + (x.dropbox === 'ok' ? ' (copia anche su Dropbox)' : x.dropbox === 'non collegato' ? '' : ' — Dropbox: ' + x.dropbox)); })
        .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
    } }]);
}
function apriArchivio(id, btn) {
  if (btn) btn.disabled = true;
  api('archivioconsulta', { id: id }).then(function (d) { S.d = d; S.pag = 'cruscotto'; ricordaPag('cruscotto'); S.filtro = { area: 'tutte', stato: 'tutti', lingua: 'it', classe: 'tutte' }; S.poster = null; render(); window.scrollTo(0, 0); toast('Edizione archiviata, in sola lettura'); })
    .catch(function (e) { if (btn) btn.disabled = false; toast(errMsg(e), true); });
}
function esciArchivio() { api('login').then(function (d) { S.d = d; S.pag = 'edizioni'; ricordaPag('edizioni'); S.filtro = { area: 'tutte', stato: 'inviata', lingua: 'it', classe: 'tutte' }; render(); window.scrollTo(0, 0); }).catch(function (e) { toast(errMsg(e), true); }); }
function scaricaArchivio(id, tipo, btn) {
  var t = btn.textContent; btn.disabled = true; btn.textContent = '…';
  api('archiviofile', { id: id, tipo: tipo }).then(function (x) {
    if (x.base64) scaricaB64(x.nome, x.base64, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); else salvaFile(x.nome, x.testo);
    btn.disabled = false; btn.textContent = t;
  }).catch(function (e) { btn.disabled = false; btn.textContent = t; toast(errMsg(e), true); });
}
function bannerArchivio() {
  var e = S.d.edizioneArchivio || {};
  return '<div class="note warn" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:220px"><b>Archivio · sola lettura.</b> Stai consultando <b>' + esc(e.nome || '') + '</b> (a.s. ' + esc(e.as || '') + '). Report, cartelloni, targa e Word si generano con i dati di questa edizione.</span>' +
    '<button class="btn" onclick="esciArchivio()">Torna all\'edizione in corso</button></div>';
}

/* ---------- procedura guidata: classe aggiunta o nuova edizione ---------- */
var AREE_N = ['1', '2', '3', '4'];
var AREE_STD = [];
/* aree della procedura in corso: quelle scelte per una nuova attività, altrimenti quelle dell'attività aperta */
function wzAreeN() { var w = S.wz; if (w && w.tipo === 'attivita' && w.areeMie) return w.aree.map(function (a, i) { return String(i + 1); }); if (w && w.tipo === 'attivita') return AREE_N; return (S.d.aree || []).map(function (a) { return String(a.n); }); }
function wzArea(n) { var w = S.wz; if (w && w.tipo === 'attivita' && w.areeMie) { var a = w.aree[Number(n) - 1] || {}; return { n: n, it: a.it || ('Area ' + n), colore: a.colore || '#15212B' }; } if (w && w.tipo === 'attivita') return AREE_STD[Number(n) - 1]; return area(n); }
function pianoClient(c, AR) {
  AR = AR || wzAreeN(); var NA = AR.length;
  var n = c.alunni.length, tpa = Number(c.tpa) || 0, base = Math.floor(n / NA), extra = n % NA, gruppo = [], i = 0;
  for (var g = 0; g < NA; g++) for (var k = 0; k < base + (g < extra ? 1 : 0); k++, i++) gruppo[i] = g + 1;
  return c.alunni.map(function (al, j) {
    var aree = {}; AR.forEach(function (a) { aree[a] = 0; });
    if (c.modo === 'gruppi') aree[gruppo[j]] = tpa;
    else { var b = Math.floor(tpa / NA), r = tpa % NA; AR.forEach(function (a) { aree[a] = b; }); for (var q = 0; q < r; q++) aree[((j + q) % NA) + 1]++; }
    return aree;
  });
}
function fabbisognoClient(classi) {
  var AR = wzAreeN(), tot = {}; AR.forEach(function (a) { tot[a] = 0; });
  classi.forEach(function (c) { pianoClient(c, AR).forEach(function (p) { AR.forEach(function (a) { tot[a] += p[a]; }); }); });
  return tot;
}
function nomiDaTesto(t) { return String(t || '').split(/\n+/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
function nuovaClasseWz() { return { nome: '', tpa: 10, max: 10, modo: 'misto', partenza: '', scadenza: localeTra(14), testo: '', riprendi: {} }; }
/* elenco alunni da file Excel (.xlsx/.xls) o CSV: colonne Cognome e Nome (o una colonna con il nominativo) */
var XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
function caricaXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise(function (ok, ko) { var sc = document.createElement('script'); sc.src = XLSX_URL; sc.onload = function () { ok(window.XLSX); }; sc.onerror = function () { ko(new Error('Non riesco a leggere i file Excel adesso (connessione?). Salva il file come CSV e riprova.')); }; document.head.appendChild(sc); });
}
function righeCsv(testo) {
  var righe = String(testo).replace(/^\uFEFF/, '').split(/\r?\n/).filter(function (r) { return r.trim(); });
  var sep = /\t/.test(righe[0] || '') ? '\t' : (righe[0] || '').split(';').length >= (righe[0] || '').split(',').length ? ';' : ',';
  return righe.map(function (r) { return r.split(sep).map(function (c) { return c.replace(/^\s*"|"\s*$/g, '').trim(); }); });
}
function nomiDaRighe(righe) {
  var pulisci = function (x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); };
  var iC = -1, iN = -1, iU = -1, h = -1;
  for (var r = 0; r < Math.min(righe.length, 8) && h < 0; r++) {
    righe[r].forEach(function (c, k) { var v = pulisci(c).toLowerCase(); if (/^cognome/.test(v)) iC = k; else if (/^nome\b|^nome$/.test(v)) iN = k; else if (/alunn|student|nominativ|cognome e nome|nome e cognome/.test(v)) iU = k; });
    if (iC >= 0 || iU >= 0) h = r; else { iC = iN = iU = -1; }
  }
  var dati = h >= 0 ? righe.slice(h + 1) : righe, out = [];
  dati.forEach(function (row) {
    var n;
    if (h >= 0 && iC >= 0) n = pulisci(row[iC]) + (iN >= 0 ? ' ' + pulisci(row[iN]) : '');
    else if (h >= 0 && iU >= 0) n = pulisci(row[iU]);
    else { var celle = row.map(pulisci).filter(function (x) { return x && !/^\d+([.,]\d+)?$/.test(x); }); n = celle.slice(0, 2).join(' '); }
    n = pulisci(n);
    if (n && /[A-Za-zÀ-ÿ]/.test(n) && out.indexOf(n) < 0) out.push(n);
  });
  return out;
}
function caricaElenco(i, inp) {
  var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  leggiPasso1();
  var fine = function (nomi) {
    if (!nomi.length) { toast('Nel file non ho trovato nomi: servono le colonne Cognome e Nome.', true); return; }
    S.wz.classi[i].testo = nomi.join('\n'); disegnaWizard(); toast('Caricati ' + nomi.length + ' alunni da ' + f.name);
  };
  if (/\.(xlsx|xls|ods)$/i.test(f.name)) {
    caricaXlsx().then(function (X) { return f.arrayBuffer().then(function (buf) { var wb = X.read(buf, { type: 'array' }); return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }); }); })
      .then(function (righe) { fine(nomiDaRighe(righe)); }).catch(function (e) { toast(errMsg(e), true); });
  } else {
    var r = new FileReader(); r.onload = function () { fine(nomiDaRighe(righeCsv(r.result))); }; r.readAsText(f);
  }
}
var HASH_WZ = { edizione: '#nuova-edizione', attivita: '#nuova-attivita' };
function apriWizard(tipo) {
  if (HASH_WZ[tipo] && location.hash !== HASH_WZ[tipo]) { S.wzApri = true; location.hash = HASH_WZ[tipo].slice(1); return; }
  AREE_STD = S.d.areeStd || S.d.aree || [];
  var ed = S.d.admin.impostazioni.edizione, as = ed.as;
  var prossimo = /^(\d{4})\/(\d{2})$/.exec(as) ? (Number(as.slice(0, 4)) + 1) + '/' + ('0' + ((Number(as.slice(5)) + 1) % 100)).slice(-2) : '';
  var I = S.d.admin.impostazioni;
  S.wz = { tipo: tipo, passo: 1, nome: '', as: prossimo, classi: [nuovaClasseWz()], termini: null, scartati: [], riassegnazione: I.riassegnazione, proposta: I.proposta, giorniIt: I.giorniIt,
    colleghi: (S.d.admin.colleghi || []).map(function (c) { return { nome: c.nome, codice: c.codice, permessi: Object.assign({}, c.permessi) }; }) };
  if (tipo === 'edizione') S.wz.nome = 'Glossario odontotecnico ' + prossimo;
  if (tipo === 'attivita') {
    // nuova attività parallela: stesso anno, aree e regole proprie (si parte da quelle di sempre)
    var Rg = S.d.regole || {};
    Object.assign(S.wz, { nome: '', as: as, areeMie: false, aree: [{ it: '', colore: '#2E6DB4' }, { it: '', colore: '#1F8A70' }, { it: '', colore: '#B5532A' }],
      regole: { scritto: { votoMax: 7.5, penalita: 0.5, votoMin: 4, votoEsclusione: 4, votoMaxErede: 9.5, tetto: 6 }, quiz: { secondi: 60, opzioni: 4, passo: 5 }, orale: { domande: 10, base: 3, passo: 0.5, passoEsclusi: 0.25 }, finale: { pesoScritto: 50 } } });
    if (Rg.scritto) { S.wz.regole.scritto.votoMaxErede = Rg.scritto.votoMaxErede; S.wz.regole.scritto.tetto = Rg.scritto.tetto; }
    prepAttivita();
  }
  disegnaWizard();
}
function chiudiWizard() {
  var pagina = S.wz && HASH_WZ[S.wz.tipo];
  S.wz = null;
  if (pagina) { if (location.hash === '#nuova-edizione' || location.hash === '#nuova-attivita') history.replaceState(null, '', location.pathname + location.search); vistaDocente(); window.scrollTo(0, 0); return; }
  var o = $('wz'); if (o) o.remove();
}
// la pagina della nuova edizione si apre e si chiude anche con i tasti avanti/indietro del browser
window.addEventListener('hashchange', function () {
  if (!S.d || !S.d.admin || RO()) return;
  if (location.hash === '#nuova-edizione' && !(S.wz && S.wz.tipo === 'edizione')) { if (!ADM()) return; S.wzApri = false; apriWizard('edizione'); }
  else if (location.hash === '#nuova-attivita' && !(S.wz && S.wz.tipo === 'attivita')) { if (!ADM()) return; S.wzApri = false; apriWizard('attivita'); }
  else if (location.hash !== '#nuova-edizione' && location.hash !== '#nuova-attivita' && S.wz && HASH_WZ[S.wz.tipo]) { S.wz = null; vistaDocente(); }
});
function leggiPasso1() {
  var w = S.wz;
  if (w.tipo === 'edizione') {
    w.nome = $('wzNome').value; w.as = $('wzAs').value.trim();
    var rr = document.querySelector('input[name="wzRi"]:checked'); w.riassegnazione = rr ? rr.value : w.riassegnazione;
    var pp = document.querySelector('input[name="wzPr"]:checked'); w.proposta = pp ? pp.value : w.proposta;
    w.giorniIt = Number($('wzG').value);
    w.colleghi = leggiColleghi('wzc', w.colleghi);
  }
  if (w.tipo === 'attivita') {
    w.nome = $('wzNome').value; w.as = $('wzAs').value.trim();
    var rr2 = document.querySelector('input[name="wzRi"]:checked'); w.riassegnazione = rr2 ? rr2.value : w.riassegnazione;
    w.giorniIt = Number($('wzG').value);
    var am = document.querySelector('input[name="wzAm"]:checked'); w.areeMie = !!(am && am.value === 'mie');
    if (!w.areeMie) w.pacchetto = null;
    if (w.areeMie) w.aree = w.aree.map(function (a, i) { return { it: ($('wzAn' + i) || {}).value || '', colore: ($('wzAc' + i) || {}).value || a.colore, numero: ($('wzAnum' + i) || { value: a.numero }).value, motto: ($('wzAmot' + i) || { value: a.motto }).value }; });
    var R = w.regole, num = function (id, def) { var e = $(id); if (!e) return def; var v = Number(String(e.value).replace(',', '.')); return isFinite(v) && e.value !== '' ? v : def; };
    R.scritto.votoMax = num('wzRvm', R.scritto.votoMax); R.scritto.penalita = num('wzRpe', R.scritto.penalita); R.scritto.votoEsclusione = num('wzRve', R.scritto.votoEsclusione); R.scritto.votoMin = num('wzRmi', R.scritto.votoMin);
    R.scritto.votoMaxErede = Math.max(R.scritto.votoMax, R.scritto.votoMaxErede);
    R.quiz.secondi = num('wzRqs', R.quiz.secondi); R.quiz.opzioni = num('wzRqo', R.quiz.opzioni); R.quiz.passo = num('wzRqp', R.quiz.passo);
    R.orale.domande = num('wzRod', R.orale.domande); R.orale.base = num('wzRob', R.orale.base); R.orale.passo = num('wzRop', R.orale.passo); R.orale.passoEsclusi = num('wzRoe', R.orale.passoEsclusi);
    R.finale.pesoScritto = num('wzRfp', R.finale.pesoScritto);
  }
  w.classi.forEach(function (c, i) {
    c.nome = ($('wzC' + i).value || '').trim().toUpperCase().replace(/\s+/g, '');
    c.max = Number($('wzT' + i).value); c.tpa = c.max;
    c.modo = (document.querySelector('input[name="wzM' + i + '"]:checked') || {}).value || 'misto';
    c.partenza = $('wzP' + i).value; c.scadenza = $('wzS' + i).value; c.testo = $('wzA' + i).value;
    c.alunni = nomiDaTesto(c.testo).map(function (n) { return { nome: n, riprendi: c.riprendi[n.toLowerCase()] || null }; });
  });
}
function riprendiClasse(i, cl) {
  leggiPasso1();
  var c = S.wz.classi[i], al = (S.d.codiciAlunni || []).filter(function (a) { return (a.classe || '3E') === cl; }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); });
  c.riprendi = {}; al.forEach(function (a) { c.riprendi[a.nome.toLowerCase()] = a.id; });
  c.testo = al.map(function (a) { return a.nome; }).join('\n');
  if (!c.nome) c.nome = cl;
  disegnaWizard();
}
function disegnaWizard() {
  var w = S.wz; if (!w) return;
  if (w.tipo === 'attivita') return paginaAttivita();
  if (w.tipo === 'edizione') return paginaNuovaEdizione();
  var o = $('wz');
  if (!o) { o = document.createElement('div'); o.id = 'wz'; o.setAttribute('style', 'position:fixed;inset:0;background:rgba(21,33,43,.6);z-index:40;overflow:auto;padding:16px'); document.body.appendChild(o); }
  var titolo = w.tipo === 'edizione' ? 'Nuova edizione del glossario' : 'Aggiungi una classe a questa edizione';
  var passi = ['Classi e alunni', 'Termini', 'Conferma'];
  var h = '<div class="card stack" role="dialog" aria-modal="true" aria-labelledby="wzT" style="max-width:920px;margin:0 auto;background:#fff">' +
    '<div class="row" style="justify-content:space-between"><h2 id="wzT" style="margin:0;font-size:22px">' + titolo + '</h2><button class="btn sec" onclick="chiudiWizard()">Chiudi</button></div>' +
    '<div class="row" style="gap:6px">' + passi.map(function (p, i) { return '<span class="chip ' + (w.passo === i + 1 ? 's-approvata' : 's-vuota') + '">' + (i + 1) + '. ' + p + '</span>'; }).join('') + '</div>';
  if (w.passo === 1) h += passo1Html(); else if (w.passo === 2) h += passo2Html(); else h += passo3Html();
  o.innerHTML = h + '</div>';
}
function paginaNuovaEdizione() {
  var w = S.wz, att = w.tipo === 'attivita', passi = [att ? 'Attività, aree, regole, classi e alunni' : 'Edizione, regole, classi e alunni', 'Termini', 'Conferma'];
  var tit = att ? 'Nuova attività' : 'Nuova edizione del glossario';
  var h = testata(tit) + '<main class="wrap stack"><div id="wz" class="stack">' +
    '<section class="card stack"><div class="row" style="justify-content:space-between"><h1 class="disp" style="margin:0;font-size:28px">' + tit + '</h1><button class="btn sec" onclick="chiudiWizard()">Torna all\'area docenti</button></div>' +
    (att ? '<p class="muted" style="margin:0">Un\'attività nuova che <b>corre in parallelo</b> a quelle in corso, senza toccarle: classi e alunni propri, aree e cartelloni propri, termini propri, regole proprie per scritto, quiz, interrogazione e voto finale. Nell\'area docenti la scegli dal menu «Attività» in alto a sinistra; gli alunni entrano con il loro codice e finiscono da soli nella loro attività.</p>' :
    '<p class="muted" style="margin:0">Qui decidi tutto: nome e anno, regole di valutazione, classi, alunni, termini a testa, partenza e scadenze. ' +
    (S.d.admin.archiviata === S.d.admin.impostazioni.edizione.id ? 'L\'edizione precedente è già in archivio.' : 'Quando confermi, l\'edizione in corso (' + esc(S.d.admin.impostazioni.edizione.nome) + ') viene chiusa agli alunni e archiviata.') + '</p>') +
    '<div class="row" style="gap:6px">' + passi.map(function (p, i) { return '<span class="chip ' + (w.passo === i + 1 ? 's-approvata' : 's-vuota') + '">' + (i + 1) + '. ' + p + '</span>'; }).join('') + '</div></section>' +
    '<section class="card stack">' + (w.passo === 1 ? passo1Html() : w.passo === 2 ? passo2Html() : passo3Html()) + '</section></div></main>';
  $('app').innerHTML = h;
}
function sceltaPacchetto(id) {
  leggiPasso1();
  var w = S.wz, p = (S.d.pacchetti || []).filter(function (x) { return x.id === id; })[0];
  w.pacchetto = p ? p.id : null; w.termini = null;
  if (p) w.aree = p.aree.map(function (a, i) { return { it: a.it, colore: a.colore, numero: String(i + 1).padStart(2, '0'), motto: '' }; });
  disegnaWizard();
}
function passo1AttivitaHtml() {
  var w = S.wz, R = w.regole, inp = function (id, lab, v, min, max, step, nota) { return '<div><label for="' + id + '">' + lab + '</label><input id="' + id + '" type="text" inputmode="decimal" value="' + esc(String(v).replace('.', ',')) + '">' + (nota ? '<small class="muted" style="font-size:13px">' + nota + '</small>' : '') + '</div>'; };
  var oMax = Math.round((R.orale.base + R.orale.passo * R.orale.domande) * 1000) / 1000, oEx = Math.round((R.orale.base + R.orale.passoEsclusi * R.orale.domande) * 1000) / 1000;
  var h = '<h2 style="margin:0;font-size:21px">Attività</h2><div class="grid2"><div><label for="wzNome">Nome dell\'attività</label><input id="wzNome" type="text" placeholder="es. Glossario di protesi 4E" value="' + esc(w.nome) + '"></div><div><label for="wzAs">Anno scolastico</label><input id="wzAs" type="text" placeholder="2026/27" value="' + esc(w.as) + '"></div></div>' +
    '<h2 style="margin:8px 0 0;font-size:21px">Aree e cartelloni</h2>' +
    '<fieldset class="ops" style="gap:8px"><legend style="font-weight:700;font-size:15px;margin-bottom:6px">Un cartellone per area</legend>' +
    [['std', 'Le 4 aree del laboratorio (anatomia, occlusione, materiali, laboratorio): termini proposti dalla banca, che puoi cambiare'], ['mie', 'Aree mie, da 1 a 6: scelgo nomi e colori e scrivo io i termini (o li incollo)']].map(function (x) {
      var on = (x[0] === 'mie') === !!w.areeMie;
      return '<label class="op' + (on ? ' on' : '') + '"><input type="radio" name="wzAm" value="' + x[0] + '"' + (on ? ' checked' : '') + ' onchange="leggiPasso1();disegnaWizard()"><span>' + x[1] + '</span></label>'; }).join('') + '</fieldset>';
  if (w.areeMie) {
    var PK = S.d.pacchetti || [];
    // elenchi pronti di termini e definizioni (aree, colori e termini già preparati, sostituibili uno per uno)
    if (PK.length) h += '<div><label for="wzPk">Termini e definizioni</label><select id="wzPk" onchange="sceltaPacchetto(this.value)"><option value="">Li scrivo o li incollo io</option>' +
      PK.map(function (p) { var tot = 0; Object.keys(p.termini).forEach(function (n) { tot += p.termini[n]; }); return '<option value="' + esc(p.id) + '"' + (w.pacchetto === p.id ? ' selected' : '') + '>Elenco pronto: ' + esc(p.nome) + ' (' + tot + ' termini)</option>'; }).join('') + '</select>' +
      (w.pacchetto ? '<small class="muted" style="font-size:13px">Aree e termini vengono dall\'elenco pronto: nel passo 2 li vedi già distribuiti e puoi sostituirli uno per uno. Nomi, colori, numeri e motti li puoi cambiare qui.</small>' : '') + '</div>';
    h += '<div class="stack" style="gap:8px">' + w.aree.map(function (a, i) {
      return '<div class="row" style="gap:8px;align-items:flex-end"><b style="width:28px;font-size:18px">' + (i + 1) + '.</b><div style="flex:1;min-width:180px"><label for="wzAn' + i + '">Nome dell\'area ' + (i + 1) + '</label><input id="wzAn' + i + '" type="text" maxlength="60" placeholder="es. Protesi mobile" value="' + esc(a.it) + '"></div>' +
        '<div><label for="wzAc' + i + '">Colore</label><input id="wzAc' + i + '" type="color" value="' + esc(a.colore) + '" style="width:56px;height:44px;padding:2px"></div>' +
        '<div style="width:96px"><label for="wzAnum' + i + '">Numero in alto</label><input id="wzAnum' + i + '" type="text" maxlength="3" value="' + esc(a.numero != null ? a.numero : String(i + 1).padStart(2, '0')) + '"></div>' +
        '<div style="flex:1;min-width:200px"><label for="wzAmot' + i + '">Motto del cartellone</label><input id="wzAmot' + i + '" type="text" maxlength="60" placeholder="una parola o una frase (facoltativo)" value="' + esc(a.motto || '') + '"></div>' +
        (w.aree.length > 1 && !w.pacchetto ? '<button class="btn sec" style="min-height:44px" onclick="leggiPasso1();S.wz.aree.splice(' + i + ',1);disegnaWizard()" aria-label="Togli l\'area ' + (i + 1) + '">Togli</button>' : '') + '</div>';
    }).join('') + (w.aree.length < 6 && !w.pacchetto ? '<div><button class="btn sec" onclick="leggiPasso1();S.wz.aree.push({ it: \'\', colore: [\'#7A4FA0\',\'#C2185B\',\'#5D6D2E\',\'#2E6DB4\',\'#1F8A70\',\'#B5532A\'][S.wz.aree.length % 6] });disegnaWizard()">+ Aggiungi un\'area</button></div>' : '') +
      '<p class="muted" style="margin:0;font-size:14px">Ogni area deve avere almeno 8 termini (servono per le 8 alternative dello scritto).</p></div>';
  }
  h += '<h2 style="margin:8px 0 0;font-size:21px">Regole dello scritto</h2><div class="grid4">' +
    inp('wzRvm', 'Voto di partenza (massimo)', R.scritto.votoMax, 1, 10, 0.25) + inp('wzRpe', 'Punti tolti per ogni errore', R.scritto.penalita, 0, 3, 0.05) +
    inp('wzRmi', 'Voto minimo', R.scritto.votoMin, 1, 10, 0.25) + inp('wzRve', 'Voto per mancata consegna', R.scritto.votoEsclusione, 1, 10, 0.25) + '</div>' +
    '<div class="grid2"><div><label for="wzG">Termini ricevuti da un escluso: giorni per rispondere</label><input id="wzG" type="number" min="1" max="30" value="' + esc(w.giorniIt) + '"></div></div>' +
    '<fieldset class="ops" style="gap:8px"><legend style="font-weight:700;font-size:15px;margin-bottom:6px">Termini degli esclusi</legend>' +
    [['auto', 'Passano in automatico, a sorte, a un compagno della stessa classe'], ['manuale', 'Decido io a chi passarli']].map(function (x) { return '<label class="op' + (w.riassegnazione === x[0] ? ' on' : '') + '"><input type="radio" name="wzRi" value="' + x[0] + '"' + (w.riassegnazione === x[0] ? ' checked' : '') + ' onchange="segna(this)"><span>' + x[1] + '</span></label>'; }).join('') + '</fieldset>' +
    '<h2 style="margin:8px 0 0;font-size:21px">Regole del quiz</h2><div class="grid4">' +
    inp('wzRqs', 'Secondi per rispondere', R.quiz.secondi, 10, 300, 1) + inp('wzRqo', 'Definizioni proposte', R.quiz.opzioni, 2, 6, 1) + inp('wzRqp', 'Termini persi a ogni errore', R.quiz.passo, 0, 50, 1) + '</div>' +
    '<p class="muted" style="margin:0;font-size:14px">Quanti termini servono per superarlo e la scadenza li fissi dopo, nella pagina «Scadenze e valutazione», come per la 3E e la 3F.</p>' +
    '<h2 style="margin:8px 0 0;font-size:21px">Regole dell\'interrogazione</h2><div class="grid4">' +
    inp('wzRod', 'Termini chiesti', R.orale.domande, 1, 40, 1) + inp('wzRob', 'Voto di partenza', R.orale.base, 0, 10, 0.25) + inp('wzRop', 'Valore di un punto', R.orale.passo, 0.05, 5, 0.05, 'corretta 1 punto, parziale ½') +
    inp('wzRoe', 'Valore di un punto per chi non ha consegnato lo scritto', R.orale.passoEsclusi, 0, 5, 0.05) + '</div>' +
    '<p class="muted" style="margin:0;font-size:14px" id="wzOrTxt">Con queste regole: massimo <b>' + fv(oMax) + '</b>; chi non ha consegnato lo scritto arriva al massimo a <b>' + fv(oEx) + '</b>.' + (oMax > 10 ? ' <b style="color:var(--err)">Supera il 10: riduci i termini o il valore del punto.</b>' : '') + '</p>' +
    '<h2 style="margin:8px 0 0;font-size:21px">Voto finale</h2><div class="grid4">' + inp('wzRfp', 'Peso dello scritto (%)', R.finale.pesoScritto, 0, 100, 5, 'il resto è l\'orale; 50 = media semplice') + '</div>' +
    '<p class="muted" style="margin:0;font-size:14px">Arrotondamento come sempre: oltre il mezzo voto si sale, sotto si scende, il mezzo resta. Chi non ha consegnato lo scritto ha come voto finale quello dell\'orale.</p>' +
    '<h2 style="margin:8px 0 0;font-size:21px">Classi e alunni</h2>';
  return h;
}
function passo1Html() {
  var w = S.wz, h = '';
  if (w.tipo === 'edizione') {
    var I = S.d.admin.impostazioni, err4 = function (p) { return Math.ceil((I.votoMax - I.votoMin) / p); };
    h += '<h2 style="margin:0;font-size:21px">Edizione</h2><div class="grid2"><div><label for="wzNome">Nome dell\'edizione</label><input id="wzNome" type="text" value="' + esc(w.nome) + '"></div><div><label for="wzAs">Anno scolastico</label><input id="wzAs" type="text" placeholder="2027/28" value="' + esc(w.as) + '"></div></div>' +
      '<h2 style="margin:8px 0 0;font-size:21px">Regole</h2>' +
      '<fieldset class="ops" style="gap:8px"><legend style="font-weight:700;font-size:15px;margin-bottom:6px">Penalità per ogni risposta errata (voto da ' + fv(I.votoMax) + ', minimo ' + I.votoMin + ')</legend>' +
      [['A', '−0,25 per errore: ' + err4(0.25) + ' errori per scendere da ' + fv(I.votoMax) + ' a ' + I.votoMin], ['B', '−0,50 per errore: ' + err4(0.5) + ' errori per scendere da ' + fv(I.votoMax) + ' a ' + I.votoMin]].map(function (o) {
        return '<label class="op' + (w.proposta === o[0] ? ' on' : '') + '"><input type="radio" name="wzPr" value="' + o[0] + '"' + (w.proposta === o[0] ? ' checked' : '') + ' onchange="segna(this)"><span class="lt">' + o[0] + '</span><span>Proposta ' + o[0] + ': ' + o[1] + '</span></label>'; }).join('') + '</fieldset>' +
      '<div class="grid2"><div><label for="wzG">Termini ricevuti da un escluso: giorni per rispondere</label><input id="wzG" type="number" min="1" max="30" value="' + esc(w.giorniIt) + '"></div></div>' +
      '<fieldset class="ops" style="gap:8px"><legend style="font-weight:700;font-size:15px;margin-bottom:6px">Termini degli esclusi</legend>' +
      [['auto', 'Passano in automatico, a sorte, a un compagno della stessa classe'], ['manuale', 'Decido io a chi passarli']].map(function (x) { return '<label class="op' + (w.riassegnazione === x[0] ? ' on' : '') + '"><input type="radio" name="wzRi" value="' + x[0] + '"' + (w.riassegnazione === x[0] ? ' checked' : '') + ' onchange="segna(this)"><span>' + x[1] + '</span></label>'; }).join('') + '</fieldset>' +
      '<h2 style="margin:8px 0 0;font-size:21px">Colleghi docenti</h2><p class="muted" style="margin:0;font-size:14px">Facoltativo: aggiungi un collega e scegli cosa può fare nella nuova edizione. I colleghi già presenti tengono il loro codice.</p>' +
      '<div id="wzcBox">' + editorColleghi('wzc', w.colleghi) + '</div>' +
      '<h2 style="margin:8px 0 0;font-size:21px">Classi e alunni</h2>';
  }
  if (w.tipo === 'attivita') h += passo1AttivitaHtml();
  var correnti = CLASSI(), NA = wzAreeN().length, NAW = ['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei'][NA] || NA;
  w.classi.forEach(function (c, i) {
    h += '<fieldset style="border:2px solid var(--line);border-radius:12px;padding:12px 14px" class="stack"><legend style="font-weight:800;padding:0 6px">Classe ' + (w.classi.length > 1 ? i + 1 : '') + '</legend>' +
      '<div class="grid4"><div><label for="wzC' + i + '">Nome (es. 4E)</label><input id="wzC' + i + '" type="text" maxlength="6" value="' + esc(c.nome) + '"></div>' +
      '<div><label for="wzT' + i + '">Termini a testa (massimo)</label><input id="wzT' + i + '" type="number" min="4" max="30" value="' + esc(c.max || c.tpa) + '"></div>' +
      '<div><label for="wzP' + i + '">Partenza</label><input id="wzP' + i + '" type="datetime-local" value="' + esc(c.partenza) + '"></div>' +
      '<div><label for="wzS' + i + '">Scadenza</label><input id="wzS' + i + '" type="datetime-local" value="' + esc(c.scadenza) + '"></div></div>' +
      '<fieldset class="ops" style="gap:6px"><legend style="font-weight:700;font-size:15px;margin-bottom:6px">Come distribuire i termini</legend>' +
      [['misto', NA > 1 ? 'Ognuno riceve termini di tutte e ' + NAW + ' le aree (come la 3F)' : 'Tutti i termini della stessa area'], ['gruppi', 'Alunni divisi in ' + NA + (NA === 1 ? ' gruppo' : ' gruppi') + ', uno per area (come la 3E)']].map(function (x) { return '<label class="op' + (c.modo === x[0] ? ' on' : '') + '"><input type="radio" name="wzM' + i + '" value="' + x[0] + '"' + (c.modo === x[0] ? ' checked' : '') + ' onchange="segna(this)"><span>' + x[1] + '</span></label>'; }).join('') + '</fieldset>' +
      '<div class="row" style="gap:8px"><label class="btn sec" style="min-height:38px;cursor:pointer;display:inline-flex;align-items:center" for="wzF' + i + '">Carica l\'elenco da Excel o CSV</label><input id="wzF' + i + '" type="file" accept=".xlsx,.xls,.ods,.csv,.txt" style="display:none" onchange="caricaElenco(' + i + ',this)"><span class="muted" style="font-size:14px">colonne <b>Cognome</b> e <b>Nome</b> (o una colonna con il nominativo)</span></div>' +
      '<div><label for="wzA' + i + '">Alunni (uno per riga, «Cognome Nome»)</label><textarea id="wzA' + i + '" rows="8" style="width:100%;font:inherit;padding:10px;border:2px solid var(--line);border-radius:10px">' + esc(c.testo) + '</textarea></div>' +
      (w.tipo === 'edizione' ? '<div class="row" style="gap:6px"><span class="muted" style="font-size:14px">Riprendi gli alunni (stesso codice) della classe:</span>' + correnti.map(function (cl) { return '<button class="btn sec" style="min-height:36px;padding:0 10px" onclick="riprendiClasse(' + i + ',\'' + esc(cl) + '\')">' + esc(cl) + '</button>'; }).join('') + '</div>' +
        (Object.keys(c.riprendi).length ? '<span class="muted" style="font-size:14px">I nomi che restano uguali a quelli ripresi tengono il loro codice; quelli nuovi o modificati ricevono un codice nuovo.</span>' : '') +
        (w.classi.length > 1 ? '<div><button class="btn sec" style="min-height:36px" onclick="leggiPasso1();S.wz.classi.splice(' + i + ',1);disegnaWizard()">Togli questa classe</button></div>' : '') : '') +
      (w.tipo === 'attivita' && w.classi.length > 1 ? '<div><button class="btn sec" style="min-height:36px" onclick="leggiPasso1();S.wz.classi.splice(' + i + ',1);disegnaWizard()">Togli questa classe</button></div>' : '') +
      '<span class="muted" style="font-size:14px">Senza partenza gli alunni entrano ma vedono il conto alla rovescia solo quando la fissi (pagina «Scadenze e valutazione»).</span></fieldset>';
  });
  if (w.tipo === 'edizione' || w.tipo === 'attivita') h += '<div><button class="btn sec" onclick="leggiPasso1();S.wz.classi.push(nuovaClasseWz());disegnaWizard()">+ Aggiungi un\'altra classe</button></div>';
  return h + '<div class="row" style="justify-content:flex-end"><button class="btn" onclick="wzAvanti1(this)">Avanti: proponi i termini</button></div>';
}
function wzAvanti1(btn) {
  leggiPasso1();
  var w = S.wz, errs = [];
  if (w.tipo === 'attivita') {
    if (!w.nome.trim()) errs.push('Dai un nome all\'attività.');
    if (!/^\d{4}\/\d{2}$/.test(w.as)) errs.push('Anno scolastico nel formato 2026/27.');
    if (w.areeMie) w.aree.forEach(function (a, i) { if (!String(a.it).trim()) errs.push('Dai un nome all\'area ' + (i + 1) + '.'); });
    var Ro = w.regole.orale; if (Ro.base + Ro.passo * Ro.domande > 10 + 1e-9) errs.push('Interrogazione: con queste regole si supera il 10.');
    if (w.regole.scritto.votoMin > w.regole.scritto.votoMax) errs.push('Il voto minimo dello scritto supera il massimo.');
  }
  if (w.tipo === 'edizione') { if (!w.nome.trim()) errs.push('Dai un nome all\'edizione.'); if (!/^\d{4}\/\d{2}$/.test(w.as)) errs.push('Anno scolastico nel formato 2027/28.'); if (!(w.giorniIt >= 1 && w.giorniIt <= 30)) errs.push('Giorni per i termini ricevuti: da 1 a 30.'); }
  var nomi = {};
  w.classi.forEach(function (c) {
    if (!c.nome) errs.push('Manca il nome di una classe.');
    else if (nomi[c.nome]) errs.push('La classe ' + c.nome + ' compare due volte.'); nomi[c.nome] = 1;
    if (w.tipo === 'classe' && CLASSI().indexOf(c.nome) >= 0) errs.push('La classe ' + c.nome + ' c\'è già in questa edizione.');
    if (!(c.max >= 4 && c.max <= 30)) errs.push((c.nome || 'Classe') + ': termini a testa da 4 a 30.');
    if (!c.alunni.length) errs.push((c.nome || 'Classe') + ': inserisci gli alunni.');
    if (!c.scadenza) errs.push((c.nome || 'Classe') + ': manca la scadenza.');
    else if (Date.parse(new Date(c.scadenza)) <= Date.now()) errs.push((c.nome || 'Classe') + ': la scadenza deve essere nel futuro.');
    if (c.partenza && c.scadenza && new Date(c.partenza) >= new Date(c.scadenza)) errs.push((c.nome || 'Classe') + ': la partenza deve venire prima della scadenza.');
  });
  if (errs.length) { toast(errs[0], true); return; }
  w.fab = fabbisognoClient(w.classi);
  if (w.tipo === 'attivita' && w.areeMie && !w.pacchetto) {
    // aree mie: i termini li scrive (o li incolla) il docente, area per area
    var vecchi = w.termini || {}; w.termini = {}; wzAreeN().forEach(function (n) { w.termini[n] = vecchi[n] || []; });
    w.ridotto = null; w.passo = 2; disegnaWizard(); return;
  }
  btn.disabled = true; btn.textContent = 'Cerco termini nuovi…';
  w.ridotto = null;
  api('generatermini', { richiesta: w.fab, pacchetto: w.pacchetto || undefined, seme: Math.floor(Math.random() * 1e9) }).then(function (x) {
    w.termini = {}; wzAreeN().forEach(function (n) { w.termini[n] = x.aree[n].map(function (y) { return { t: y[0], d: y[1], o: 'banca' }; }); });
    w.disp = x.disponibili;
    // massimo a testa: se la banca non basta, ognuno ne riceve meno (lo stesso numero per tutti, almeno 4)
    if (Object.keys(x.mancano || {}).length) adattaMassimo();
    w.passo = 2; disegnaWizard();
  }).catch(function (e) { btn.disabled = false; btn.textContent = 'Avanti: proponi i termini'; toast(errMsg(e), true); });
}
function passo2Html() {
  var w = S.wz, ok = true;
  var h = (w.ridotto ? '<div class="note warn" style="margin:0">La banca non ha abbastanza termini nuovi per ' + w.ridotto.da + ' a testa: ognuno ne riceve <b>' + w.ridotto.a + '</b>. Se vuoi arrivare a ' + w.ridotto.da + ', <button class="btn sec" style="min-height:32px;padding:0 10px;font-size:14px" onclick="tornaAlMassimo()">torna a ' + w.ridotto.da + ' a testa</button> e aggiungi i termini mancanti scritti da te.</div>' : '') +
    (w.tipo === 'attivita' && w.aree && w.aree.length && w.aree.every(function (a) { return (a.fonte || 'mia') === 'mia'; }) ? '<p style="margin:0">Scrivi o incolla i termini di ogni area, uno per riga: <i>termine | definizione corretta</i> (va bene anche copiare due colonne da Excel). Servono esattamente i termini indicati per ogni area; ogni area ne ha almeno 8.</p>' :
    '<p style="margin:0">Termini nuovi proposti per area, già controllati: nessuno è uguale o simile a quelli dell\'edizione in corso, del 2026/27 e delle edizioni in archivio. Puoi sostituirli uno per uno, toglierli o aggiungere termini tuoi.</p>');
  wzAreeN().forEach(function (n) {
    var mie = w.tipo === 'attivita' && (w.aree && w.aree[0] && w.aree[0].fonte !== undefined ? wzAreaMia(n) : (w.areeMie && !w.pacchetto));
    var a = wzArea(n) || { it: 'Area ' + n, colore: '#15212B' }, lista = w.termini[n], serve = w.fab[n];
    if (!serve) return;
    if (lista.length !== serve) ok = false;
    h += '<section class="stack" style="gap:6px;border-left:6px solid ' + esc(a.colore) + ';padding-left:12px"><div class="row" style="justify-content:space-between"><h3 style="margin:0;font-size:18px">' + n + '. ' + esc(a.it) + '</h3>' +
      '<b style="color:' + (lista.length === serve ? 'var(--ok)' : 'var(--err)') + '">' + lista.length + ' / ' + serve + '</b></div>' +
      '<ol style="margin:0;padding-left:22px" class="stack">' + lista.map(function (x, k) {
        return '<li style="margin:0"><b>' + esc(x.t) + '</b>' + (x.o === 'mio' ? ' <span class="chip s-inviata">tuo</span>' : '') + (x.avviso ? ' <span class="chip s-correggere" title="' + esc(x.avviso) + '">simile a un termine già usato</span>' : '') + '<br><span style="font-size:15px">' + esc(x.d) + '</span>' +
          '<div class="row" style="gap:6px;margin-top:4px">' + (x.o === 'banca' ? '<button class="btn sec" style="min-height:32px;padding:0 10px;font-size:14px" onclick="wzSostituisci(\'' + n + '\',' + k + ',this)">Sostituisci</button>' : '') +
          '<button class="btn sec" style="min-height:32px;padding:0 10px;font-size:14px" onclick="wzTogli(\'' + n + '\',' + k + ')">Togli</button></div></li>';
      }).join('') + '</ol>' +
      (lista.length < serve ? '<div class="note warn" style="margin:0">Mancano ' + (serve - lista.length) + ' termini.' + (mie ? '' : ' <button class="btn sec" style="min-height:32px;padding:0 10px;font-size:14px" onclick="wzAltri(\'' + n + '\',this)">Proponi altri dalla banca</button>') + '</div>' : '') +
      (lista.length > serve ? '<div class="note warn" style="margin:0">Ce ne sono ' + (lista.length - serve) + ' in più: togline qualcuno.</div>' : '') +
      '<details' + (mie && lista.length < serve ? ' open' : '') + '><summary style="cursor:pointer;font-weight:700">Aggiungi termini tuoi</summary><div class="stack" style="gap:6px;margin-top:6px"><label for="wzX' + n + '">Uno per riga: <i>termine | definizione corretta</i></label>' +
      '<textarea id="wzX' + n + '" rows="4" style="width:100%;font:inherit;padding:10px;border:2px solid var(--line);border-radius:10px" placeholder="Ponte su impianti | Protesi fissa che poggia su due o più impianti."></textarea>' +
      '<div><button class="btn sec" style="min-height:36px" onclick="wzMiei(\'' + n + '\',this)">Controlla e aggiungi</button></div></div></details></section>';
  });
  return h + '<div class="row" style="justify-content:space-between"><button class="btn sec" onclick="wzVai(-1)">Indietro</button><button class="btn" onclick="wzVai(1)"' + (ok ? '' : ' disabled') + '>Avanti: riepilogo</button></div>' +
    (ok ? '' : '<p class="muted" style="margin:0;text-align:right;font-size:14px">Per andare avanti ogni area deve avere esattamente i termini che servono.</p>');
}
function wzcAggiungi() { leggiPasso1(); S.wz.colleghi.push({ nome: '', codice: null, permessi: { revisione: true } }); disegnaWizard(); }
function wzcTogli(i) { leggiPasso1(); S.wz.colleghi.splice(i, 1); disegnaWizard(); }
function adattaMassimo() {
  var w = S.wz, max = Math.max.apply(null, w.classi.map(function (c) { return c.max; }));
  var regge = function (t) { var cl = w.classi.map(function (c) { return Object.assign({}, c, { tpa: Math.min(c.max, t) }); }); var f = fabbisognoClient(cl); return wzAreeN().every(function (n) { return f[n] <= w.disp[n]; }) ? cl : null; };
  for (var t = max - 1; t >= 4; t--) {
    var cl = regge(t);
    if (cl) {
      w.classi.forEach(function (c, i) { c.tpa = cl[i].tpa; });
      w.fab = fabbisognoClient(w.classi);
      wzAreeN().forEach(function (n) { w.termini[n] = w.termini[n].slice(0, w.fab[n]); });
      w.ridotto = { da: max, a: t };
      return;
    }
  }
}
function tornaAlMassimo() {
  var w = S.wz; w.classi.forEach(function (c) { c.tpa = c.max; }); w.fab = fabbisognoClient(w.classi); w.ridotto = null; disegnaWizard();
}
function escludiWz() { var w = S.wz, e = w.scartati.slice(); wzAreeN().forEach(function (n) { w.termini[n].forEach(function (x) { e.push(x.t); }); }); return e; }
function wzSostituisci(n, k, btn) {
  var w = S.wz, vecchio = w.termini[n][k];
  btn.disabled = true;
  var ric = {}; ric[n] = 1;
  api('generatermini', { richiesta: ric, escludi: escludiWz(), pacchetto: S.wz.pacchetto || undefined, fonti: wzFonti(), seme: Math.floor(Math.random() * 1e9) }).then(function (x) {
    if (!x.aree[n].length) { btn.disabled = false; toast('La banca non ha altri termini liberi per quest\'area: aggiungine uno tuo.', true); return; }
    w.scartati.push(vecchio.t); w.termini[n][k] = { t: x.aree[n][0][0], d: x.aree[n][0][1], o: 'banca' }; disegnaWizard();
  }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}
function wzTogli(n, k) { var x = S.wz.termini[n].splice(k, 1)[0]; if (x && x.o === 'banca') S.wz.scartati.push(x.t); disegnaWizard(); }
function wzAltri(n, btn) {
  var w = S.wz, ric = {}; ric[n] = w.fab[n] - w.termini[n].length;
  btn.disabled = true;
  api('generatermini', { richiesta: ric, escludi: escludiWz(), pacchetto: S.wz.pacchetto || undefined, fonti: wzFonti(), seme: Math.floor(Math.random() * 1e9) }).then(function (x) {
    x.aree[n].forEach(function (y) { w.termini[n].push({ t: y[0], d: y[1], o: 'banca' }); });
    if (x.mancano[n]) toast('La banca non ha abbastanza termini liberi in quest\'area: ne mancano ' + x.mancano[n] + ', aggiungili tu.', true);
    disegnaWizard();
  }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}
function wzMiei(n, btn) {
  var righe = String($('wzX' + n).value || '').split(/\n+/).map(function (r) { return r.trim(); }).filter(Boolean);
  if (!righe.length) { toast('Scrivi almeno un termine: «termine | definizione».', true); return; }
  // «termine | definizione» oppure due colonne copiate da Excel (separate da tabulazione)
  var voci = righe.map(function (r) { var tab = r.indexOf('\t') >= 0, p = tab ? r.split('\t') : r.split('|'); return { area: n, termine: (p[0] || '').trim(), def: p.slice(1).join(tab ? ' ' : '|').trim() }; });
  // controllo anche contro i termini già in lista
  var w = S.wz, tutti = []; wzAreeN().forEach(function (m) { w.termini[m].forEach(function (x) { tutti.push({ area: m, termine: x.t, def: x.d }); }); });
  btn.disabled = true;
  api('verificatermini', { termini: tutti.concat(voci) }).then(function (x) {
    btn.disabled = false;
    var esiti = x.esiti.slice(tutti.length), problemi = esiti.filter(function (e) { return e.problema; });
    if (problemi.length) { toast('«' + (problemi[0].termine || '(vuoto)') + '»: ' + problemi[0].problema, true); return; }
    var simili = esiti.filter(function (e) { return e.simile; });
    var aggiungi = function () { esiti.forEach(function (e) { w.termini[n].push({ t: e.termine, d: e.def, o: 'mio', avviso: e.simile ? 'Simile a «' + e.simile.termine + '» (' + e.simile.dove + ')' : '' }); }); disegnaWizard(); };
    var nelleStesse = simili.filter(function (e) { return e.simile.dove === 'questo elenco' || (w.tipo === 'classe' && e.simile.dove === 'edizione in corso'); });
    if (nelleStesse.length) { toast('«' + nelleStesse[0].termine + '» è troppo simile a «' + nelleStesse[0].simile.termine + '», che finirebbe sullo stesso cartellone: cambialo.', true); return; }
    if (!simili.length) return aggiungi();
    finestra('Termini simili a quelli già usati', '<ul style="margin:0;padding-left:20px">' + simili.map(function (e) { return '<li><b>' + esc(e.termine) + '</b> somiglia a <b>' + esc(e.simile.termine) + '</b> (' + esc(e.simile.dove) + ', ' + esc(e.simile.motivo) + ')</li>'; }).join('') + '</ul>' +
      '<p style="margin:0">Lo scopo è non ripetere termini già fatti. Vuoi aggiungerli lo stesso?</p>', [{ t: 'Aggiungili lo stesso', f: aggiungi }]);
  }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}
function passo3Html() {
  var w = S.wz, tot = 0; wzAreeN().forEach(function (n) { tot += w.termini[n].length; });
  var righe = w.classi.map(function (c) {
    var ripresi = c.alunni.filter(function (a) { return a.riprendi; }).length;
    return '<tr><td><b>' + esc(c.nome) + '</b></td><td class="n">' + c.alunni.length + (ripresi ? '<br><span class="muted" style="font-size:13px">' + ripresi + ' ripresi</span>' : '') + '</td><td class="n">' + c.tpa + (c.max && c.max !== c.tpa ? '<br><span class="muted" style="font-size:13px">massimo ' + c.max + '</span>' : '') + '</td><td>' + (c.modo === 'gruppi' ? wzAreeN().length + ' gruppi, uno per area' : 'tutte le aree') + '</td>' +
      '<td>' + (c.partenza ? esc(oraIt(new Date(c.partenza).toISOString())) : '<span class="muted">da fissare</span>') + '</td><td>' + esc(oraIt(new Date(c.scadenza).toISOString())) + '</td></tr>';
  }).join('');
  var avvisi = [];
  if (w.tipo === 'edizione' && S.d.admin.archiviata !== S.d.admin.impostazioni.edizione.id) avvisi.push('L\'edizione in corso (' + S.d.admin.impostazioni.edizione.nome + ') verrà chiusa agli alunni e archiviata: resta consultabile nell\'archivio e nella pagina pubblica.');
  if (w.tipo === 'attivita') {
    avvisi.push('L\'attività parte in parallelo: quelle in corso (' + (S.d.spazi || []).map(function (x) { return x.nome; }).join(', ') + ') non cambiano.');
    avvisi.push('Gli alunni ricevono codici nuovi, diversi da tutti quelli già in uso: con il codice entrano da soli nella loro attività, anche nella pagina del quiz.');
  }
  else if (w.tipo === 'edizione') avvisi.push('L\'app passa alla nuova edizione: gli alunni dell\'edizione archiviata non ripresi non potranno più entrare (i loro dati restano nell\'archivio). Il tuo codice docente resta lo stesso.');
  else avvisi.push('Le definizioni della nuova classe vanno sugli stessi cartelloni di questa attività. Le domande già assegnate alle altre classi non cambiano.');
  avvisi.push('Dopo la creazione trovi i codici e le schede con QR nel pagina «Codici e schede QR».');
  return '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Classe</th><th style="text-align:right">Alunni</th><th style="text-align:right">Termini a testa</th><th>Distribuzione</th><th>Partenza</th><th>Scadenza</th></tr></thead><tbody>' + righe + '</tbody></table></div>' +
    '<p style="margin:0">Termini nuovi: <b>' + tot + '</b> (' + wzAreeN().filter(function (n) { return w.fab[n]; }).map(function (n) { return 'area ' + n + ': ' + w.termini[n].length; }).join(', ') + ').' +
    (w.tipo === 'edizione' ? ' Edizione: <b>' + esc(w.nome) + '</b>, a.s. ' + esc(w.as) + '. Colleghi: ' + (w.colleghi.length ? w.colleghi.map(function (c) { return esc(c.nome) + ' (' + FACOLTA.filter(function (f) { return c.permessi[f[0]]; }).map(function (f) { return f[1].toLowerCase(); }).join(', ') + ')'; }).join('; ') : 'nessuno') + '. Penalità: proposta ' + w.proposta + ' (' + (w.proposta === 'A' ? '−0,25' : '−0,50') + ' per errore). Termini ricevuti: ' + w.giorniIt + ' giorni. Termini degli esclusi: ' + (w.riassegnazione === 'manuale' ? 'decidi tu.' : 'in automatico, a sorte.') : '') + '</p>' +
    (w.tipo === 'attivita' ? riepilogoRegoleWz() : '') +
    avvisi.map(function (a) { return '<p class="note" style="margin:0">' + esc(a) + '</p>'; }).join('') +
    (w.tipo === 'attivita' ? '<fieldset class="ops" style="gap:8px"><legend style="font-weight:700;font-size:16px;margin-bottom:6px">Quando la creo</legend>' +
      [['bozza', '<b>Resta in preparazione (stand-by)</b>: controlli e sistemi tutto, stampi codici e schede; gli alunni non possono entrare e l\'attività non compare nella pagina pubblica. Quando sei pronto premi <b>«Manda LIVE»</b>.'], ['live', '<b>Va subito LIVE</b>: gli alunni entrano con il loro codice dalla partenza che hai fissato.']].map(function (x) { var on = (w.live ? 'live' : 'bozza') === x[0]; return '<label class="op' + (on ? ' on' : '') + '"><input type="radio" name="wzLive" value="' + x[0] + '"' + (on ? ' checked' : '') + ' onchange="S.wz.live=this.value===\'live\';segna(this);$(\'wzCreaBtn\').textContent=S.wz.live?\'Crea e manda LIVE\':\'Crea in preparazione\'"><span>' + x[1] + '</span></label>'; }).join('') + '</fieldset>' : '') +
    '<div class="row" style="justify-content:space-between"><button class="btn sec" onclick="wzVai(-1)">Indietro</button><button class="btn ok" id="wzCreaBtn" onclick="wzCrea(this)">' + (w.tipo === 'edizione' ? 'Crea la nuova edizione' : w.tipo === 'attivita' ? (w.live ? 'Crea e manda LIVE' : 'Crea in preparazione') : 'Aggiungi la classe') + '</button></div>';
}
function riepilogoRegoleWz() {
  var R = S.wz.regole, w = S.wz, oMax = Math.round((R.orale.base + R.orale.passo * R.orale.domande) * 1000) / 1000, oEx = Math.round((R.orale.base + R.orale.passoEsclusi * R.orale.domande) * 1000) / 1000;
  return '<div class="stack" style="gap:4px"><b>Attività: ' + esc(w.nome) + ' · a.s. ' + esc(w.as) + '</b>' +
    (w.tipo === 'attivita' && w.conc ? '<span>Attività per <b>' + esc(w.conc.docente) + '</b>' + (w.conc.materia ? ' (' + esc(w.conc.materia) + ')' : '') + ' · <i>Per gentile concessione del Prof. Danilo Cerrato</i></span>' : '') +
    '<span>Cartelloni: ' + (w.areeMie ? w.aree.map(function (a, i) { return (a.numero || (i + 1)) + '. ' + esc(a.it) + (a.motto ? ' («' + esc(a.motto) + '»)' : ''); }).join(' · ') : 'le 4 aree del laboratorio') + '</span>' +
    '<span>Scritto: da ' + fv(R.scritto.votoMax) + ', −' + fv(R.scritto.penalita) + ' per errore, minimo ' + fv(R.scritto.votoMin) + '; mancata consegna ' + fv(R.scritto.votoEsclusione) + '.</span>' +
    '<span>Quiz: ' + R.quiz.secondi + ' secondi, ' + R.quiz.opzioni + ' definizioni, −' + R.quiz.passo + ' termini a ogni errore.</span>' +
    '<span>Interrogazione: ' + R.orale.domande + ' termini, ' + fv(R.orale.base) + ' + ' + fv(R.orale.passo) + ' per punto (massimo ' + fv(oMax) + '; senza scritto ' + fv(R.orale.passoEsclusi) + ' per punto, massimo ' + fv(oEx) + ').</span>' +
    '<span>Voto finale: ' + (R.finale.pesoScritto === 50 ? 'media tra scritto e orale' : 'scritto ' + R.finale.pesoScritto + ' %, orale ' + (100 - R.finale.pesoScritto) + ' %') + '.</span></div>';
}
function wzCrea(btn) {
  var w = S.wz;
  var termini = {}; wzAreeN().forEach(function (n) { termini[n] = w.termini[n].map(function (x) { return [x.t, x.d]; }); });
  var classi = w.classi.map(function (c) { return { nome: c.nome, tpa: c.tpa, modo: c.modo, partenza: c.partenza ? new Date(c.partenza).toISOString() : null, scadenza: new Date(c.scadenza).toISOString(), alunni: c.alunni }; });
  btn.disabled = true; btn.textContent = 'Creazione in corso…';
  if (w.tipo === 'attivita') {
    var aree = w.areeMie ? w.aree.map(function (a) { return { it: String(a.it).trim(), colore: a.colore, numero: String(a.numero || '').trim(), motto: String(a.motto || '').trim() }; }) : null;
    api('nuovaattivita', { nome: w.nome, as: w.as, classi: classi, termini: termini, aree: aree, regole: w.regole, riassegnazione: w.riassegnazione, giorniIt: w.giorniIt, live: !!w.live, concessione: w.tipo === 'attivita' && w.conc ? w.conc : undefined }).then(function (x) {
      clearTimeout(_bozzaT); api('salvabozzawz', { dati: null }).catch(function () {});
      chiudiWizard(); toast('Attività creata ' + (x.bozza ? 'in preparazione' : 'e LIVE') + ': ' + x.alunni + ' alunni, ' + x.termini + ' termini' + (x.titolare ? '. Codice di ' + x.titolare.nome + ': ' + x.titolare.codice + ' (lo trovi in Impostazioni)' : '')); cambiaAttivita(x.id);
    }).catch(function (e) { btn.disabled = false; btn.textContent = w.live ? 'Crea e manda LIVE' : 'Crea in preparazione'; toast(errMsg(e), true); });
    return;
  }
  var p = w.tipo === 'edizione' ? api('nuovaedizione', { nome: w.nome, as: w.as, classi: classi, termini: termini, riassegnazione: w.riassegnazione, proposta: w.proposta, giorniIt: w.giorniIt, colleghi: w.colleghi.filter(function (c) { return String(c.nome).trim(); }) }) : api('aggiungiclasse', { classe: classi[0], termini: termini });
  p.then(function (x) {
    chiudiWizard();
    S.filtro.classe = 'tutte';
    return ricarica(w.tipo === 'edizione' ? 'Nuova edizione creata: ' + x.alunni + ' alunni, ' + x.termini + ' termini' : 'Classe ' + x.classe + ' aggiunta: ' + x.alunni + ' alunni, ' + x.termini + ' termini');
  }).catch(function (e) { btn.disabled = false; btn.textContent = w.tipo === 'edizione' ? 'Crea la nuova edizione' : 'Aggiungi la classe'; toast(errMsg(e), true); });
}

/* ---------- cartelloni 70×100 per la stampa, generati dai dati dell'edizione ---------- */
function stampaCartelloni(quali, abbondanza, lingua) {
  var bil = lingua === 'iten';
  var aree = quali === 'tutti' ? S.d.aree : S.d.aree.filter(function (a) { return String(a.n) === String(quali); });
  var mm = definizioniMancanti(aree);
  var w = window.open('', '_blank');
  if (!w) { toast('Consenti le finestre popup per creare il PDF', true); return; }
  w.document.write('<p style="font:18px Arial,sans-serif;padding:24px">Preparo ' + (aree.length > 1 ? 'i cartelloni' : 'il cartellone') + '…</p>');
  var AB = abbondanza ? 3 : 0, W = 700 + 2 * AB, H = 1000 + 2 * AB, as = (S.d.config.edizione || {}).as;
  // si impaginano qui (stessi caratteri) per calcolare la dimensione del testo, poi si passano alla finestra di stampa
  var scatole = aree.map(function (a) {
    var b = document.createElement('div'); b.style.cssText = 'position:absolute;left:-30000px;top:0;width:700mm';
    b.innerHTML = Poster.alfa(a, S.d.termini.filter(function (t) { return t.area == a.n; }), S.d.alunni, { nAree: S.d.aree.length, areeMie: !!S.d.areeMie, soloApprovate: true, qr: urlCartellone(), as: as, en: bil });
    document.body.appendChild(b); return b;
  });
  caratteriPronti().then(function () {
    var pieni = [];
    var pagine = scatole.map(function (b, i) {
      Poster.adatta(b);
      var f = b.querySelector('.pa-foglio');
      if (f.getAttribute('data-pieno') === '1') pieni.push(aree[i].n);
      var sfondo = getComputedStyle(b.querySelector('.pa-testata')).backgroundImage;
      var html = '<div class="vp"><section class="pg">' + (AB ? '<div style="position:absolute;left:0;right:0;top:0;height:' + (AB + 172) + 'mm;background:' + sfondo + '"></div>' : '') +
        '<div style="position:absolute;left:' + AB + 'mm;top:' + AB + 'mm">' + f.outerHTML + '</div></section></div>';
      b.remove(); return html;
    });
    // la pagina di stampa si carica come documento nuovo (blob), così i caratteri si caricano e si misurano in modo affidabile
    var doc = ('<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Cartelloni Glossario ' + esc(as || '') + (bil ? ' (italiano e inglese)' : ' (italiano)') + (AB ? ' – abbondanza 3 mm' : '') + '</title>' +
      '<style>' + cssFonti(location.origin) + '</style>' +
      '<style id="formato">@page{size:' + W + 'mm ' + H + 'mm;margin:0}</style><style>html,body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg{position:relative;width:' + W + 'mm;height:' + H + 'mm;overflow:hidden;background:#FBFAF7;break-after:page}.vp:last-of-type .pg{break-after:auto}.barra,.nota,.manca{display:none}' +
      // formato «A4 in scala» (Safari non accetta pagine 70×100): ogni cartellone intero su un A4, in vettoriale, da ingrandire in tipografia
      '@media print{body.a4 .vp{position:relative;width:210mm;height:296mm;overflow:hidden;contain:strict;background:#FBFAF7;break-after:page}body.a4 .vp:last-of-type{break-after:auto}body.a4 .pg{position:absolute;left:' + ((210 - W * 296 / H) / 2).toFixed(3) + 'mm;top:0;transform:scale(' + (296 / H).toFixed(5) + ');transform-origin:0 0;break-after:auto}}' +
      // a schermo: stessa identica impaginazione della stampa, solo rimpicciolita (scala, non zoom: il testo non viene reimpaginato)
      '@media screen{body{background:#C9D2DA;padding:22mm 10mm 10mm}body:not(.vista) .vp{visibility:hidden}.vp{width:' + (W * 0.3) + 'mm;height:' + (H * 0.3) + 'mm;margin:0 auto 10mm;box-shadow:0 2mm 8mm rgba(0,0,0,.25);overflow:hidden}.vp .pg{transform:scale(.3);transform-origin:0 0}' +
      '.barra{display:flex;position:fixed;left:0;right:0;top:0;z-index:9;background:#15212B;color:#fff;font:15px Arial,sans-serif;padding:10px 16px;gap:14px;align-items:center}.manca{display:block;max-width:210mm;margin:0 auto 6mm;background:#FBE6E4;color:#5A1410;border:2px solid #B3261E;border-radius:10px;font:15px/1.4 Arial,sans-serif;padding:10px 14px}.barra b{flex:1}.barra select{font:15px Arial,sans-serif;padding:7px;border-radius:8px;border:0}.nota{display:block;position:fixed;left:0;right:0;top:54px;z-index:9;background:#FFF3CD;color:#3B2F00;font:14px/1.4 Arial,sans-serif;padding:8px 16px}body:not(.a4) .nota{display:none}body.a4{padding-top:36mm}.barra button{font:700 15px Arial,sans-serif;border:0;border-radius:8px;padding:9px 16px;background:#fff;color:#15212B;cursor:pointer}}</style></head><body>' +
      (mm.manca ? '<div class="manca"><b>Attenzione: ' + (mm.manca === 1 ? 'manca 1 definizione approvata' : 'mancano ' + mm.manca + ' definizioni approvate') + ' su ' + mm.tot + '.</b> Questi termini escono con la sola scritta «Definizione a cura di…». ' +
        mm.per.filter(function (x) { return x.manca; }).map(function (x) { return 'Area ' + x.n + ': ' + x.manca; }).join(' · ') + '.</div>' : '') +
      '<div class="barra"><b>Cartelloni 70×100' + (bil ? ' · italiano e inglese' : ' · italiano') + ' · ' + aree.length + (aree.length > 1 ? ' pagine' : ' pagina') + '</b><span>app ' + esc(VERSIONE) + '</span><select id="fmt" aria-label="Formato del PDF" onchange="formato(this.value)"><option value="vero">PDF 70×100 reale (Chrome, Edge)</option><option value="a4">PDF A4 in scala (Safari)</option></select><button onclick="window.print()">Stampa / Salva come PDF</button></div>' +
      '<div class="nota"><b>Formato A4 in scala.</b> Safari non crea pagine 70×100: ogni cartellone esce intero su un foglio A4, in vettoriale. In tipografia si ingrandisce a 70×100 senza perdita di qualità. Nella finestra di stampa scegli il foglio A4 e togli «Stampa intestazioni e piè di pagina». Per il file già in 70×100 apri l\'app con Chrome o Edge.</div>' +
      '<scr' + 'ipt>function formato(v){document.body.classList.toggle("a4",v==="a4");document.getElementById("formato").textContent=v==="a4"?"@page{size:210mm 297mm;margin:0}":"@page{size:' + W + 'mm ' + H + 'mm;margin:0}";document.getElementById("fmt").value=v}' +
      'var ua=navigator.userAgent;if(/Safari/.test(ua)&&!/Chrome|Chromium|Edg|OPR|CriOS/.test(ua))formato("a4");</scr' + 'ipt>' + pagine.join('') +
      '<scr' + 'ipt>var adatta=' + Poster.adatta.toString() + ';</scr' + 'ipt>' +
      // nella finestra di stampa si riadatta con i caratteri caricati lì, poi si stampa
      scriptStampa('[].forEach.call(document.querySelectorAll(".pa-foglio"),function(f){adatta(f)});document.body.classList.add("vista");document.body.setAttribute("data-pronto","1");setTimeout(function(){window.print()},400)') + '</body></html>');
    var url = URL.createObjectURL(new Blob([doc], { type: 'text/html' }));
    w.location.href = url; setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
    if (pieni.length) toast('Cartellone ' + pieni.join(', ') + ': troppi termini per il formato 70×100, gli ultimi non entrano.', true);
  });
}

/* ---------- termini e definizioni in inglese per i cartelloni (pagina #inglese) ---------- */
function apriTraduzioni() {
  if (location.hash !== '#inglese') { location.hash = 'inglese'; return; }
  S.tr = { area: String(S.poster || 1), dati: null, cambiate: {} };
  $('app').innerHTML = testata('Termini e definizioni in inglese') + '<main class="wrap stack"><section class="card"><p style="margin:0">Carico i termini…</p></section></main>';
  api('traduzioni', {}).then(function (x) { if (!S.tr) return; S.tr.dati = x.aree; disegnaTraduzioni(); window.scrollTo(0, 0); })
    .catch(function (e) { toast(errMsg(e), true); chiudiTraduzioni(); });
}
function chiudiTraduzioni(ricaricare) {
  S.tr = null; S.pag = 'cartelloni'; ricordaPag('cartelloni');
  if (location.hash === '#inglese') history.replaceState(null, '', location.pathname + location.search);
  if (ricaricare) return ricarica();
  vistaDocente(); var p = $('pbox'); if (p) p.scrollIntoView({ block: 'center' });
}
window.addEventListener('hashchange', function () {
  if (!S.d || !S.d.utente || RO() || !PUO('documenti')) return;
  if (location.hash === '#inglese' && !S.tr) apriTraduzioni();
  else if (location.hash !== '#inglese' && S.tr) { S.tr = null; vistaDocente(); }
});
function disegnaTraduzioni() {
  var T = S.tr, A = T.dati.filter(function (a) { return String(a.n) === T.area; })[0] || T.dati[0];
  var conta = function (a) { var app = a.voci.filter(function (v) { return v.approvata; }); return { app: app.length, ok: app.filter(function (v) { return v.en && v.defEn; }).length, tot: a.voci.length, en: a.voci.filter(function (v) { return v.en; }).length }; };
  var schede = T.dati.map(function (a) { var c = conta(a), z = area(a.n) || {}; return '<button class="btn' + (String(a.n) === T.area ? '' : ' sec') + '" style="min-height:40px' + (String(a.n) === T.area ? ';background:' + esc(z.colore) + ';border-color:' + esc(z.colore) : '') + '" onclick="trArea(\'' + a.n + '\')">' + a.n + '. ' + esc(a.it) + ' <span style="font-weight:400;opacity:.85">' + c.ok + '/' + c.app + '</span></button>'; }).join('');
  var c = conta(A);
  var righe = A.voci.map(function (v, i) {
    var cam = T.cambiate[A.n + ':' + v.id] || {};
    var en = cam.en != null ? cam.en : v.en, de = cam.defEn != null ? cam.defEn : v.defEn;
    var stato = !en || (v.approvata && !de) ? '<span class="chip s-correggere">da completare</span>' : v.approvata ? '<span class="chip s-approvata">approvata</span>' : '<span class="chip s-vuota">non ancora approvata</span>';
    return '<div class="stack" style="gap:6px;border-top:1px solid var(--line);padding-top:12px">' +
      '<div class="row" style="justify-content:space-between"><b style="font-size:17px">' + esc(v.it) + '</b>' + stato + '</div>' +
      '<div class="grid2"><div><label for="trE' + i + '">Termine in inglese</label><input id="trE' + i + '" type="text" maxlength="100" value="' + esc(en) + '" oninput="trCambia(\'' + A.n + '\',\'' + v.id + '\',\'en\',this.value)"></div>' +
      '<div class="muted" style="font-size:14px;align-self:end">' + esc(v.alunno) + '</div></div>' +
      '<div style="font-size:15px"><span class="muted">' + (v.approvata ? 'Definizione approvata:' : 'Definizione corretta (da approvare):') + '</span> ' + esc(v.defIt) + '</div>' +
      '<div><label for="trD' + i + '">Definizione in inglese</label><textarea id="trD' + i + '" rows="2" maxlength="400" style="width:100%;font:inherit;padding:10px;border:2px solid var(--line);border-radius:10px" oninput="trCambia(\'' + A.n + '\',\'' + v.id + '\',\'defEn\',this.value)">' + esc(de) + '</textarea></div></div>';
  }).join('');
  var n = Object.keys(T.cambiate).length;
  $('app').innerHTML = testata('Termini e definizioni in inglese') + '<main class="wrap stack">' +
    '<section class="card stack"><div class="row" style="justify-content:space-between"><h1 class="disp" style="margin:0;font-size:26px">Termini e definizioni in inglese</h1><button class="btn sec" onclick="trEsci()">Torna ai cartelloni</button></div>' +
    '<p class="muted" style="margin:0">Per i cartelloni in italiano e inglese. Ogni termine e ogni definizione già data dagli studenti ha la sua versione in <b>inglese tecnico</b>, già pronta: controllala e, se vuoi, correggila. I termini scritti da te in una nuova edizione vanno tradotti qui. L\'app degli studenti non cambia.</p>' +
    '<div class="row" style="gap:6px">' + schede + '</div>' +
    '<p style="margin:0">Area ' + A.n + ': <b>' + c.ok + ' su ' + c.app + '</b> definizioni approvate con l\'inglese · ' + c.en + ' termini su ' + c.tot + ' con il nome in inglese.</p>' +
    '<div class="row"><button class="btn ok" id="trSalva" onclick="trSalva(this)"' + (n ? '' : ' disabled') + '>Salva le modifiche' + (n ? ' (' + n + ')' : '') + '</button></div></section>' +
    '<section class="card stack">' + righe + '</section></main>';
}
function trArea(n) { S.tr.area = String(n); disegnaTraduzioni(); window.scrollTo(0, 0); }
function trCambia(area, id, campo, val) {
  var k = area + ':' + id, c = S.tr.cambiate[k] = S.tr.cambiate[k] || {}; c[campo] = val;
  var b = $('trSalva'); if (b) { b.disabled = false; b.textContent = 'Salva le modifiche (' + Object.keys(S.tr.cambiate).length + ')'; }
}
function trVoci() {
  var out = [];
  Object.keys(S.tr.cambiate).forEach(function (k) {
    var p = k.split(':'), a = S.tr.dati.filter(function (x) { return String(x.n) === p[0]; })[0], v = a.voci.filter(function (x) { return x.id === p[1]; })[0], c = S.tr.cambiate[k];
    out.push({ area: a.n, k: v.k, idxDef: v.idxDef, en: c.en != null ? c.en : v.en, defEn: c.defEn != null ? c.defEn : v.defEn });
  });
  return out;
}
function trSalva(btn) {
  var voci = trVoci(); if (!voci.length) return;
  btn.disabled = true; btn.textContent = 'Salvo…';
  api('salvatraduzioni', { voci: voci }).then(function () {
    voci.forEach(function (v) { S.tr.dati.forEach(function (a) { if (a.n != v.area) return; a.voci.forEach(function (x) { if (x.k === v.k) x.en = v.en; if (x.idxDef === v.idxDef) x.defEn = v.defEn; }); }); });
    S.tr.cambiate = {}; S.tr.salvato = true; disegnaTraduzioni(); toast('Traduzioni salvate');
  }).catch(function (e) { btn.disabled = false; btn.textContent = 'Salva le modifiche'; toast(errMsg(e), true); });
}
function trEsci() {
  var esci = function () { var s = S.tr && S.tr.salvato; chiudiTraduzioni(s); };
  if (Object.keys(S.tr.cambiate).length) finestra('Modifiche non salvate', '<p style="margin:0">Hai modifiche non salvate alle traduzioni.</p>', [{ t: 'Esci senza salvare', warn: true, f: esci }]);
  else esci();
}

/* ---------- colleghi docenti e loro facoltà ---------- */
var FACOLTA = [['revisione', 'Rivedere le risposte', 'approvare, rimandare, commentare'], ['voti', 'Voti', 'inserire o cambiare il voto finale'], ['studenti', 'Studenti', 'proroghe, riammissioni, passaggio dei termini'], ['documenti', 'Documenti', 'report, Word, presentazione, cartelloni, inglese'], ['codici', 'Codici e schede QR', 'degli alunni']];
function editorColleghi(prefisso, elenco) {
  return '<div class="stack" style="gap:10px">' + elenco.map(function (c, i) {
    return '<div class="stack" style="gap:8px;border:2px solid var(--line);border-radius:12px;padding:12px">' +
      '<div class="grid2"><div><label for="' + prefisso + 'N' + i + '">Nome del collega</label><input id="' + prefisso + 'N' + i + '" type="text" maxlength="60" placeholder="prof.ssa Maria Rossi" value="' + esc(c.nome || '') + '"></div>' +
      '<div style="align-self:end">' + (c.codice ? 'Codice di accesso: <b class="disp" style="font-size:18px;letter-spacing:.08em">' + esc(c.codice) + '</b>' : '<span class="muted">Il codice di accesso si crea al salvataggio.</span>') + '</div></div>' +
      '<div class="row" style="gap:6px 16px">' + FACOLTA.map(function (f) { return '<label class="row" style="gap:6px;font-weight:400;cursor:pointer" title="' + esc(f[2]) + '"><input type="checkbox" data-c="' + i + '" data-f="' + f[0] + '" class="' + prefisso + 'F"' + (c.permessi && c.permessi[f[0]] ? ' checked' : '') + ' style="width:20px;height:20px"> <b>' + esc(f[1]) + '</b> <span class="muted" style="font-size:13px">(' + esc(f[2]) + ')</span></label>'; }).join('') + '</div>' +
      '<div><button class="btn sec" style="min-height:34px;padding:0 10px" onclick="' + prefisso + 'Togli(' + i + ')">Togli questo collega</button></div></div>';
  }).join('') + '<div><button class="btn sec" onclick="' + prefisso + 'Aggiungi()">+ Aggiungi un collega</button></div></div>';
}
function leggiColleghi(prefisso, elenco) {
  return elenco.map(function (c, i) {
    var p = {}; document.querySelectorAll('.' + prefisso + 'F[data-c="' + i + '"]').forEach(function (x) { p[x.getAttribute('data-f')] = x.checked; });
    return { nome: ($(prefisso + 'N' + i) || {}).value || '', codice: c.codice || null, permessi: p };
  });
}
function bloccoColleghi() {
  S.col = S.col || (S.d.admin.colleghi || []).map(function (c) { return { nome: c.nome, codice: c.codice, permessi: Object.assign({}, c.permessi) }; });
  return '<section class="card stack admin" id="colleghi"><div class="row" style="justify-content:space-between"><h2 style="margin:0;font-size:22px">Colleghi docenti</h2><span class="chip s-vuota">Solo prof. Cerrato</span></div>' +
    '<p class="muted" style="margin:0;font-size:15px">Aggiungi un collega e scegli cosa può fare: tutte le facoltà o solo alcune. Entra nell\'app con il suo codice, come te. Impostazioni, edizioni, chiusura e backup restano solo tuoi.</p>' +
    '<div id="colBox">' + editorColleghi('col', S.col) + '</div>' +
    '<div class="row"><button class="btn" onclick="salvaColleghi(this)">Salva i colleghi</button></div></section>';
}
function colAggiungi() { S.col = leggiColleghi('col', S.col); S.col.push({ nome: '', codice: null, permessi: { revisione: true } }); $('colBox').innerHTML = editorColleghi('col', S.col); }
function colTogli(i) { S.col = leggiColleghi('col', S.col); S.col.splice(i, 1); $('colBox').innerHTML = editorColleghi('col', S.col); }
function salvaColleghi(btn) {
  var el = leggiColleghi('col', S.col).filter(function (c) { return String(c.nome).trim(); });
  btn.disabled = true;
  api('colleghi', { colleghi: el }).then(function (x) { S.col = null; return ricarica(x.colleghi.length ? 'Colleghi salvati: comunica a ciascuno il suo codice' : 'Nessun collega: l\'app è solo tua'); })
    .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}

/* ---------- revisione dei cartelloni prima della stampa (pagina «Revisione cartelloni») ---------- */
function avviaRevCart() {
  if (S.rc && S.rc.dati) return disegnaRevCart();
  if (S.rc && S.rc.carico) return;
  S.rc = S.rc || { area: String(S.poster || 1), dati: null, cambiate: {}, filtro: 'tutti', cerca: '' };
  S.rc.carico = true;
  api('revisionecartelloni', {}).then(function (x) { if (!S.rc) return; S.rc.dati = x.aree; S.rc.en = x.inglese; S.rc.carico = false; disegnaRevCart(); })
    .catch(function (e) { if (S.rc) S.rc.carico = false; toast(errMsg(e), true); var b = $('rcCorpo'); if (b) b.innerHTML = '<p class="no" style="margin:0">' + esc(errMsg(e)) + '</p>'; });
}
function paginaRevCart() {
  return '<section class="card stack"><h2 style="margin:0;font-size:22px">Revisione cartelloni</h2>' +
    '<p class="muted" style="margin:0">Dopo l\'approvazione dello scritto controlli ogni definizione che va sul cartellone: <b>Conferma</b> se va bene così, oppure correggi <b>il termine</b> e <b>la definizione</b>' + (EN() ? ', in italiano e in inglese' : '') + ' e salva. ' +
    'La correzione vale subito ovunque: cartelloni, quiz, interrogazione, pagina pubblica (anche nella versione già online), glossario riservato e <b>Banca termini</b>. I voti non cambiano. Il testo originale resta salvato e puoi ripristinarlo quando vuoi.</p></section>' +
    '<div id="rcCorpo" class="stack"><section class="card"><p style="margin:0">Carico i termini…</p></section></div>';
}
function rcVal(v, campo) { var c = S.rc.cambiate[v.id]; return c && c[campo] != null ? c[campo] : v[campo]; }
function disegnaRevCart() {
  var R = S.rc, box = $('rcCorpo'); if (!box || !R.dati) return;
  var A = R.dati.filter(function (a) { return String(a.n) === R.area; })[0] || R.dati[0]; R.area = String(A.n);
  var EN2 = !!R.en, q = (R.cerca || '').toLowerCase();
  var schede = R.dati.map(function (a) {
    var sel = String(a.n) === R.area, cor = a.voci.filter(function (v) { return v.rev; }).length, mod = a.voci.filter(function (v) { return R.cambiate[v.id]; }).length;
    return '<button class="btn' + (sel ? '' : ' sec') + '" style="min-height:40px' + (sel ? ';background:' + esc(a.colore) + ';border-color:' + esc(a.colore) : '') + '" onclick="rcArea(\'' + a.n + '\')">' + a.n + '. ' + esc(a.it) +
      (cor ? ' <span style="font-weight:400;opacity:.85">· ' + cor + ' corretti</span>' : '') + (mod ? ' <span class="chip s-correggere" style="margin-left:4px">' + mod + ' da salvare</span>' : '') + '</button>';
  }).join('');
  var voci = A.voci.filter(function (v) {
    if (S.filtro.classe && S.filtro.classe !== 'tutte' && v.classe !== S.filtro.classe) return false;
    if (R.filtro === 'approvati' && !v.approvata) return false;
    if (R.filtro === 'corretti' && !v.rev) return false;
    if (R.filtro === 'darivedere' && !(v.approvata && !v.rev && !v.conf)) return false;
    if (R.filtro === 'confermati' && !v.conf) return false;
    if (R.filtro === 'mancanti' && v.approvata) return false;
    if (q && (v.it + ' ' + v.defIt + ' ' + v.alunno + ' ' + v.en).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  var app = A.voci.filter(function (v) { return v.approvata; }).length;
  var daRiv = A.voci.filter(function (v) { return v.approvata && !v.rev && !v.conf; }), daVis = voci.filter(function (v) { return v.approvata && !v.rev && !v.conf && !R.cambiate[v.id]; });
  var n = Object.keys(R.cambiate).length;
  var righe = voci.map(function (v) {
    var st = v.approvata ? '<span class="chip s-approvata">approvata</span>' : v.stato === 'inviata' ? '<span class="chip s-inviata">da approvare</span>' : v.stato === 'correggere' ? '<span class="chip s-correggere">da correggere</span>' : '<span class="chip s-vuota">senza risposta</span>';
    var rev = v.rev ? ' <span class="chip s-inviata" title="Corretto da ' + esc(v.rev.da) + '">corretto ' + esc(quando(v.rev.at)) + '</span>' : '';
    var mod = R.cambiate[v.id] ? ' <span class="chip s-correggere">non salvato</span>' : '';
    var conf = v.conf ? ' <span class="chip s-approvata" title="Confermato da ' + esc(v.conf.da) + '">confermato ' + esc(quando(v.conf.at)) + '</span>' : (v.approvata && !v.rev ? ' <span class="chip" style="background:#FFF4E5;color:#7A4B00">da rivedere</span>' : '');
    var area = function (id, campo, et, righe, max) {
      var val = rcVal(v, campo);
      return '<div><label for="' + id + '">' + et + '</label>' + (righe ? '<textarea id="' + id + '" rows="' + righe + '" maxlength="' + max + '" style="width:100%;font:inherit;padding:10px;border:2px solid var(--line);border-radius:10px" oninput="rcCambia(\'' + v.id + '\',\'' + campo + '\',this.value)">' + esc(val) + '</textarea>'
        : '<input id="' + id + '" type="text" maxlength="' + max + '" value="' + esc(val) + '" oninput="rcCambia(\'' + v.id + '\',\'' + campo + '\',this.value)">') + '</div>';
    };
    return '<div class="stack" style="gap:8px;border-top:1px solid var(--line);padding-top:14px" id="rc_' + v.id + '">' +
      '<div class="row" style="justify-content:space-between;gap:6px"><div><b class="disp" style="font-size:15px">N. ' + v.n + '</b> <span class="muted" style="font-size:14px">' + esc(v.alunno) + (CLASSI().length > 1 && v.classe ? ' · ' + esc(v.classe) : '') + '</span></div><div class="row" style="gap:4px">' + st + rev + conf + mod + '</div></div>' +
      '<div class="grid2">' + area('rcI' + v.id, 'it', 'Termine', 0, 80) + (EN2 ? area('rcE' + v.id, 'en', 'Termine in inglese', 0, 100) : '<div></div>') + '</div>' +
      area('rcD' + v.id, 'defIt', v.approvata ? 'Definizione data dall\'alunno' : 'Definizione corretta (non ancora approvata: sul cartellone non compare)', 3, 400) +
      (EN2 ? area('rcF' + v.id, 'defEn', 'Definizione in inglese', 2, 400) : '') +
      (v.orig ? '<div class="muted" style="font-size:13px">Originale: <b>' + esc(v.orig.it) + '</b> · ' + esc(v.orig.defIt) + '</div>' : '') +
      '<div class="row" style="gap:6px">' + (v.approvata && !R.cambiate[v.id] && !v.conf ? '<button class="btn ok" style="min-height:34px;padding:0 12px" onclick="rcConferma([\'' + v.id + '\'],this)">Conferma: va bene così</button>' : '') +
      (v.conf && !R.cambiate[v.id] ? '<button class="btn sec" style="min-height:34px;padding:0 10px" onclick="rcConferma([\'' + v.id + '\'],this,true)">Togli la conferma</button>' : '') +
      (R.cambiate[v.id] ? '<button class="btn sec" style="min-height:34px;padding:0 10px" onclick="rcAnnulla(\'' + v.id + '\')">Annulla le modifiche</button>' : '') +
      (v.orig && !R.cambiate[v.id] ? '<button class="btn sec" style="min-height:34px;padding:0 10px" onclick="rcRipristina(\'' + v.id + '\',this)">Ripristina l\'originale</button>' : '') + '</div></div>';
  }).join('');
  box.innerHTML = '<section class="card stack"><div class="row" style="gap:6px">' + schede + '</div>' +
    '<div class="grid4"><div><label for="rcFil">Mostra</label><select id="rcFil" onchange="S.rc.filtro=this.value;disegnaRevCart()">' +
    [['tutti', 'Tutti i termini'], ['darivedere', 'Approvati da rivedere (né confermati né corretti)'], ['approvati', 'Solo approvati (vanno in stampa)'], ['confermati', 'Confermati da te'], ['corretti', 'Già corretti da te'], ['mancanti', 'Non ancora approvati']].map(function (o) { return '<option value="' + o[0] + '"' + (R.filtro === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
    '<div><label for="rcQ">Cerca</label><input id="rcQ" type="text" autocomplete="off" value="' + esc(R.cerca || '') + '" placeholder="termine, parola, alunno" oninput="S.rc.cerca=this.value;clearTimeout(S.rc.tq);S.rc.tq=setTimeout(function(){disegnaRevCart();var e=$(\'rcQ\');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length);}},250)"></div></div>' +
    '<p style="margin:0">Cartellone ' + A.n + ' · ' + esc(A.it) + ': <b>' + app + ' su ' + A.voci.length + '</b> definizioni approvate (solo queste vanno in stampa) · ' + A.voci.filter(function (v) { return v.conf; }).length + ' confermate · ' + A.voci.filter(function (v) { return v.rev; }).length + ' corrette da te · <b>' + daRiv.length + ' da rivedere</b>.</p>' +
    (daVis.length > 1 ? '<div class="row"><button class="btn ok" onclick="rcConferma(' + esc(JSON.stringify(daVis.map(function (v) { return v.id; }))).replace(/"/g, '&quot;') + ',this)">Conferma tutte le ' + daVis.length + ' mostrate qui sotto</button></div>' : '') +
    '<div class="row"><button class="btn ok" id="rcSalva" onclick="rcSalva(this)"' + (n ? '' : ' disabled') + '>Salva le correzioni' + (n ? ' (' + n + ')' : '') + '</button><button class="btn sec" onclick="S.poster=' + Number(A.n) + ';vai(\'cartelloni\')">Vedi il cartellone</button></div></section>' +
    '<section class="card stack">' + (righe || '<p class="muted" style="margin:0">Nessun termine con questi filtri.</p>') + '</section>' +
    (n ? '<div class="row" style="position:sticky;bottom:12px;justify-content:flex-end"><button class="btn ok" onclick="rcSalva(this)">Salva le correzioni (' + n + ')</button></div>' : '');
}
function rcTrova(id) { var out = null; S.rc.dati.forEach(function (a) { a.voci.forEach(function (v) { if (v.id === id) out = v; }); }); return out; }
function rcArea(n) { S.rc.area = String(n); disegnaRevCart(); window.scrollTo(0, 0); }
function rcCambia(id, campo, val) {
  var v = rcTrova(id), c = S.rc.cambiate[id] = S.rc.cambiate[id] || {};
  c[campo] = val;
  // se torna tutto come prima non c'è niente da salvare
  if (['it', 'defIt', 'en', 'defEn'].every(function (k) { return c[k] == null || c[k].replace(/\s+/g, ' ').trim() === String(v[k] || ''); })) delete S.rc.cambiate[id];
  var n = Object.keys(S.rc.cambiate).length;
  [].forEach.call(document.querySelectorAll('#rcCorpo .btn.ok'), function (b) { b.disabled = !n; b.textContent = 'Salva le correzioni' + (n ? ' (' + n + ')' : ''); });
}
function rcConferma(ids, btn, annulla) {
  btn.disabled = true;
  api('confermarevisione', { ids: ids, annulla: !!annulla }).then(function (r) {
    return api('revisionecartelloni', {}).then(function (x) { S.rc.dati = x.aree; var y = window.scrollY; disegnaRevCart(); window.scrollTo(0, y);
      toast(annulla ? 'Conferma tolta' : r.confermate === 1 ? 'Confermata' : r.confermate + ' definizioni confermate'); });
  }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}
function rcAnnulla(id) { delete S.rc.cambiate[id]; disegnaRevCart(); }
function rcDopo(r, msg) {
  return api('revisionecartelloni', {}).then(function (x) { S.rc.dati = x.aree; return api('login'); }).then(function (d) { S.d = d; toast(msg); var y = window.scrollY; vistaDocente(); window.scrollTo(0, y); });
}
function rcSalva(btn) {
  var voci = Object.keys(S.rc.cambiate).map(function (id) { var v = rcTrova(id); return { id: id, it: rcVal(v, 'it'), defIt: rcVal(v, 'defIt'), en: rcVal(v, 'en'), defEn: rcVal(v, 'defEn') }; });
  if (!voci.length) return;
  btn.disabled = true; btn.textContent = 'Salvo…';
  api('salvarevisione', { voci: voci }).then(function (r) { S.rc.cambiate = {}; return rcDopo(r, (r.salvate === 1 ? 'Correzione salvata' : r.salvate + ' correzioni salvate') + ': cartelloni, quiz' + (r.pubblicate ? ', pagina pubblica' : '') + (r.banca && r.banca.length ? ' e Banca termini' : '') + ' aggiornati'); })
    .catch(function (e) { btn.disabled = false; btn.textContent = 'Salva le correzioni'; toast(errMsg(e), true); });
}
function rcRipristina(id, btn) {
  var v = rcTrova(id);
  finestra('Ripristinare l\'originale?', '<p style="margin:0">Torna il testo dell\'alunno:</p><p style="margin:0"><b>' + esc(v.orig.it) + '</b> · ' + esc(v.orig.defIt) + '</p>', [{ t: 'Ripristina', f: function () {
    btn.disabled = true;
    api('salvarevisione', { voci: [{ id: id }], ripristina: true }).then(function (r) { return rcDopo(r, 'Testo originale ripristinato'); })
      .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
  } }]);
}

/* ---------- scheda unica dello studente: tutto in un posto, con le azioni ---------- */
function linkScheda(r) { return '<button class="lnk" data-scheda="' + r.id + '" onclick="schedaStudente(\'' + r.id + '\')" title="Apri la scheda dello studente">' + esc(r.nome) + '</button>'; }
function schedaStudente(id) {
  var r = (S.d.panoramica || []).filter(function (x) { return x.id === id; })[0]; if (!r) return;
  chiudiFinestra(); var ex = extraSchedaStudente(id); // frecce prima/dopo, termini, tempo in app (organizza.js)
  var v = votiDi(id), q = quizDi(id), o = v.orale, cod = ((S.d.codiciAlunni || []).filter(function (a) { return a.id === id; })[0] || {}).codice;
  var adm = !RO(), riga = function (k, val, nota) { return '<div class="sk-r"><span>' + k + '</span><b>' + val + '</b>' + (nota ? '<small>' + nota + '</small>' : '') + '</div>'; };
  var chip = [];
  if (eBES(q)) chip.push('<span class="chip s-bozza">BES</span>');
  if (r.escluso) chip.push('<span class="chip s-correggere">Escluso dallo scritto</span>');
  if (r.proroga) chip.push('<span class="chip s-inviata">Proroga scritto al ' + esc(oraIt(r.proroga)) + '</span>');
  if (q.proroga) chip.push('<span class="chip s-inviata">Proroga quiz al ' + esc(oraIt(q.proroga)) + '</span>');
  if (q.sogliaPersonale != null || q.passoPersonale != null) chip.push('<span class="chip s-bozza">Regole personali nel quiz</span>');
  var h = ex.nav + '<div class="row" style="gap:6px">' + '<span class="chip s-vuota">' + esc(etich(r)) + '</span>' + chip.join('') + '</div>' +
    '<div class="sk-g">' +
      '<section><h4 class="sk-h f1">1 · Scritto</h4>' +
        riga('Voto dello scritto', r.escluso ? 'escluso' : fv(v.voto), v.manuale != null ? 'voto inserito da te (calcolato ' + fv(v.calcolato) + ')' : '') +
        riga('Risposte', r.inviate + ' inviate · ' + r.errate + ' errate', r.approvate + ' / ' + (r.termini * LINGUE().length) + ' approvate' + (r.daApprovare ? ' · ' + r.daApprovare + ' da rivedere' : '')) +
        riga('Scadenza', esc(oraIt(r.scadenza)), r.ereditati ? 'ha ricevuto ' + r.ereditati + ' termini' : '') + '</section>' +
      '<section><h4 class="sk-h f2">2 · Quiz</h4>' +
        riga('Stato', chipQuiz(q), q.scadenza ? 'scadenza ' + esc(oraIt(q.scadenza)) : '') +
        riga('Termini indovinati', q.indovinati + ' / ' + q.soglia + '<span class="sk-bar"><span style="width:' + pc(q.indovinati, q.soglia) + '%;background:' + statoQuizBreve(q).col + '"></span></span>', q.sessioni ? q.sessioni + (q.sessioni === 1 ? ' sessione' : ' sessioni') + ' · ' + tempoMs(q.ms) : 'nessuna sessione') +
        (q.superata ? riga('Fino al superamento', tempoMs(q.msFine), q.giorniSup + (q.giorniSup === 1 ? ' giorno' : ' giorni')) : '') +
        (q.dimezzate || (q.bes && q.bes.dimezza) ? riga('«Dimezza opzioni»', q.dimezzate ? q.dimezzate + (q.dimezzate === 1 ? ' volta' : ' volte') : 'mai usato', 'domande in cui ha tolto metà delle definizioni') : '') +
        (q.dispositivi > 1 || q.subentri || q.abbandoni ? riga('Segnali', (q.dispositivi || 0) + ' dispositivi', (q.subentri || 0) + ' cambi a quiz aperto' + (q.abbandoni ? ' · ' + q.abbandoni + ' domande abbandonate' : '')) : '') + '</section>' +
      '<section><h4 class="sk-h f3">3 · Orale</h4>' +
        (o ? riga('Voto orale', fv(o.voto) + (o.manuale ? ' (tuo)' : ''), fv(o.punti) + ' punti su ' + ((o.termini && o.termini.length) || RG().orale.domande) + ' · ' + esc(dataBreve(o.data))) :
          riga('Interrogazione', q.superata ? (q.piano ? esc(giornoIt(q.piano.data)) + (q.piano.ora ? ', ' + q.piano.ora + 'ª ora' : '') : 'da programmare') : 'non ancora ammesso', '')) + rigaAllenaScheda(id) + '</section>' +
      '<section><h4 class="sk-h f4">4 · Voto finale</h4>' + riga('Finale', v.finale != null ? '<span style="font-size:22px">' + fv(v.finale) + '</span>' : '—', v.finale == null ? (q.stato === 'scaduto' ? 'senza voto: quiz non completato' : 'manca l\'orale') : '') +
        riga('Giudizio', '', esc(giudizioDi(id))) + '</section>' +
    '</div>' + (ex.corpo ? '<div class="sk-g sk-g2">' + ex.corpo + '</div>' : '') +
    (cod ? '<div class="row" style="gap:8px;align-items:center"><span class="muted">Codice personale</span><code class="disp" style="font-size:18px;letter-spacing:.08em">' + esc(cod) + '</code><button class="btn sec tb" onclick="copiaTesto(\'' + esc(cod) + '\',this)">Copia</button></div>' : '');
  var az = [];
  if (adm && PUO('studenti')) az.push({ t: 'Proroga dello scritto o passaggio dei termini', f: function () { S.gs = { classe: r.classe || CLASSI()[0], id: id }; vai('gestione'); } });
  if (adm && PUO('studenti')) az.push({ t: (haRegole(q) ? 'Modifica le regole personali del quiz' : 'Regole personali del quiz (anche BES)'), f: function () { regolePersonaliQuiz(id); } });
  if (adm && PUO('studenti') && !q.superata && q.scadenzaClasse) az.push({ t: 'Proroga del quiz', f: function () { prorogaQuiz(id); } });
  if (adm && PUO('voti') && q.superata) az.push({ t: o ? 'Ripeti l\'interrogazione' : 'Interroga adesso', f: function () { vai('orale'); apriOrale(id); } });
  if (adm && PUO('voti')) az.push({ t: 'Modifica il giudizio', f: function () { modificaGiudizio(id); } });
  if (adm && PUO('documenti') && !r.escluso) az.push({ t: 'Attestato di partecipazione (PDF)', f: function () { attestatoDi(id); } });
  finestra(r.nome, h, az, 'chiudi');
}

/* ---------- giudizio breve per alunno ---------- */
function giudizioDi(id) { var g = ((S.d.admin && S.d.admin.giudizi) || {})[id] || {}; return g.mio || g.auto || ''; }
function modificaGiudizio(id) {
  var g = ((S.d.admin && S.d.admin.giudizi) || {})[id] || {};
  S.gdz = g.mio || g.auto || '';
  var scelte = [{ t: 'Salva il giudizio', f: function () { salvaGdz(id, S.gdz); } }];
  if (g.mio) scelte.push({ t: 'Torna al giudizio generato dai dati', warn: true, f: function () { salvaGdz(id, ''); } });
  finestra('Giudizio · ' + nomeAlunno(id), '<p class="muted" style="margin:0;font-size:14px">Generato dai dati: «' + esc(g.auto || '') + '». Puoi riscriverlo come vuoi: va nel report e nella tabella per Argo.</p>' +
    '<label for="gdzT">Giudizio</label><textarea id="gdzT" maxlength="600" rows="5" style="width:100%;font:inherit;padding:10px;border:2px solid var(--line);border-radius:10px" oninput="S.gdz=this.value">' + esc(S.gdz) + '</textarea>', scelte, true);
}
function salvaGdz(id, t) {
  api('giudizio', { alunno: id, testo: t }).then(function () { return ricarica(t ? 'Giudizio salvato per ' + nomeAlunno(id) : 'Giudizio generato dai dati per ' + nomeAlunno(id)); })
    .catch(function (e) { toast(errMsg(e), true); });
}

/* ---------- voti pronti per Argo: da copiare nel registro o scaricare per Excel ---------- */
function righeArgo() {
  return (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); }).slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); }).map(function (r) {
    var v = votiDi(r.id), o = v.orale;
    return { id: r.id, nome: r.nome, classe: r.classe || '', scritto: r.escluso ? 'escluso' : v.voto != null ? fv(v.voto) : '', orale: o ? fv(o.voto) : '', finale: v.finale != null ? fv(v.finale) : '', giudizio: giudizioDi(r.id) };
  });
}
function bloccoArgo() {
  if (!(S.d.admin && S.d.admin.voti)) return '';
  var R = righeArgo(), senza = R.filter(function (x) { return !x.finale; }).length;
  return '<section class="card stack" id="argo"><h2 style="margin:0;font-size:22px">Voti per Argo</h2>' +
    '<p class="muted" style="margin:0">In ordine alfabetico, come nel registro' + (S.filtro.classe && S.filtro.classe !== 'tutte' ? ' (classe ' + esc(S.filtro.classe) + ')' : ' (scegli la classe in alto a sinistra per averne una sola)') + '. ' +
    '«Copia i voti finali» copia un voto per riga, da incollare nella colonna del registro; la tabella completa e il file per Excel hanno anche scritto, orale e giudizio.' + (senza ? ' <b>' + senza + (senza === 1 ? ' alunno non ha' : ' alunni non hanno') + ' ancora il voto finale</b>: la sua casella resta vuota.' : '') + '</p>' +
    '<div class="row"><button class="btn" id="argoFin" onclick="copiaArgo(\'finali\',this)">Copia i voti finali</button><button class="btn sec" id="argoTab" onclick="copiaArgo(\'tabella\',this)">Copia la tabella completa</button><button class="btn sec" id="argoCsv" onclick="scaricaArgo()">Scarica per Excel</button></div>' +
    '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Alunno</th><th>Classe</th><th style="text-align:right">Scritto</th><th style="text-align:right">Orale</th><th style="text-align:right">Finale</th><th>Giudizio</th><th></th></tr></thead><tbody>' +
    R.map(function (x) {
      return '<tr data-argo="' + x.id + '"><td>' + esc(x.nome) + '</td><td>' + esc(x.classe) + '</td><td class="n">' + esc(x.scritto || '—') + '</td><td class="n">' + esc(x.orale || '—') + '</td><td class="n"><b>' + esc(x.finale || '—') + '</b></td>' +
        '<td style="font-size:14px;max-width:420px">' + esc(x.giudizio) + '</td><td>' + (!RO() && PUO('voti') ? '<button class="btn sec tb" onclick="modificaGiudizio(\'' + x.id + '\')">Modifica</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div></section>';
}
function copiaArgo(tipo, btn) {
  var R = righeArgo();
  var t = tipo === 'finali' ? R.map(function (x) { return x.finale; }).join('\n')
    : ['Alunno\tClasse\tScritto\tOrale\tFinale\tGiudizio'].concat(R.map(function (x) { return [x.nome, x.classe, x.scritto, x.orale, x.finale, x.giudizio].join('\t'); })).join('\n');
  copiaTesto(t, btn);
}
function scaricaArgo() {
  var q = function (v) { v = String(v == null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var csv = '﻿' + ['Alunno;Classe;Scritto;Orale;Finale;Giudizio'].concat(righeArgo().map(function (x) { return [x.nome, x.classe, x.scritto, x.orale, x.finale, x.giudizio].map(q).join(';'); })).join('\r\n');
  var a = document.createElement('a'), d = new Date();
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'voti-glossario' + (S.filtro.classe && S.filtro.classe !== 'tutte' ? '-' + S.filtro.classe : '') + '-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast('File per Excel scaricato');
}

/* ---------- consensi privacy (24/11/2026): moduli firmati sul telefono dalla pagina /consenso ----------
   tre stati per studente: consenso dato, consenso negato, modulo non arrivato. Il PDF è l'immagine A4 firmata. */
var CONSIMG = {};
function consensoDi(id) { return ((S.d.admin || {}).consensi || {})[id] || null; }
function urlConsenso() { return location.origin + '/consenso'; }
function statoConsenso(c) { return !c ? 'manca' : c.si ? 'si' : 'no'; }
function segnoConsenso(c, piccolo) {
  var st = statoConsenso(c), t = { si: ['✓', 'consenso dato'], no: ['✕', 'consenso negato'], manca: ['–', 'modulo non arrivato'] }[st];
  return '<i class="cmk ' + st + (piccolo ? ' pic' : '') + '" role="img" aria-label="' + t[1] + '" title="' + t[1] + '">' + t[0] + '</i>';
}
function quandoConsenso(iso) { var d = new Date(iso); return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); }
function paginaConsensi() {
  var R = (S.d.panoramica || []).filter(function (r) { return inClasse(r.id); }).slice().sort(function (x, y) { return (x.classe || '').localeCompare(y.classe || '') || x.nome.localeCompare(y.nome, 'it'); });
  var n = { si: 0, no: 0, manca: 0 }; R.forEach(function (r) { n[statoConsenso(consensoDi(r.id))]++; });
  return '<section class="card stack" style="gap:14px"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><div style="min-width:0"><h2 style="margin:0;font-size:22px">Consensi privacy</h2>' +
    '<p class="muted" style="margin:4px 0 0;max-width:70ch">Nome e iniziale del cognome (es. «Mario R.») sui cartelloni e sulla pagina web del glossario. Il modulo si compila e si firma sul telefono da <b>' + esc(urlConsenso().replace(/^https?:\/\//, '')) + '</b>, con il codice dello studente: firma lo studente se maggiorenne, i genitori se minorenne. Vale l\'ultimo modulo inviato.</p></div>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sec" onclick="copiaLinkConsenso(this)">Copia il link</button><button class="btn sec" onclick="stampaStrisciaConsenso()">Striscia con il QR</button>' + (n.si + n.no ? '<button class="btn" onclick="tuttiPdfConsensi(this)">Tutti i moduli in un PDF</button>' : '') + '</div></div>' +
    '<div class="ccnt"><div class="si"><b>' + n.si + '</b>consenso dato</div><div class="no"><b>' + n.no + '</b>consenso negato</div><div class="manca"><b>' + n.manca + '</b>modulo non arrivato</div></div>' +
    '<div style="overflow-x:auto"><table class="tbl" id="consTab"><thead><tr><th>Studente</th><th>Classe</th><th style="text-align:center">Modulo</th><th>Firmato da</th><th>Arrivato</th><th>PDF</th></tr></thead><tbody>' +
    R.map(function (r) {
      var c = consensoDi(r.id);
      return '<tr data-cid="' + r.id + '"><td>' + esc(r.nome) + '</td><td>' + esc(etich(r)) + '</td><td style="text-align:center">' + segnoConsenso(c) + '</td>' +
        '<td class="muted" style="font-size:14px">' + (c ? esc(c.firm) + ' · ' + (c.chi === 'studente' ? 'studente' : 'genitori') + (c.unico ? ' (firma unica)' : '') : '—') + '</td>' +
        '<td class="muted" style="font-size:14px;white-space:nowrap">' + (c ? esc(quandoConsenso(c.il)) + (c.storico ? '<br><span style="font-size:12px">' + c.storico + (c.storico === 1 ? ' modulo precedente' : ' moduli precedenti') + '</span>' : '') : 'in attesa') + '</td>' +
        '<td>' + (c ? '<button class="btn sec" style="padding:6px 12px;min-height:0" onclick="apriPdfConsenso(\'' + r.id + '\',this)">Apri PDF</button>' : '<span class="muted" style="font-size:14px">nessun file</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    '<p class="muted" style="margin:0;font-size:13px"><b>Il nome compare solo con il consenso firmato:</b> finché il modulo non arriva, o se il consenso è negato, il nome non c\'è sui cartelloni né sulla pagina web (anche quella già pubblicata); le definizioni restano. Il PDF di ogni studente va anche nel report, subito dopo la sua pagina, con un riepilogo finale. Gli studenti non vedono questa sezione.</p></section>';
}
function immagineConsenso(id) {
  var c = consensoDi(id); if (!c) return Promise.resolve(null);
  var k = id + '|' + c.doc; if (CONSIMG[k]) return Promise.resolve(CONSIMG[k]);
  return api('consensoimmagine', { alunno: id }).then(function (x) { CONSIMG[k] = x.img; return x.img; });
}
function pdfDaImmagini(imgs) {
  return caricaScript('/vendor/jspdf-2.5.1.umd.min.js').then(function () {
    var J = window.jspdf.jsPDF, doc = new J({ unit: 'mm', format: 'a4', compress: true });
    imgs.forEach(function (im, i) { if (i) doc.addPage('a4'); doc.addImage(im, 'JPEG', 0, 0, 210, 297); });
    return doc.output('blob');
  });
}
function nomeFileConsenso(nome) { return 'Consenso_' + String(nome).replace(/[^A-Za-zÀ-ÿ0-9]+/g, '_').replace(/^_|_$/g, '') + '.pdf'; }
function apriPdfConsenso(id, btn) {
  var t = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Apro…'; }
  var fine = function () { if (btn) { btn.disabled = false; btn.textContent = t; } };
  immagineConsenso(id).then(function (img) { return pdfDaImmagini([img]); }).then(function (b) { fine(); visoreFile(nomeFileConsenso(nomeAlunno(id)), b); }).catch(function (e) { fine(); toast(errMsg(e), true); });
}
function tuttiPdfConsensi(btn) {
  var R = (S.d.panoramica || []).filter(function (r) { return inClasse(r.id) && consensoDi(r.id); }).sort(function (x, y) { return (x.classe || '').localeCompare(y.classe || '') || x.nome.localeCompare(y.nome, 'it'); });
  var t = btn.textContent; btn.disabled = true; btn.textContent = 'Preparo il PDF…';
  caricaImmaginiConsensi(R.map(function (r) { return r.id; })).then(function (IMG) { return pdfDaImmagini(R.map(function (r) { return IMG[r.id]; }).filter(Boolean)); })
    .then(function (b) { btn.disabled = false; btn.textContent = t; visoreFile('Consensi_privacy' + (S.filtro.classe && S.filtro.classe !== 'tutte' ? '_' + S.filtro.classe : '') + '.pdf', b); })
    .catch(function (e) { btn.disabled = false; btn.textContent = t; toast(errMsg(e), true); });
}
/* immagini A4 dei moduli di più studenti (4 richieste alla volta): per il report e per il PDF unico */
function caricaImmaginiConsensi(ids) {
  var out = {}, coda = ids.filter(function (id) { return consensoDi(id); }).slice();
  var lavora = function () { var id = coda.shift(); if (!id) return Promise.resolve(); return immagineConsenso(id).then(function (im) { out[id] = im; }, function () { /* modulo non leggibile: si salta */ }).then(lavora); };
  return Promise.all([lavora(), lavora(), lavora(), lavora()]).then(function () { return out; });
}
function copiaLinkConsenso(btn) {
  var t = 'Modulo di consenso privacy del glossario (da compilare e firmare sul telefono, serve il codice dello studente): ' + urlConsenso();
  var ok = function () { btn.textContent = 'Copiato ✓'; setTimeout(function () { btn.textContent = 'Copia il link'; }, 2500); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { prompt('Copia il link', t); }); else prompt('Copia il link', t);
}
function stampaStrisciaConsenso() {
  var w = window.open('', '_blank'); if (!w) { toast('Consenti le finestre per stampare.', true); return; }
  var u = urlConsenso(), as = ((S.d.config || {}).edizione || {}).as || '', cl = CLASSI().join(' e ');
  var h = '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Consenso privacy · QR</title><style>' + cssFonti(location.origin) +
    '@page{size:A4;margin:0}body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;color:#13222D}.pg{width:210mm;height:297mm;padding:22mm 20mm;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8mm;box-sizing:border-box}' +
    '.sc{display:flex;align-items:center;gap:4mm;font:700 11pt Archivo,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#4A5A66}h1{font:800 30pt/1.1 Archivo,Arial,sans-serif;margin:0;color:#0E3B3A}p{margin:0;font-size:14pt;max-width:150mm;line-height:1.4}' +
    '.qr{border:1.2mm solid #0E7C7B;border-radius:5mm;padding:5mm;background:#fff}.u{font:700 16pt monospace;color:#0E3B3A}.f{margin-top:auto;font-size:10.5pt;color:#5F6E7A}</style></head><body><section class="pg">' +
    '<div class="sc">' + Poster.sigillo(12) + '<span>' + esc(firmaFogli()) + '</span></div><h1>Consenso privacy<br>' + esc(Poster.titolo()) + '</h1>' +
    '<p>Inquadra il QR con il telefono, inserisci il <b>codice dello studente</b> (è sulla sua scheda accessi) e firma il modulo con il dito.</p>' +
    '<div class="qr">' + qrSvg(u, 95) + '</div><div class="u">' + esc(u.replace(/^https?:\/\//, '')) + '</div>' +
    '<p>Firma lo studente se è maggiorenne, un genitore se è minorenne. Bastano due minuti.</p>' +
    '<div class="f">' + esc(((S.d.config || {}).concessione || {}).docente || 'Prof. Danilo Cerrato') + ', referente dell\'attività · ' + (CLASSI().length > 1 ? 'classi ' : 'classe ') + esc(cl) + (as ? ' · a.s. ' + esc(as) : '') + '</div></section></body></html>';
  w.document.write(h); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) { /* niente */ } }, 500);
}

/* preparazione all'interrogazione nella scheda studente (12/12/2026): tempo in un gauge (scala fino al tempo più alto della classe,
   triangolino = media della classe), livello raggiunto sui cinque gradini, probabilità stimata, giorni e ultima simulazione */
function gaugePrep(min, max, media) {
  var base = Math.max(30, Math.ceil(max / 30) * 30), cx = 80, cy = 74, r = 58, sw = 13;
  var fr = Math.min(min / base, 1), fm = Math.min(media / base, 1);
  var pt = function (a, rr) { return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
  var arc = function (f0, f1) { var p0 = pt(Math.PI * (1 - f0), r), p1 = pt(Math.PI * (1 - f1), r); return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1); };
  var hm = function (m) { m = Math.round(m); return m < 60 ? m + "'" : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''); };
  var tk = '';
  for (var i = 0; i <= 4; i++) { var an = Math.PI * (1 - i / 4), a0 = pt(an, r + sw / 2 + 2), a1 = pt(an, r + sw / 2 + 6), al = pt(an, r + sw / 2 + 14);
    tk += '<line x1="' + a0[0].toFixed(1) + '" y1="' + a0[1].toFixed(1) + '" x2="' + a1[0].toFixed(1) + '" y2="' + a1[1].toFixed(1) + '" stroke="var(--line)" stroke-width="1.2"/>';
    if (i % 2 === 0) tk += '<text x="' + al[0].toFixed(1) + '" y="' + (al[1] + 3).toFixed(1) + '" text-anchor="' + (i === 0 ? 'end' : i === 4 ? 'start' : 'middle') + '" font-size="9" fill="var(--muted)">' + (i === 0 ? '0' : hm(base * i / 4)) + '</text>'; }
  var am = Math.PI * (1 - fm), m0 = pt(am, r - sw / 2 - 2), m1 = pt(am + 0.08, r - sw / 2 - 10), m2 = pt(am - 0.08, r - sw / 2 - 10), nn = pt(Math.PI * (1 - fr), r - sw / 2 - 4);
  var col = !min ? '#B9C3CC' : media && min >= media ? '#2E7D32' : media && min >= media * 0.5 ? '#C9A227' : '#C0563A';
  return '<svg viewBox="-26 -18 212 124" width="200" role="img" aria-label="Tempo di preparazione ' + durata(min) + ', media della classe ' + durata(media) + '">' +
    '<path d="' + arc(0, 1) + '" fill="none" stroke="var(--crema,#EEF2F5)" stroke-width="' + sw + '" stroke-linecap="round"/>' +
    (fr > 0 ? '<path class="an-arco" pathLength="100" d="' + arc(0, Math.max(fr, 0.01)) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round"/>' : '') + tk +
    (media > 0 ? '<path d="M' + m0[0].toFixed(1) + ' ' + m0[1].toFixed(1) + ' L' + m1[0].toFixed(1) + ' ' + m1[1].toFixed(1) + ' L' + m2[0].toFixed(1) + ' ' + m2[1].toFixed(1) + 'Z" fill="#A33A2A"/>' : '') +
    '<g class="an-ago" style="transform-origin:' + cx + 'px ' + cy + 'px;--da:' + (-180 * fr).toFixed(1) + 'deg"><line x1="' + cx + '" y1="' + cy + '" x2="' + nn[0].toFixed(1) + '" y2="' + nn[1].toFixed(1) + '" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/></g><circle cx="' + cx + '" cy="' + cy + '" r="4.5" fill="var(--ink)"/>' +
    '<text x="' + cx + '" y="' + (cy + 24) + '" text-anchor="middle" font-weight="800" font-size="16" fill="var(--ink)">' + (min ? durata(min) : '0 min') + '</text></svg>';
}
/* «Percorso dei livelli» (12/12/2026): dalla apertura della preparazione all'interrogazione (o a oggi), un punto per ogni
   giorno in cui lo studente si è preparato, all'altezza del livello raggiunto quel giorno (dai dati salvati giorno per giorno);
   × = giorno saltato, tratteggio verso Pro fino all'interrogazione. Serve a giudicare la costanza. Usato nella scheda e nel report. */
var PL_COL = ['#C0563A', '#E08A3C', '#E3B341', '#7DB24A', '#2FA37E'];
function giornoIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
/* simulazione dell'interrogazione (12/12/2026): percorso di esempio, inventato, per vedere il cruscotto com'è davvero */
function percorsoDemo() {
  var oggi = new Date(); oggi = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  var mins = [12, 25, 0, 18, 40, 0, 0, 9, 22, 31, 15, 6], lvs = [0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 3, 3], gg = [];
  for (var i = 0; i < 18; i++) { var d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - 11 + i); gg.push({ d: d, k: giornoIso(d), min: i < 12 ? mins[i] : 0, liv: i < 12 ? lvs[i] : 3, fut: i > 11 }); }
  return { gg: gg, oggi: oggi, orale: gg[17].d, attivi: 9, disponibili: 12, serie: 5, media: 20, mancano: 6 };
}
function datiPercorso(id) {
  if (id === '_prova') return percorsoDemo();
  var A = S.d.admin || {}; if (!A.allenamento || !A.allenamento.dal) return null;
  var x = (A.attivita || {})[id] || {}, z = (A.allena || {})[id] || {}, ob = z.stima && z.stima.obiettivo, st = z.storia || {};
  var minuti = {}; (x.giorniAllena || []).forEach(function (g) { if (g && g.g) minuti[g.g] = g.min || 1; });
  var dal = new Date(new Date(A.allenamento.dal).toLocaleString('en-US', { timeZone: 'Europe/Rome' })); dal = new Date(dal.getFullYear(), dal.getMonth(), dal.getDate());
  var oggi = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Rome' })); oggi = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  var pia = quizDi(id).piano, orale = pia && pia.data ? new Date(+pia.data.slice(0, 4), +pia.data.slice(5, 7) - 1, +pia.data.slice(8, 10)) : null;
  var fine = orale && orale > dal ? orale : oggi; if (fine < dal) fine = dal;
  var gg = [], lv = 0;
  for (var d = new Date(dal); d <= fine; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    var k = giornoIso(d), m = minuti[k] || 0, s = st[k];
    if (s && ob) { var f = Math.min(1, (s.pronti || 0) / ob); lv = 0; [0, 0.2, 0.45, 0.7, 1].forEach(function (t, i) { if (f >= t) lv = i; }); }
    gg.push({ d: new Date(d), k: k, min: m, liv: lv, fut: d > oggi });
  }
  var pass = gg.filter(function (g) { return !g.fut; }), att = pass.filter(function (g) { return g.min; });
  var serie = 0, cur = 0; pass.forEach(function (g) { cur = g.min ? cur + 1 : 0; if (cur > serie) serie = cur; });
  return { gg: gg, oggi: oggi, orale: orale, attivi: att.length, disponibili: pass.length, serie: serie, media: att.length ? Math.round(att.reduce(function (a, g) { return a + g.min; }, 0) / att.length) : 0, mancano: orale && orale > oggi ? Math.round((orale - oggi) / 864e5) : null };
}
function percorsoLivelli(id, opz) {
  opz = opz || {}; var P = datiPercorso(id); if (!P || !P.gg.length) return '';
  var n = P.gg.length, W = opz.w || 440, H = opz.h || 132, ink = opz.ink || '#15212B', mut = opz.muted || '#5B6976', rosso = '#A33A2A';
  var x0 = 14, x1 = W - 14, X = function (i) { return n === 1 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (n - 1) }, base = H - 34, passo = (base - 26) / 4, Y = function (l) { return base - l * passo; };
  var r = Math.max(3.2, Math.min(7.5, (x1 - x0) / n / 2.4)), ogni = n <= 20 ? 1 : n <= 40 ? 2 : n <= 70 ? 5 : 7, s = '';
  for (var l = 0; l <= 4; l++) s += '<line x1="' + x0 + '" y1="' + Y(l) + '" x2="' + x1 + '" y2="' + Y(l) + '" stroke="' + (opz.griglia || '#EEF1F4') + '" stroke-width="1"/>';
  var prev = null;
  P.gg.forEach(function (g, i) { if (!g.min || g.fut) return; if (prev) s += '<line class="an-seg" pathLength="1" style="--d:' + (0.04 * i).toFixed(2) + 's" x1="' + X(prev.i).toFixed(1) + '" y1="' + Y(prev.l) + '" x2="' + X(i).toFixed(1) + '" y2="' + Y(g.liv) + '" stroke="' + (i - prev.i > 1 ? '#E8A99A' : '#9FB0BF') + '" stroke-width="2.4"' + (i - prev.i > 1 ? ' stroke-dasharray="4 3"' : '') + '/>'; prev = { i: i, l: g.liv }; });
  var io = P.gg.findIndex(function (g) { return +g.d === +P.oggi; });
  if (P.orale && prev && P.gg[n - 1].fut) s += '<line x1="' + X(prev.i).toFixed(1) + '" y1="' + Y(prev.l) + '" x2="' + X(n - 1).toFixed(1) + '" y2="' + Y(4) + '" stroke="#2FA37E" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>';
  if (io >= 0 && io < n - 1) s += '<line x1="' + X(io).toFixed(1) + '" y1="12" x2="' + X(io).toFixed(1) + '" y2="' + (base + 6) + '" stroke="' + ink + '" stroke-dasharray="3 3"/><text x="' + X(io).toFixed(1) + '" y="9" font-size="9.5" text-anchor="middle" font-weight="700" fill="' + ink + '">oggi</text>';
  if (P.orale) s += '<path d="M' + X(n - 1).toFixed(1) + ' ' + (base + 6) + ' V12 l-12 4.5 l12 4.5" fill="' + rosso + '" stroke="' + rosso + '" stroke-width="2"/><text x="' + (X(n - 1) - 3).toFixed(1) + '" y="9" font-size="9.5" text-anchor="end" font-weight="700" fill="' + rosso + '">interrogazione ' + P.orale.getDate() + '/' + (P.orale.getMonth() + 1) + '</text>';
  P.gg.forEach(function (g, i) {
    if (!g.fut) s += g.min ? '<circle class="an-punto" style="--d:' + (0.04 * i + 0.1).toFixed(2) + 's" cx="' + X(i).toFixed(1) + '" cy="' + Y(g.liv) + '" r="' + r.toFixed(1) + '" fill="' + PL_COL[g.liv] + '" stroke="' + (opz.bordo || '#fff') + '" stroke-width="1.6"><title>' + g.k + ' · ' + g.min + ' min · ' + LIV_NOMI[g.liv] + '</title></circle>' : '<text x="' + X(i).toFixed(1) + '" y="' + (base + 15) + '" font-size="11" text-anchor="middle" fill="#C0563A" font-weight="700">×</text>';
    if (i % ogni === 0 || i === n - 1) { var dom = g.d.getDay() === 0; s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 4) + '" font-size="9" text-anchor="middle" fill="' + (i === n - 1 && P.orale ? rosso : dom ? rosso : mut) + '" font-weight="' + (i === io || (i === n - 1 && P.orale) ? 700 : 400) + '">' + (g.d.getDate() === 1 || i === 0 ? g.d.getDate() + '/' + (g.d.getMonth() + 1) : g.d.getDate()) + '</text>'; }
  });
  return '<svg class="perc" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Percorso dei livelli: ' + P.attivi + ' giorni di preparazione su ' + P.disponibili + '">' + s + '</svg>';
}
function costanzaNumeri(id, cls) {
  var P = datiPercorso(id); if (!P) return '';
  var k = [[P.attivi + ' su ' + P.disponibili, 'giorni con preparazione'], [P.serie + (P.serie === 1 ? ' giorno' : ' giorni'), 'serie più lunga di fila'], [P.media ? P.media + ' min' : '—', 'media nei giorni attivi']];
  if (P.mancano != null) k.push([P.mancano + (P.mancano === 1 ? ' giorno' : ' giorni'), 'all\'interrogazione']);
  return '<div class="' + (cls || 'skcost') + '">' + k.map(function (v) { return '<div><b>' + v[0] + '</b><span>' + v[1] + '</span></div>'; }).join('') + '</div>';
}
function legendaPercorso(cls) { return '<div class="' + (cls || 'skpleg') + '">' + LIV_NOMI.map(function (n, i) { return '<span><i style="background:' + PL_COL[i] + '"></i>' + n + '</span>'; }).join('') + '<span style="color:#C0563A">× saltato</span></div>'; }
var LIV_COL = ['#B23A2E', '#D9822B', '#C9A227', '#5E9E3A', '#0E7C66'];
function livelliPrep(k) {
  return '<div class="skliv" role="img" aria-label="Livello ' + (k == null ? 'non ancora raggiunto' : LIV_NOMI[k]) + '">' + LIV_NOMI.map(function (n, i) {
    var on = k != null && i <= k, cur = k === i;
    return '<span class="' + (on ? 'on' : '') + (cur ? ' cur' : '') + '" style="--c:' + LIV_COL[i] + '"><i></i><em>' + n + '</em></span>';
  }).join('') + '</div>';
}
function rigaAllenaScheda(id) {
  var A = S.d.admin || {}; if (!A.allenamento || !(A.allenamento.aperto || A.allenamento.dal)) return '';
  var x = (A.attivita || {})[id] || {}, z = (A.allena || {})[id];
  var me = (S.d.panoramica || []).filter(function (r) { return r.id === id; })[0] || {}, cl = me.classe || '3E';
  var mins = (S.d.panoramica || []).filter(function (r) { return (r.classe || '3E') === cl; }).map(function (r) { return ((A.attivita || {})[r.id] || {}).minutiAllena || 0; });
  var max = Math.max.apply(null, mins.concat([1])), att = mins.filter(function (m) { return m > 0; }), media = att.length ? Math.round(att.reduce(function (a, b) { return a + b; }, 0) / att.length) : 0;
  var min = x.minutiAllena || 0, gg = (x.giorniAllena || []).length, sim = z && z.sim && z.sim.length ? z.sim[z.sim.length - 1] : null;
  var k = z && z.stima && z.stima.livello != null ? z.stima.livello : null;
  var confr = !min ? 'non si è ancora preparato' : !media ? '' : min >= media ? 'sopra la media della classe (' + durata(media) + ')' : 'sotto la media della classe (' + durata(media) + ')';
  return '<div class="skprep" data-allena="' + esc(id) + '"><div class="skpt">Preparazione all\'interrogazione</div>' +
    '<div class="skpg">' + gaugePrep(min, max, media) +
    '<div class="skpd">' + (x.entrataAllena ? '<div><b>' + esc(quandoBreve(x.entrataAllena)) + '</b><span>ultimo accesso alla preparazione · ' + (x.minutiDaEntrata ? durata(x.minutiDaEntrata) + ' di esercizio' : '<b style="color:#B3261E">0 minuti di esercizio</b>') + (x.entrateAllena > 1 ? ' · ' + x.entrateAllena + ' accessi in tutto' : '') + '</span></div>' : '') + (gg ? '<div><b>' + gg + (gg === 1 ? ' giorno' : ' giorni') + '</b><span>in cui si è preparato</span></div>' : '') +
    (confr ? '<div class="skpc' + (min && media && min >= media ? ' ok' : '') + '">' + esc(confr) + '</div>' : '') +
    '<div><b>' + (z ? z.stima.prob + '%' : '—') + '</b><span>probabilità stimata di superare l\'interrogazione</span></div>' +
    (sim ? '<div><b>' + String(sim.punti).replace('.', ',') + '/' + sim.n + '</b><span>ultima simulazione d\'interrogazione</span></div>' : '') + '</div></div>' +
    '<div class="skpl"><span>Livello raggiunto: <b>' + (k == null ? 'nessuno' : LIV_NOMI[k]) + '</b>' + (z && z.stima ? ' · ' + z.stima.pronti + ' termini pronti su ' + z.stima.pool : '') + '</span>' + livelliPrep(k) + '</div>' +
    '<div class="skpn">Ago = lo studente · triangolino rosso = media di chi si è preparato in ' + esc(cl) + ' · la scala arriva al tempo più alto della classe</div>' +
    '<div class="skpt" style="margin-top:14px">Costanza: i giorni di preparazione</div>' + percorsoLivelli(id) + legendaPercorso() + costanzaNumeri(id) + '</div>';
}
