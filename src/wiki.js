/* ---------- Wiki del glossario (10/12/2026): approfondimenti delle voci, solo prof. Cerrato ----------
   Le bozze arrivano da un file (proposte di Claude), qui si correggono e si approvano o si rimandano con una nota.
   Online (/wiki/<voce>) va solo la copia approvata. */
var WK = null; // { dati, area, stato, q, sel, mod, sporca, vista, anteprima }
var WK_STATI = { approvata: ['approvata e online', '#2E7D32', '#E6F2E6'], modificata: ['online · modifiche da rivedere', '#9A5B12', '#FBF3E4'], bozza: ['da rivedere', '#9A5B12', '#FBF3E4'], rimandata: ['da riscrivere', '#A33A2A', '#FBEFEC'], senza: ['senza bozza', '#5F6E7A', '#ECEFF1'] };
var WK_EVID = { smalto: 'smalto', dentina: 'dentina', polpa: 'polpa', camera: 'camera pulpare', canale: 'canale radicolare', forame: 'forame apicale', apice: 'apice', cemento: 'cemento', legamento: 'legamento parodontale', gengiva: 'gengiva', osso: 'osso alveolare', parodonto: 'parodonto (insieme)', corona: 'corona anatomica', coronaclinica: 'corona clinica', radice: 'radice', colletto: 'colletto', gac: 'giunzione amelo-cementizia', gad: 'giunzione amelo-dentinale', solco: 'solco', odontoblasti: 'odontoblasti', dentinasec: 'dentina secondaria', prismi: 'prismi dello smalto', tubuli: 'tubuli dentinali',
  fdi: 'numerazione FDI', quadrante: 'quadranti', arcata: 'arcata superiore', formula: 'formula dentaria', deciduo: 'denti decidui', permanente: 'denti permanenti', incisivo: 'incisivi', canino: 'canini', premolare: 'premolari', molare: 'molari', terzo: 'terzi molari',
  mesiale: 'faccia mesiale', distale: 'faccia distale', vestibolare: 'faccia vestibolare', palatale: 'faccia palatale / linguale', occlusale: 'faccia occlusale', cuspide: 'cuspidi', fossa: 'fossa', marginale: 'creste marginali', obliqua: 'cresta obliqua', triangolare: 'creste triangolari', trasversale: 'cresta trasversale', carabelli: 'tubercolo di Carabelli',
  incisale: 'margine incisale', mammelloni: 'mammelloni', cingolo: 'cingolo', papilla: 'papilla interdentale', contatto: 'area di contatto', diastema: 'diastema', recessione: 'recessione gengivale', furcazione: 'furcazione', radici: 'radici',
  overjet: 'sovrapposizione orizzontale', overbite: 'sovrapposizione verticale', aperto: 'morso aperto', profondo: 'morso profondo', inverso: 'morso inverso', guida: 'guida', protrusione: 'protrusione', classe1: 'I classe', classe2: 'II classe', classe3: 'III classe', spee: 'curva di Spee', piano: 'piano occlusale',
  wilson: 'curva di Wilson', crociato: 'morso crociato', mediana: 'linea mediana', lavorante: 'lato lavorante', bilanciante: 'lato bilanciante (interferenza)', canina: 'guida canina', gruppo: 'funzione di gruppo', bilanciata: 'occlusione bilanciata', supporto: 'cuspidi di supporto',
  atm: 'articolazione', condilo: 'condilo', disco: 'disco articolare', click: 'disco spostato (click)', apertura: 'apertura ampia', asse: 'asse cerniera', centrica: 'relazione centrica', francoforte: 'piano di Francoforte', camper: 'piano di Camper', bonwill: 'triangolo di Bonwill', bennett: 'angolo di Bennett', bennettmov: 'movimento di Bennett' };
var WK_TIPI = { sezione: 'Sezione del dente', fdi: 'Arcate e numerazione', facce: 'Facce del dente', molare: 'Molare visto dall\'alto', incisivo: 'Incisivo visto da dietro', contatto: 'Denti vicini e gengiva', biradicolato: 'Molare con due radici', incisivi: 'Incisivi di profilo', angle: 'Classi di Angle', spee: 'Curva di Spee e piano occlusale', frontale: 'Denti visti di fronte', atm: 'Articolazione temporo-mandibolare', piani: 'Piani del viso', bonwill: 'Mandibola dall\'alto' };

function paginaWiki() {
  if (!WK) { WK = { dati: null, area: 1, stato: 'tutte', q: '', sel: null, mod: null, sporca: false, vista: 'modifica' }; }
  if (!WK.dati) { wkCarica(); return '<section class="card"><p class="muted" style="margin:0">Carico le voci della wiki…</p></section>'; }
  var D = WK.dati, righe = wkRighe(), cnt = { approvata: 0, bozza: 0, rimandata: 0, senza: 0 };
  righe.forEach(function (r) { cnt[r.st === 'modificata' ? 'bozza' : r.st]++; if (r.st === 'modificata') cnt.approvata++; });
  var vis = righe.filter(function (r) {
    if (WK.area !== 'tutte' && r.t.area !== WK.area) return false;
    if (WK.stato === 'rivedere' && r.st !== 'bozza' && r.st !== 'modificata') return false;
    if (WK.stato === 'riscrivere' && r.st !== 'rimandata') return false;
    if (WK.stato === 'approvate' && r.st !== 'approvata' && r.st !== 'modificata') return false;
    if (WK.stato === 'senza' && r.st !== 'senza') return false;
    return !WK.q || wkNorm(r.t.termine).indexOf(wkNorm(WK.q)) >= 0;
  });
  var kp = [[righe.length, 'voci in tutto', 'var(--ink)'], [cnt.approvata, 'approvate e online', '#2E7D32'], [cnt.bozza, 'da rivedere', '#9A5B12'], [cnt.rimandata, 'da riscrivere', '#A33A2A'], [cnt.senza, 'senza bozza', 'var(--muted)']];
  var pill = function (on, t, f) { return '<button class="wkp' + (on ? ' on' : '') + '" onclick="' + f + '">' + t + '</button>'; };
  return '<section class="card stack wk"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap"><div><h2 style="margin:0">Wiki del glossario</h2>' +
    '<p class="muted" style="margin:2px 0 0;font-size:14px">Approfondimenti delle voci: le bozze le propone Claude, online va solo ciò che approvi tu.</p></div>' +
    '<div class="row" style="gap:6px;flex-wrap:wrap"><a class="btn sec" href="/wiki" target="_blank" rel="noopener">Apri la wiki</a>' +
    (cnt.rimandata ? '<button class="btn sec" onclick="wkEsporta()">Scarica le voci da riscrivere</button>' : '') +
    '<label class="btn" for="wkFile" style="cursor:pointer">Importa bozze</label><input id="wkFile" type="file" accept=".json,application/json" style="display:none" onchange="wkImporta(this)"></div></div>' +
    wkPronteHtml() + '<div class="wkkp">' + kp.map(function (k) { return '<div><b style="color:' + k[2] + '">' + k[0] + '</b><span>' + k[1] + '</span></div>'; }).join('') + '</div>' +
    '<div class="wkfl">' + D.aree.map(function (a) { return pill(WK.area === a.n, (a.n < 10 ? '0' : '') + a.n + ' ' + esc(a.it.split(/[ :]/)[0]), 'wkFiltro(\'area\',' + a.n + ')'); }).join('') + pill(WK.area === 'tutte', 'Tutte le aree', 'wkFiltro(\'area\',\'tutte\')') +
    '<span class="wksep"></span>' + [['tutte', 'Tutti gli stati'], ['rivedere', 'Da rivedere'], ['riscrivere', 'Da riscrivere'], ['approvate', 'Approvate'], ['senza', 'Senza bozza']].map(function (s) { return pill(WK.stato === s[0], s[1], 'wkFiltro(\'stato\',\'' + s[0] + '\')'); }).join('') +
    '<input class="wkq" type="search" placeholder="Cerca una voce…" value="' + esc(WK.q) + '" oninput="WK.q=this.value;wkLista()"></div>' +
    '<div class="wksplit"><div class="wklist" id="wkLista">' + wkListaHtml(vis) + '</div><div class="wked" id="wkEd">' + wkEditor() + '</div></div></section>';
}
function wkNorm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function wkVoce(slug) { return (WK.dati.voci || []).filter(function (v) { return v.id === slug; })[0] || null; }
function wkStato(v) { if (!v || !v.bozza) return 'senza'; if (v.stato === 'rimandata') return 'rimandata'; if (v.stato === 'approvata') return 'approvata'; return v.pub ? 'modificata' : 'bozza'; }
function wkRighe() { return WK.dati.termini.map(function (t) { var v = wkVoce(t.slug); return { t: t, v: v, st: wkStato(v) }; }); }
function wkListaHtml(vis) {
  if (!vis.length) return '<p class="muted" style="padding:14px;margin:0">Nessuna voce con questi filtri.</p>';
  return vis.map(function (r) { var s = WK_STATI[r.st]; return '<button class="wkli' + (WK.sel === r.t.slug ? ' sel' : '') + '" onclick="wkApri(\'' + r.t.slug + '\')"><b>' + esc(r.t.termine) + '</b><span class="wkst" style="color:' + s[1] + ';background:' + s[2] + '">' + s[0] + '</span></button>'; }).join('');
}
function wkLista() { var el = $('wkLista'); if (!el) return; var tmp = WK.q; vistaDocente(); var q = document.querySelector('.wkq'); if (q) { q.focus(); q.setSelectionRange(tmp.length, tmp.length); } }
function wkCarica() {
  api('wiki').then(function (d) { WK.dati = d; if (S.pag === 'wiki') vistaDocente(); }).catch(function (e) { toast(errMsg(e), true); var el = document.querySelector('.wk, section.card'); if (el) el.innerHTML = '<p style="margin:0">' + esc(errMsg(e)) + '</p>'; });
}
function wkFiltro(k, v) { WK[k] = v; vistaDocente(); }
function wkVuota() { return { approfondimento: '', laboratorio: '', etimologia: '', inglese: '', fonti: '', scheda: [], disegno: null, correlate: [] }; }
function wkApri(slug) {
  var vai2 = function () { var v = wkVoce(slug); WK.sel = slug; WK.mod = JSON.parse(JSON.stringify((v && v.bozza) || wkVuota())); WK.sporca = false; WK.vista = 'modifica'; vistaDocente(); var e = $('wkEd'); if (e && window.innerWidth < 900) e.scrollIntoView({ block: 'start' }); };
  if (WK.sporca && WK.sel !== slug) return finestra('Modifiche non salvate', '<p style="margin:0">Hai modificato «' + esc(wkTermine(WK.sel).termine) + '» senza salvare.</p>', [{ t: 'Salva e continua', f: function () { wkSalva().then(vai2); } }, { t: 'Esci senza salvare', warn: true, f: vai2 }]);
  vai2();
}
function wkTermine(slug) { return WK.dati.termini.filter(function (t) { return t.slug === slug; })[0] || {}; }
function wkEditor() {
  if (!WK.sel) return '<div class="wkvuoto"><b>Scegli una voce dall\'elenco</b><span>Le voci con una bozza da rivedere sono segnate in arancione. Per caricare le bozze nuove usa «Importa bozze».</span></div>';
  var t = wkTermine(WK.sel), v = wkVoce(WK.sel), b = WK.mod, st = wkStato(v), a = WK.dati.aree.filter(function (x) { return x.n === t.area; })[0] || {};
  var top = '<div class="wket"><div><span class="wkey">Area ' + (t.area < 10 ? '0' : '') + t.area + ' · ' + esc(a.it) + ' · <span style="color:' + WK_STATI[st][1] + ';font-weight:700">' + WK_STATI[st][0] + '</span>' + (v && v.agg ? ' · ' + esc(dataBreve(v.agg)) : '') + '</span><h3>' + esc(t.termine) + '</h3></div>' +
    '<div class="wktg"><button class="' + (WK.vista === 'modifica' ? 'on' : '') + '" onclick="wkVista(\'modifica\')">Modifica</button><button class="' + (WK.vista === 'anteprima' ? 'on' : '') + '" onclick="wkVista(\'anteprima\')">Anteprima</button></div></div>';
  if (v && v.nota && st === 'rimandata') top += '<div class="wknota"><b>Nota per la riscrittura</b>' + esc(v.nota) + '</div>';
  if (WK.vista === 'anteprima') return top + '<iframe id="wkPrev" class="wkprev" title="Anteprima della voce"></iframe>' + wkAzioni(v, st);
  var dg = b.disegno || {}, ev = (WK.dati.disegni || {})[dg.tipo] || [];
  return top +
    '<label class="wkl">Definizione ' + (t.daStudenti ? 'degli studenti <i>(già online · non si modifica qui)</i>' : 'di riferimento <i>(quella degli studenti non è ancora online)</i>') + '</label><div class="wkro">' + esc(t.def) + '</div>' +
    '<label class="wkl" for="wkA">Approfondimento</label><textarea id="wkA" rows="11" oninput="wkCampo(\'approfondimento\',this.value)">' + esc(b.approfondimento) + '</textarea>' +
    '<label class="wkl" for="wkB">Nel laboratorio</label><textarea id="wkB" rows="5" oninput="wkCampo(\'laboratorio\',this.value)">' + esc(b.laboratorio) + '</textarea>' +
    '<div class="wkg3"><div><label class="wkl" for="wkE">Etimologia</label><input id="wkE" value="' + esc(b.etimologia) + '" oninput="wkCampo(\'etimologia\',this.value)"></div>' +
    '<div><label class="wkl" for="wkI">In inglese</label><input id="wkI" value="' + esc(b.inglese) + '" oninput="wkCampo(\'inglese\',this.value)"></div>' +
    '<div><label class="wkl" for="wkF">Fonti</label><input id="wkF" value="' + esc(b.fonti) + '" oninput="wkCampo(\'fonti\',this.value)"></div></div>' +
    '<label class="wkl" for="wkS">Dati nel riquadro <i>(una riga per dato: «Etichetta: valore»)</i></label><textarea id="wkS" rows="3" oninput="wkScheda(this.value)">' + esc((b.scheda || []).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n')) + '</textarea>' +
    wkBloccoImg('figura', 'Immagine del riquadro', 'Prende il posto del disegno. Puoi usare una figura importata o una tua foto.') +
    wkBloccoImg('foto', 'Foto «Nel laboratorio»', 'Una tua foto di laboratorio: compare in fondo alla sezione «Nel laboratorio».') +
    '<label class="wkl">Disegno nel riquadro <i>(si vede solo se non c\'è un\'immagine)</i></label><div class="wkg3"><select onchange="wkDisegno(\'tipo\',this.value)"><option value="">Nessun disegno</option>' + Object.keys(WK_TIPI).map(function (k) { return '<option value="' + k + '"' + (dg.tipo === k ? ' selected' : '') + '>' + WK_TIPI[k] + '</option>'; }).join('') + '</select>' +
    (dg.tipo ? '<select onchange="wkDisegno(\'evid\',this.value)"><option value="">Niente in risalto</option>' + ev.map(function (k) { return '<option value="' + k + '"' + (dg.evid === k ? ' selected' : '') + '>In risalto: ' + esc(WK_EVID[k] || k) + '</option>'; }).join('') + '</select>' +
      '<input placeholder="Didascalia" value="' + esc(dg.didascalia || '') + '" oninput="wkDisegno(\'didascalia\',this.value,1)">' : '') + '</div>' +
    '<label class="wkl">Voci correlate</label><div class="wkchips">' + (b.correlate || []).map(function (c, i) { return '<span>' + esc(c) + '<button onclick="wkCorr(' + i + ')" aria-label="Togli ' + esc(c) + '">×</button></span>'; }).join('') +
    '<input list="wkDl" placeholder="+ aggiungi" onchange="wkCorrAgg(this)"><datalist id="wkDl">' + WK.dati.termini.map(function (x) { return '<option value="' + esc(x.termine) + '">'; }).join('') + '</datalist></div>' +
    '<p class="muted" style="margin:8px 0 0;font-size:13px">Nel testo, <b>[[Smalto]]</b> o <b>[[Smalto|lo smalto]]</b> diventa un link alla voce, se è online; <b>*parola*</b> va in corsivo.</p>' + wkAzioni(v, st);
}
function wkBloccoImg(k, tit, aiuto) {
  var x = WK.mod[k];
  var h = '<label class="wkl">' + tit + '</label>';
  if (!x) return h + '<div class="wkimg vuota"><span class="muted" style="font-size:13.5px">' + aiuto + '</span><label class="btn sec" style="cursor:pointer" for="wkF_' + k + '">Carica un\'immagine</label><input id="wkF_' + k + '" type="file" accept="image/*" style="display:none" onchange="wkFotoCarica(\'' + k + '\',this)"></div>';
  return h + '<div class="wkimg"><img src="/wiki/img/' + esc(x.img) + '.jpg" alt=""><div class="stack" style="gap:6px;flex:1;min-width:0">' +
    '<input placeholder="Didascalia" value="' + esc(x.didascalia || '') + '" oninput="wkImgCampo(\'' + k + '\',\'didascalia\',this.value)">' +
    '<input placeholder="Autore e licenza (per le immagini non tue)" value="' + esc(x.credito || '') + '" oninput="wkImgCampo(\'' + k + '\',\'credito\',this.value)">' +
    '<div class="row" style="gap:6px;flex-wrap:wrap"><label class="btn sec" style="cursor:pointer;min-height:34px" for="wkF_' + k + '">Sostituisci con una tua foto</label><input id="wkF_' + k + '" type="file" accept="image/*" style="display:none" onchange="wkFotoCarica(\'' + k + '\',this)"><button class="btn sec" style="min-height:34px" onclick="wkImgTogli(\'' + k + '\')">Togli</button></div></div></div>';
}
function wkImgCampo(k, c, v) { if (WK.mod[k]) { WK.mod[k][c] = v; wkSporca(); } }
function wkImgTogli(k) { WK.mod[k] = null; WK.sporca = true; vistaDocente(); }
/* foto scelta dal docente: ridotta sul dispositivo (lato lungo 1400 px, JPEG) e salvata nell'archivio della wiki */
function wkFotoCarica(k, inp) {
  var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  toast('Preparo l\'immagine…');
  var url = URL.createObjectURL(f), im = new Image();
  im.onload = function () {
    var max = 1400, sc = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    var q = 0.84, d = c.toDataURL('image/jpeg', q);
    while (d.length > 900000 && q > 0.4) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
    api('wikiimmagine', { data: d }).then(function (r) {
      var prima = WK.mod[k] || {};
      WK.mod[k] = { img: r.id, didascalia: prima.didascalia || '', credito: k === 'foto' || !prima.credito ? 'Foto: prof. Danilo Cerrato' : prima.credito };
      WK.sporca = true; vistaDocente(); toast('Immagine caricata: ricordati di salvare.');
    }).catch(function (e) { toast(errMsg(e), true); });
  };
  im.onerror = function () { toast('Non riesco a leggere questa immagine.', true); };
  im.src = url;
}
function wkAzioni(v, st) {
  return '<div class="wkaz"><button class="btn ok" onclick="wkApprova()">' + (v && v.pub ? 'Approva e aggiorna online' : 'Approva e pubblica') + '</button><button class="btn sec" onclick="wkSalva()">Salva' + (WK.sporca ? ' le modifiche' : '') + '</button>' +
    '<button class="btn sec" onclick="wkRimanda()">Rimanda con una nota</button>' +
    (v && v.pub ? '<a class="btn sec" href="/wiki/' + esc(WK.sel) + '" target="_blank" rel="noopener">Vedi online</a><button class="btn sec wkrit" onclick="wkRitira()">Ritira dalla wiki</button>' : '') + '</div>';
}
function wkCampo(k, val) { WK.mod[k] = val; wkSporca(); }
function wkSporca() { if (!WK.sporca) { WK.sporca = true; var b = document.querySelector('.wkaz .btn.sec'); if (b) b.textContent = 'Salva le modifiche'; } }
function wkScheda(t) { WK.mod.scheda = String(t).split('\n').map(function (r) { var i = r.indexOf(':'); return i > 0 ? [r.slice(0, i).trim(), r.slice(i + 1).trim()] : null; }).filter(function (r) { return r && r[0] && r[1]; }); wkSporca(); }
function wkDisegno(k, val, quieto) {
  if (k === 'tipo') WK.mod.disegno = val ? { tipo: val, evid: '', didascalia: (WK.mod.disegno || {}).didascalia || '' } : null;
  else if (WK.mod.disegno) WK.mod.disegno[k] = val;
  WK.sporca = true; if (!quieto) vistaDocente(); else wkSporca();
}
function wkCorr(i) { WK.mod.correlate.splice(i, 1); WK.sporca = true; vistaDocente(); }
function wkCorrAgg(el) {
  var v = el.value.trim(), t = WK.dati.termini.filter(function (x) { return wkNorm(x.termine) === wkNorm(v); })[0];
  if (!t) { if (v) toast('«' + v + '» non è tra i termini del glossario.', true); return; }
  WK.mod.correlate = WK.mod.correlate || [];
  if (WK.mod.correlate.indexOf(t.termine) < 0 && t.slug !== WK.sel) WK.mod.correlate.push(t.termine);
  WK.sporca = true; vistaDocente();
}
function wkVista(v) {
  WK.vista = v; vistaDocente();
  if (v === 'anteprima') api('wikianteprima', { slug: WK.sel, bozza: WK.mod }).then(function (r) { var f = $('wkPrev'); if (f) f.srcdoc = r.html; }).catch(function (e) { toast(errMsg(e), true); });
}
function wkMetti(voce) {
  var vv = WK.dati.voci || (WK.dati.voci = []), i = -1;
  vv.forEach(function (x, k) { if (x.id === voce.id) i = k; });
  if (i >= 0) vv[i] = voce; else vv.push(voce);
  WK.mod = JSON.parse(JSON.stringify(voce.bozza || wkVuota())); WK.sporca = false;
}
function wkSalva() {
  return api('wikisalva', { slug: WK.sel, bozza: WK.mod }).then(function (r) { wkMetti(r.voce); vistaDocente(); toast('Bozza salvata.'); }).catch(function (e) { toast(errMsg(e), true); throw e; });
}
function wkApprova() {
  var t = wkTermine(WK.sel), v = wkVoce(WK.sel);
  finestra(v && v.pub ? 'Aggiornare la voce online?' : 'Pubblicare la voce?', '<p style="margin:0">«' + esc(t.termine) + '» ' + (v && v.pub ? 'cambia subito sulla wiki pubblica.' : 'va subito online sulla wiki pubblica, all\'indirizzo <b>/wiki/' + esc(WK.sel) + '</b>.') + '</p>', [{ t: v && v.pub ? 'Sì, aggiorna online' : 'Sì, approva e pubblica', f: function () {
    api('wikiapprova', { slug: WK.sel, bozza: WK.mod }).then(function (r) { wkMetti(r.voce); vistaDocente(); toast('«' + t.termine + '» è online.'); }).catch(function (e) { toast(errMsg(e), true); });
  } }]);
}
function wkRimanda() {
  var t = wkTermine(WK.sel), v = wkVoce(WK.sel);
  finestra('Rimanda «' + t.termine + '»', '<p style="margin:0 0 8px">Scrivi cosa cambiare: la voce torna tra quelle da riscrivere e la nota viene inclusa nel file da mandare a Claude.</p><textarea id="wkNota" rows="5" style="width:100%">' + esc((v && v.nota) || '') + '</textarea>', [{ t: 'Rimanda con questa nota', f: function () {
    var nota = ($('wkNota') || {}).value || '';
    api('wikirimanda', { slug: WK.sel, nota: nota, bozza: WK.mod }).then(function (r) { wkMetti(r.voce); vistaDocente(); toast('Voce rimandata.'); }).catch(function (e) { toast(errMsg(e), true); });
  } }], true);
  setTimeout(function () { var n = $('wkNota'); if (n) n.focus(); }, 30);
}
function wkRitira() {
  var t = wkTermine(WK.sel);
  finestra('Ritirare «' + t.termine + '» dalla wiki?', '<p style="margin:0">La pagina della voce non sarà più visibile. La bozza resta qui e puoi riapprovarla quando vuoi.</p>', [{ t: 'Sì, ritira dalla wiki', warn: true, f: function () {
    api('wikiritira', { slug: WK.sel }).then(function (r) { wkMetti(r.voce); vistaDocente(); toast('Voce ritirata.'); }).catch(function (e) { toast(errMsg(e), true); });
  } }]);
}
function wkImporta(inp) {
  var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    var j; try { j = JSON.parse(r.result); } catch (e) { return toast('Il file non è un file di bozze valido.', true); }
    var n = (j && j.voci && j.voci.length) || 0;
    if (!n) return toast('Il file non contiene voci.', true);
    var manda = function (sovr) {
      wkInvia(j, { sovrascrivi: !!sovr, avviso: '' }).then(function (x) {
        WK.dati = null; WK.sel = null; WK.sporca = false; vistaDocente();
        finestra('Bozze importate', '<p style="margin:0">' + x.importate + (x.importate === 1 ? ' bozza importata' : ' bozze importate') + ': le trovi tra le voci «da rivedere».</p>' +
          (x.saltate.length ? '<p style="margin:8px 0 0">Non toccate perché già online: ' + esc(x.saltate.join(', ')) + '.</p>' : '') +
          (x.sconosciute.length ? '<p style="margin:8px 0 0;color:#A33A2A">Non trovate nel glossario: ' + esc(x.sconosciute.join(', ')) + '.</p>' : ''), [], 'chiudi');
      }).catch(function (e) { toast(errMsg(e), true); });
    };
    finestra('Importare ' + n + (n === 1 ? ' bozza?' : ' bozze?'), '<p style="margin:0">Dal file «' + esc(f.name) + '»' + (j.immagini ? ', con ' + Object.keys(j.immagini).length + ' immagini' : '') + '. Le bozze non vanno online: restano qui finché non le approvi. Le voci già online non cambiano.</p>', [{ t: 'Importa', f: function () { manda(false); } }]);
  };
  r.readAsText(f);
}
/* carica un file di bozze: prima le immagini una per una, poi le voci con gli id definitivi */
function wkInvia(j, o) {
  var ids = Object.keys(j.immagini || {}), mappa = {}, i = 0;
  var prossima = function () {
    if (i >= ids.length) return Promise.resolve();
    var k = ids[i++]; toast((o.avviso || '') + 'carico le immagini: ' + i + ' di ' + ids.length + '…');
    return api('wikiimmagine', { data: j.immagini[k] }).then(function (r) { mappa[k] = r.id; return prossima(); });
  };
  return prossima().then(function () {
    (j.voci || []).forEach(function (v) { ['figura', 'foto'].forEach(function (c) { if (v[c] && mappa[v[c].img]) v[c].img = mappa[v[c].img]; }); });
    return api('wikiimporta', { file: { voci: j.voci }, sovrascrivi: !!o.sovrascrivi, lotto: o.lotto || '' });
  });
}
/* bozze preparate da Claude e pubblicate con il sito: si caricano con un clic, una volta sola per area */
var WK_LOTTO = '20261211';
function wkPronte() { var l = (WK.dati && WK.dati.lotti) || {}; return [1, 2, 3, 4, 5, 6, 7, 8].filter(function (a) { return !l['claude-' + WK_LOTTO + '-a' + a]; }); }
function wkPronteHtml() {
  var p = wkPronte(); if (!p.length) return '';
  return '<div class="wkpronte"><div><b>Bozze di Claude pronte da caricare</b><span>' + (p.length === 8 ? 'Tutte le 8 aree (terze e quarta)' : 'Aree ' + p.join(', ')) + ': testi e tavole originali. Sostituiscono le bozze non ancora approvate; le voci online non cambiano.</span></div>' +
    '<button class="btn" onclick="wkCaricaPronte()">Carica le bozze</button></div>';
}
function wkCaricaPronte() {
  var p = wkPronte(); if (!p.length) return;
  finestra('Caricare le bozze di Claude?', '<p style="margin:0">Aree ' + p.join(', ') + ', con testi e tavole. Ci vuole qualche minuto: tieni aperta questa pagina finché non compare il messaggio di fine. Se si interrompe, ripremi il pulsante: riparte dalle aree mancanti.</p>', [{ t: 'Carica', f: function () {
    var tot = 0, i = 0;
    var area = function () {
      if (i >= p.length) return Promise.resolve();
      var a = p[i++];
      return fetch('/wiki-bozze/area' + a + '.json?v=' + WK_LOTTO, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('File dell\'area ' + a + ' non trovato.'); return r.json(); })
        .then(function (j) { return wkInvia(j, { avviso: 'Area ' + a + ': ', lotto: 'claude-' + WK_LOTTO + '-a' + a }); })
        .then(function (x) { tot += x.importate; return area(); });
    };
    area().then(function () {
      WK.dati = null; WK.sel = null; WK.sporca = false; vistaDocente();
      finestra('Bozze caricate', '<p style="margin:0">' + tot + ' bozze caricate con le loro tavole: le trovi tra le voci «da rivedere», area per area.</p>', [], 'chiudi');
    }).catch(function (e) { WK.dati = null; vistaDocente(); toast(errMsg(e), true); });
  } }]);
}
function wkEsporta() {
  var out = { voci: wkRighe().filter(function (r) { return r.st === 'rimandata'; }).map(function (r) { return Object.assign({ termine: r.t.termine, nota: r.v.nota }, r.v.bozza); }) };
  var url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  var a = document.createElement('a'); a.href = url; a.download = 'wiki-voci-da-riscrivere-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
