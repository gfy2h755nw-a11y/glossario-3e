/* ===== Caccia all'errore: sezione del prof. Cerrato =====
   Impostazioni (classi, scadenze, minuti extra, avvio), schede (solo voci wiki approvate: versioni preparate da Claude,
   controllo rapido), assegnazione, andamento con metriche, riassunti (griglia, coerenza, replay), interrogazione, report. */
var CC = { tab: 'imposta', q: null, carica: false, ver: null, det: null, inter: null, risp: null, filtroCl: 'tutte', filtroSt: 'controllo', replay: null };
var CC_TABS = [['imposta', 'Impostazioni'], ['schede', 'Schede'], ['assegna', 'Assegnazione'], ['andamento', 'Andamento'], ['riassunti', 'Riassunti'], ['interroga', 'Interroga'], ['report', 'Report']];
var CC_FASI = ['Esclusi', 'Fase 1 · caccia', 'Fase 2 · studio', 'Fase 3 · riassunto', 'Fase 4 · interrogazione'];

function paginaCaccia() {
  var tabs = '<nav class="ptabs" aria-label="Caccia all\'errore">' + CC_TABS.map(function (t) { return '<button class="ptab' + (CC.tab === t[0] ? ' on' : '') + '" onclick="ccTab(\'' + t[0] + '\')"' + (CC.tab === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</button>'; }).join('') + '</nav>';
  if (!CC.q) return tabs + '<section class="card"><p class="muted" style="margin:0">Caricamento della caccia all\'errore…</p></section>';
  var f = { imposta: ccImposta, schede: ccSchede, assegna: ccAssegna, andamento: ccAndamento, riassunti: ccRiassunti, interroga: ccInterroga, report: ccReport }[CC.tab] || ccImposta;
  return tabs + ccStato() + f();
}
function avviaCaccia() { if (!CC.q && !CC.carica) ccRicarica(); }
function ccRicarica() {
  CC.carica = true;
  return api('cacciaquadro').then(function (d) { CC.q = d; CC.carica = false; if (S.pag === 'caccia') vistaDocente(); }).catch(function (e) { CC.carica = false; toast(errMsg(e), true); });
}
function ccTab(t) { CC.tab = t; CC.ver = null; if (t !== 'riassunti') CC.det = null; vistaDocente(); window.scrollTo(0, 0); }
function ccAgg(d) { CC.q = d; vistaDocente(); }
function ccData(iso) { if (!iso) return '—'; var d = new Date(iso); return d.toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
function ccLocale(iso) { if (!iso) return ''; var d = new Date(iso), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
function ccPill(t, c) { return '<span style="display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700;background:' + c[0] + ';color:' + c[1] + '">' + t + '</span>'; }
var CC_C = { ok: ['#E5F3E6', '#2E7D32'], ko: ['#FBE9E7', '#B3261E'], acc: ['#E6EFF9', '#1F5FA8'], w: ['#FFF3DC', '#9A4A00'], n: ['#EEF1F4', '#5B6670'] };
function ccTermine(slug) { var x = (CC.q.elenco || []).filter(function (v) { return v.slug === slug; })[0]; return x ? x.termine : slug; }
function ccNum(x) { return x == null ? '—' : String(Math.round(x * 100) / 100).replace('.', ','); }

/* requisiti e stato in cima a ogni scheda */
function ccRequisiti() {
  var q = CC.q, C = q.cfg, R = [];
  var g3 = q.servono[3], g4 = q.servono[4];
  R.push([C.classi.length > 0, 'Classi scelte', C.classi.length ? C.classi.join(', ') : 'nessuna']);
  R.push([['f1', 'f2', 'f3', 'f4'].every(function (k) { return C.scad[k]; }), 'Scadenze delle 4 fasi', ['f1', 'f2', 'f3', 'f4'].map(function (k) { return C.scad[k] ? '✓' : '—'; }).join(' ')]);
  if (g3) R.push([q.schede[3].pronte >= g3, 'Schede pronte per le terze (voci wiki approvate e controllate)', q.schede[3].pronte + ' su ' + g3 + ' necessarie']);
  if (g4) R.push([q.schede[4].pronte >= g4, 'Schede pronte per la quarta (voci wiki approvate e controllate)', q.schede[4].pronte + ' su ' + g4 + ' necessarie']);
  var stud = q.studenti || [], asg = stud.filter(function (s) { return s.asg && s.asg.s.length === 5 && s.asg.x.length === 4; }).length;
  R.push([stud.length > 0 && asg === stud.length, 'Schede assegnate agli studenti', asg + ' su ' + stud.length]);
  return R;
}
function ccStato() {
  var C = CC.q.cfg, st = C.stato;
  var lab = st === 'attiva' ? ccPill('Attiva', CC_C.ok) : st === 'sospesa' ? ccPill('Sospesa', CC_C.w) : ccPill('In preparazione', CC_C.n);
  return '<section class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between"><div class="row" style="gap:10px"><b style="font-size:18px">Caccia all\'errore</b>' + lab + (st === 'attiva' && C.inizio ? '<span class="muted" style="font-size:14px">avviata ' + ccData(C.inizio) + '</span>' : '') + '</div>' +
    '<button class="btn sec tb" onclick="ccRicarica()">Aggiorna</button></section>';
}

/* ---------- impostazioni ---------- */
function ccImposta() {
  var q = CC.q, C = q.cfg, att = C.stato === 'attiva', R = ccRequisiti(), pronti = R.every(function (r) { return r[0]; });
  var h = '<section class="card stack"><h2 class="h2s" style="margin:0">Prima di partire</h2>' +
    '<p class="muted" style="margin:0">La caccia all\'errore diventa operativa solo con le voci della wiki <b>approvate</b>: le schede assegnate devono avere una versione con gli errori preparata e controllata sulla voce approvata in quel momento.</p>' +
    '<div class="stack" style="gap:6px">' + R.map(function (r) { return '<div class="row" style="gap:10px"><span style="font-size:18px;color:' + (r[0] ? '#2E7D32' : '#B3261E') + '">' + (r[0] ? '✓' : '✗') + '</span><span style="flex:1">' + r[1] + '</span><span class="muted" style="font-size:14px">' + esc(r[2]) + '</span></div>'; }).join('') + '</div>' +
    '<div class="row">' + (att ? '<button class="btn warn" onclick="ccAvvia(\'sospesa\')">Sospendi</button>' : '<button class="btn ok" onclick="ccAvvia()"' + (pronti ? '' : ' disabled') + '>' + (C.stato === 'sospesa' ? 'Riattiva' : 'Avvia la caccia all\'errore') + '</button>') + '</div></section>';
  h += '<section class="card stack"><h2 class="h2s" style="margin:0">Classi coinvolte</h2>' + (att ? '<p class="muted" style="margin:0">Ad attività avviata le classi non si cambiano.</p>' : '') +
    '<div class="row" style="gap:16px">' + q.classi.map(function (c) { return '<label class="row" style="gap:6px"><input type="checkbox" class="ccCl" value="' + esc(c.classe) + '"' + (C.classi.indexOf(c.classe) >= 0 ? ' checked' : '') + (att ? ' disabled' : '') + '> <b>' + esc(c.classe) + '</b> <span class="muted">(' + c.n + ' studenti · schede ' + (c.gruppo === 4 ? 'della quarta' : 'delle terze') + ')</span></label>'; }).join('') + '</div>' +
    '<h2 class="h2s" style="margin:8px 0 0">Scadenze delle fasi</h2><p class="muted" style="margin:0">Le vedono gli studenti fin dall\'inizio. Alla scadenza della fase l\'app calcola l\'esito.</p>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">' + [['f1', 'Fase 1 · caccia agli errori'], ['f2', 'Fase 2 · studio'], ['f3', 'Fase 3 · riassunto'], ['f4', 'Fase 4 · interrogazioni entro']].map(function (f) {
      return '<label class="stack" style="gap:4px"><span style="font-size:14px;font-weight:600">' + f[1] + '</span><input type="datetime-local" id="ccS' + f[0] + '" value="' + ccLocale(C.scad[f[0]]) + '"></label>'; }).join('') + '</div>' +
    '<div class="row"><button class="btn" onclick="ccSalvaImp()">Salva classi e scadenze</button></div></section>';
  var stud = q.studenti || [];
  if (stud.length) {
    h += '<section class="card stack"><h2 class="h2s" style="margin:0">Tempo in più per singoli studenti</h2><p class="muted" style="margin:0">Minuti aggiunti a ogni scheda della fase 1 e a ogni capitolo del riassunto. Lo studente vede solo il suo tempo, senza nessuna indicazione.</p>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Studente</th><th>Classe</th><th>Minuti in più</th></tr></thead><tbody>' + stud.map(function (s) {
        return '<tr><td>' + esc(s.nome) + '</td><td>' + esc(s.classe) + '</td><td><input type="number" min="0" max="60" step="1" class="ccEx" data-k="' + esc(s.key) + '" value="' + (s.extra || 0) + '" style="width:90px"></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="row"><button class="btn" onclick="ccSalvaExtra()">Salva i minuti in più</button></div></section>';
  }
  h += '<section class="card stack"><h2 class="h2s" style="margin:0">Fogli di accesso</h2><p class="muted" style="margin:0">Una pagina A4 per studente: QR personale che apre la caccia all\'errore, codice, scadenze delle 4 fasi e regole in breve. Stesso codice dell\'app del glossario.</p>' +
    '<div class="row"><select id="ccAccCl" aria-label="Classe"><option value="tutte">Tutte le classi</option>' + (C.classi || []).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select><button class="btn" onclick="ccStampaAccessi()"' + (C.classi.length ? '' : ' disabled') + '>Stampa i fogli di accesso</button></div></section>';
  h += '<section class="card stack"><h2 class="h2s" style="margin:0">Azzera</h2><p class="muted" style="margin:0">Cancella impostazioni, assegnazioni e percorso di tutti gli studenti. Le versioni delle schede restano.</p><div class="row"><button class="btn warn" onclick="ccAzzera()">Azzera la caccia all\'errore</button></div></section>';
  return h;
}
function ccSalvaImp() {
  var cl = Array.prototype.slice.call(document.querySelectorAll('.ccCl:checked')).map(function (x) { return x.value; }), sc = {};
  ['f1', 'f2', 'f3', 'f4'].forEach(function (k) { var v = $('ccS' + k).value; sc[k] = v ? new Date(v).toISOString() : ''; });
  var dati = { scad: sc }; if (CC.q.cfg.stato !== 'attiva') dati.classi = cl;
  api('cacciaimposta', dati).then(function (d) { toast('Impostazioni salvate'); ccAgg(d); }).catch(function (e) { toast(errMsg(e), true); });
}
function ccSalvaExtra() {
  var ex = {}; document.querySelectorAll('.ccEx').forEach(function (x) { ex[x.dataset.k] = Number(x.value) || 0; });
  api('cacciaimposta', { extra: ex }).then(function (d) { toast('Minuti in più salvati'); ccAgg(d); }).catch(function (e) { toast(errMsg(e), true); });
}
function ccAvvia(stato) {
  var go = function () { api('cacciaavvia', stato ? { stato: stato } : {}).then(function (d) { toast(stato ? 'Caccia all\'errore sospesa' : 'Caccia all\'errore avviata'); ccAgg(d); }).catch(function (e) { toast(errMsg(e), true); }); };
  if (stato) return go();
  finestra('Avviare la caccia all\'errore?', '<p style="margin:0">Gli studenti delle classi ' + esc(CC.q.cfg.classi.join(', ')) + ' la troveranno nell\'app. Dopo l\'avvio classi e schede assegnate non si cambiano più.</p>', [{ t: 'Sì, avvia', f: go }]);
}
function ccAzzera() {
  finestra('Azzerare tutto?', '<p style="margin:0">Si cancellano impostazioni, assegnazioni e il percorso di tutti gli studenti (schede, ripassi, riassunti, voti). Non si può annullare.</p><input id="ccAz" placeholder="Scrivi AZZERA per confermare" style="margin-top:10px;width:100%">', [{ t: 'Azzera definitivamente', warn: true, f: function () {
    api('cacciaazzera', { conferma: ($('ccAz') || {}).value || '' }).then(function () { toast('Caccia all\'errore azzerata'); ccRicarica(); }).catch(function (e) { toast(errMsg(e), true); });
  } }]);
}

/* ---------- schede: voci approvate, versioni, controllo rapido ---------- */
function ccSchede() {
  if (CC.ver) return ccControllo();
  var q = CC.q, g = function (n, t) { var x = q.schede[n]; return '<div class="card" style="flex:1;min-width:240px"><b>' + t + '</b><div class="stack" style="gap:4px;margin-top:8px;font-size:15px">' +
    [['Voci wiki approvate', x.approvate, '#15212B'], ['Pronte (controllate)', x.pronte, '#2E7D32'], ['Da controllare', x.controllo, '#9A4A00'], ['Senza versione', x.manca, '#5B6670'], ['Da rifare (voce modificata)', x.superate, '#B3261E']].map(function (r) { return '<div class="row" style="justify-content:space-between"><span>' + r[0] + '</span><b style="color:' + r[2] + '">' + r[1] + '</b></div>'; }).join('') + '</div></div>'; };
  var h = '<div class="row" style="align-items:stretch">' + g(3, 'Terze (3E e 3F)') + g(4, 'Quarta') + '</div>';
  h += '<section class="card stack"><h2 class="h2s" style="margin:0">Versioni con gli errori</h2>' +
    '<ol style="margin:0;padding-left:20px;line-height:1.6"><li>Scarica le voci approvate che non hanno ancora la versione con gli errori.</li><li>Manda il file a Claude: prepara le versioni (circa un errore ogni 15–20 parole, con 5 opzioni).</li><li>Importa il file che ti restituisce: l\'app controlla che ogni versione corrisponda alla voce approvata.</li><li>Fai il controllo rapido di ogni scheda.</li></ol>' +
    '<div class="row"><button class="btn sec" onclick="ccEsporta()">Scarica le voci da preparare</button><label class="btn" for="ccFile" style="cursor:pointer">Importa le versioni</label><input id="ccFile" type="file" accept=".json,application/json" style="display:none" onchange="ccImporta(this)"></div>' +
    '<p class="muted" style="margin:0;font-size:14px">Se modifichi una voce della wiki già pronta, la sua versione non vale più: la ritrovi tra quelle «da rifare».</p></section>';
  var el = (q.elenco || []).filter(function (v) { return CC.filtroSt === 'tutte' || v.stato === CC.filtroSt; });
  h += '<section class="card stack"><div class="row" style="justify-content:space-between"><h2 class="h2s" style="margin:0">Elenco delle schede</h2><select onchange="CC.filtroSt=this.value;vistaDocente()">' + [['controllo', 'Da controllare'], ['pronta', 'Pronte'], ['manca', 'Senza versione'], ['superata', 'Da rifare'], ['tutte', 'Tutte']].map(function (o) { return '<option value="' + o[0] + '"' + (CC.filtroSt === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
    (el.length ? '<div style="overflow-x:auto;max-height:520px"><table class="tbl"><thead><tr><th>Voce</th><th>Gruppo</th><th>Errori</th><th>Stato</th><th></th></tr></thead><tbody>' + el.map(function (v) {
      var s = { pronta: ccPill('pronta', CC_C.ok), controllo: ccPill('da controllare', CC_C.w), manca: ccPill('senza versione', CC_C.n), superata: ccPill('da rifare', CC_C.ko) }[v.stato];
      return '<tr><td>' + esc(v.termine) + '</td><td>' + (v.gruppo === 4 ? 'quarta' : 'terze') + '</td><td>' + (v.errori || '—') + '</td><td>' + s + '</td><td>' + (v.stato === 'controllo' || v.stato === 'pronta' ? '<button class="btn sec tb" onclick="ccApriVer(\'' + esc(v.slug) + '\')">' + (v.stato === 'pronta' ? 'Rivedi' : 'Controlla') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nessuna scheda in questo elenco.</p>') + '</section>';
  return h;
}
function ccEsporta() {
  api('cacciaesporta').then(function (d) {
    if (!d.schede.length) return toast('Nessuna voce approvata da preparare');
    var url = URL.createObjectURL(new Blob([JSON.stringify({ istruzioni: 'Per ogni scheda: riscrivi «testo» con circa un errore ogni 15-20 parole nella forma {{giusta|sbagliata|altra|altra|altra}}; il resto del testo identico.', schede: d.schede }, null, 1)], { type: 'application/json' }));
    var a = document.createElement('a'); a.href = url; a.download = 'caccia-voci-da-preparare-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    toast(d.schede.length + ' voci scaricate');
  }).catch(function (e) { toast(errMsg(e), true); });
}
function ccImporta(inp) {
  var f = inp.files && inp.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    var j; try { j = JSON.parse(r.result); } catch (e) { return toast('Il file non è valido.', true); }
    api('cacciaimporta', { file: j }).then(function (x) {
      finestra('Versioni importate', '<p style="margin:0"><b>' + x.importate + '</b> versioni importate: ora vanno controllate.</p>' + (x.scarti.length ? '<p style="margin:8px 0 4px"><b>' + x.scarti.length + ' scartate:</b></p><ul style="margin:0;padding-left:18px;max-height:240px;overflow:auto">' + x.scarti.map(function (s) { return '<li>' + esc(s.termine || s.slug || '?') + ': ' + esc(s.motivo) + '</li>'; }).join('') + '</ul>' : ''), [], 'chiudi');
      CC.filtroSt = 'controllo'; ccRicarica();
    }).catch(function (e) { toast(errMsg(e), true); });
  };
  r.readAsText(f); inp.value = '';
}
function ccApriVer(slug) { api('cacciaversione', { slug: slug }).then(function (d) { CC.ver = d; CC.ver.sc = (d.scarti || []).slice(); vistaDocente(); window.scrollTo(0, 0); }).catch(function (e) { toast(errMsg(e), true); }); }
function ccControllo() {
  var v = CC.ver, err = v.testo.filter(function (t) { return t.k === 'e'; });
  var testo = function (alterato) {
    var ps = [[]]; v.testo.forEach(function (t) { if (t.k === 'n') { ps.push([]); return; } var p = ps[ps.length - 1];
      if (t.k === 's') p.push(' '); else if (t.k === 'p' || t.k === 'w') p.push(esc(t.x));
      else { var via = v.sc.indexOf(t.e) >= 0; p.push('<mark style="background:' + (via ? '#EEF1F4' : alterato ? '#FBE9E7' : '#E5F3E6') + ';color:' + (via ? '#5B6670' : alterato ? '#B3261E' : '#2E7D32') + ';font-weight:700;border-radius:4px;padding:0 2px">' + esc(alterato && !via ? t.wrong : t.orig) + '<sup>' + (t.e + 1) + '</sup></mark>'); } });
    return ps.map(function (p) { return '<p style="margin:0 0 10px">' + p.join('') + '</p>'; }).join('');
  };
  return '<section class="card stack"><div class="row" style="justify-content:space-between"><button class="btn sec tb" onclick="CC.ver=null;vistaDocente()">← Elenco</button><b>' + esc(v.termine) + '</b>' + (v.ok ? ccPill('pronta', CC_C.ok) : ccPill('da controllare', CC_C.w)) + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;line-height:1.7"><div><div class="muted" style="font-size:13px;font-weight:700;margin-bottom:6px">LA TUA VOCE</div>' + testo(false) + '</div><div><div class="muted" style="font-size:13px;font-weight:700;margin-bottom:6px">COME LA VEDE LO STUDENTE</div>' + testo(true) + '</div></div></section>' +
    '<section class="card stack"><h2 class="h2s" style="margin:0">Errori (' + (err.length - v.sc.length) + ' validi)</h2><p class="muted" style="margin:0">Scarta quelli ambigui: la parola resta giusta nel testo e non conta. Servono almeno 3 errori validi.</p>' +
    '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>#</th><th>Nel testo</th><th>Giusta</th><th>Altre opzioni</th><th>Scarta</th></tr></thead><tbody>' + err.map(function (t) {
      return '<tr' + (v.sc.indexOf(t.e) >= 0 ? ' style="opacity:.5"' : '') + '><td>' + (t.e + 1) + '</td><td style="color:#B3261E;font-weight:700">' + esc(t.wrong) + '</td><td style="color:#2E7D32;font-weight:700">' + esc(t.orig) + '</td><td>' + t.opts.slice(2).map(esc).join(' · ') + '</td><td><input type="checkbox" onchange="ccScarta(' + t.e + ',this.checked)"' + (v.sc.indexOf(t.e) >= 0 ? ' checked' : '') + ' aria-label="Scarta l\'errore ' + (t.e + 1) + '"></td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="row"><button class="btn ok" onclick="ccConferma(true)">Approva la scheda</button><button class="btn sec" onclick="ccConferma(false)">Lascia da controllare</button></div></section>';
}
function ccScarta(e, si) { var i = CC.ver.sc.indexOf(e); if (si && i < 0) CC.ver.sc.push(e); if (!si && i >= 0) CC.ver.sc.splice(i, 1); vistaDocente(); }
function ccConferma(ok) {
  var slug = CC.ver.slug;
  api('cacciacontrolla', { slug: slug, scarti: CC.ver.sc, ok: ok }).then(function () {
    toast(ok ? 'Scheda approvata' : 'Salvata');
    return api('cacciaquadro');
  }).then(function (d) {
    CC.q = d; CC.ver = null;
    var prossima = (d.elenco || []).filter(function (v) { return v.stato === 'controllo' && v.slug !== slug; })[0];
    if (ok && prossima) return ccApriVer(prossima.slug);
    vistaDocente();
  }).catch(function (e) { toast(errMsg(e), true); });
}

/* ---------- assegnazione ---------- */
function ccAssegna() {
  var q = CC.q, C = q.cfg, att = C.stato === 'attiva', stud = q.studenti || [];
  var h = '<section class="card stack"><h2 class="h2s" style="margin:0">Assegnazione delle schede</h2><p class="muted" style="margin:0">Ogni studente riceve 5 schede per la caccia agli errori e 4 aggiuntive da studiare, tutte diverse da quelle dei compagni (terze tra le voci delle terze, quarta tra quelle della quarta). L\'app bilancia il numero di errori. Puoi cambiare una scheda con una pronta e libera.</p>' +
    (att ? '<p class="note warn" style="margin:0">Attività avviata: le schede non si cambiano più.</p>' : '<div class="row"><button class="btn" onclick="ccSuggerisci()">' + (stud.some(function (s) { return s.asg; }) ? 'Rifai l\'assegnazione' : 'Assegna le schede') + '</button></div>') + '</section>';
  if (!stud.length) return h + '<section class="card"><p class="muted" style="margin:0">Scegli prima le classi nelle impostazioni.</p></section>';
  var usate = {}; stud.forEach(function (s) { if (s.asg) s.asg.s.concat(s.asg.x).forEach(function (x) { usate[x] = 1; }); });
  var libere = function (g) { return (q.elenco || []).filter(function (v) { return v.stato === 'pronta' && v.gruppo === g && !usate[v.slug]; }); };
  h += '<section class="card stack"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Studente</th><th>Classe</th><th>Caccia agli errori (5)</th><th>Aggiuntive (4)</th></tr></thead><tbody>' + stud.map(function (s) {
    if (!s.asg) return '<tr><td>' + esc(s.nome) + '</td><td>' + esc(s.classe) + '</td><td colspan="2" class="muted">non assegnate</td></tr>';
    var g = /^4/.test(s.classe) ? 4 : 3, lib = libere(g);
    var cella = function (arr, da) { return arr.map(function (slug, k) {
      return '<div class="row" style="gap:6px;flex-wrap:nowrap"><span style="font-size:14px">' + esc(ccTermine(slug)) + '</span>' + (att ? '' : '<select style="font-size:12px;max-width:110px" aria-label="Cambia scheda" onchange="ccScambia(\'' + esc(s.key) + '\',' + (da + k) + ',this.value)"><option value="">cambia…</option>' + lib.slice(0, 80).map(function (v) { return '<option value="' + esc(v.slug) + '">' + esc(v.termine) + '</option>'; }).join('') + '</select>') + '</div>'; }).join(''); };
    return '<tr><td>' + esc(s.nome) + '</td><td>' + esc(s.classe) + '</td><td>' + cella(s.asg.s, 0) + '</td><td>' + cella(s.asg.x, 5) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  return h;
}
function ccSuggerisci() { api('cacciaassegna').then(function (d) { toast('Schede assegnate'); ccAgg(d); }).catch(function (e) { toast(errMsg(e), true); }); }
function ccScambia(key, k, slug) { if (!slug) return; api('cacciascambia', { key: key, k: k, slug: slug }).then(function (d) { toast('Scheda cambiata'); ccAgg(d); }).catch(function (e) { toast(errMsg(e), true); }); }

/* ---------- andamento e metriche ---------- */
function ccRighe() { var cl = CC.filtroCl; return (CC.q.studenti || []).filter(function (s) { return cl === 'tutte' || s.classe === cl; }); }
function ccFiltroClassi() { return '<select onchange="CC.filtroCl=this.value;vistaDocente()" aria-label="Classe"><option value="tutte">Tutte le classi</option>' + (CC.q.cfg.classi || []).map(function (c) { return '<option' + (CC.filtroCl === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>'; }
function ccFaseLab(s) {
  if (s.finale && s.finale.escluso) return ccPill('escluso fase ' + s.finale.escluso, CC_C.ko);
  if (s.fase == null) return ccPill('non avviata', CC_C.n);
  return ccPill(CC_FASI[s.fase] || '—', s.fase === 4 ? CC_C.ok : CC_C.acc);
}
function ccAndamento() {
  var R = ccRighe();
  if (!R.length) return '<section class="card"><p class="muted" style="margin:0">Nessuno studente: scegli le classi nelle impostazioni.</p></section>';
  var n = R.length, cnt = function (f) { return R.filter(f).length; }, med = function (arr) { arr = arr.filter(function (x) { return x != null; }); return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : null; };
  var k = [
    ['Studenti', n, CC.filtroCl === 'tutte' ? CC.q.cfg.classi.join(', ') : CC.filtroCl],
    ['Fase 1 superata', cnt(function (s) { return s.esito1 && s.esito1.passa; }) + ' / ' + cnt(function (s) { return s.esito1; }), 'media voto ' + ccNum(med(R.map(function (s) { return s.esito1 ? s.esito1.voto : null; })))],
    ['Schede risolte', R.reduce(function (a, s) { return a + s.f1.risolte; }, 0), 'errori trovati ' + Math.round(R.reduce(function (a, s) { return a + s.f1.trovati; }, 0) / Math.max(1, R.reduce(function (a, s) { return a + s.f1.errori; }, 0)) * 100) + '%'],
    ['Preparazione media', Math.round(med(R.filter(function (s) { return s.esito1 && s.esito1.passa; }).map(function (s) { return s.prep; })) || 0) + '%', cnt(function (s) { return s.esito2 && s.esito2.passa; }) + ' oltre il 60% a fine fase'],
    ['Capitoli consegnati', R.reduce(function (a, s) { return a + s.f3.cons; }, 0), cnt(function (s) { return s.f3.sospetti > 0; }) + ' studenti con segnalazioni'],
    ['Voto unico medio', ccNum(med(R.map(function (s) { return s.finale ? s.finale.voto : null; }))), cnt(function (s) { return s.finale && !s.finale.escluso; }) + ' completati · ' + cnt(function (s) { return s.finale && s.finale.escluso; }) + ' esclusi']
  ];
  var h = '<div class="row" style="justify-content:flex-end">' + ccFiltroClassi() + '</div><section class="kpis" style="margin:0">' + k.map(function (x) { return '<div class="card kcard"><div class="kl">' + x[0] + '</div><div class="kv">' + x[1] + '</div><div class="muted ks">' + esc(x[2]) + '</div></div>'; }).join('') + '</section>';
  // imbuto delle fasi
  var fasi = [['Fase 1', cnt(function (s) { return s.f1.aperte > 0; })], ['Fase 2', cnt(function (s) { return s.esito1 && s.esito1.passa; })], ['Fase 3', cnt(function (s) { return s.esito2 && s.esito2.passa; })], ['Fase 4', cnt(function (s) { return s.esito3 && s.esito3.passa; })], ['Interrogati', cnt(function (s) { return s.orale; })]];
  h += '<section class="card stack"><h2 class="h2s" style="margin:0">Quanti arrivano a ogni fase</h2>' + fasi.map(function (f) { return '<div class="row" style="gap:10px;flex-wrap:nowrap"><span style="width:90px;font-size:14px">' + f[0] + '</span><div style="flex:1;height:18px;background:#EEF1F4;border-radius:9px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(f[1] / n * 100) + '%;background:#1F5FA8"></i></div><b style="width:60px;text-align:right">' + f[1] + '/' + n + '</b></div>'; }).join('') + '</section>';
  h += '<section class="card stack"><h2 class="h2s" style="margin:0">Studenti</h2><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Studente</th><th>Fase</th><th>F1 schede</th><th>F1 voto</th><th>Preparazione</th><th>Capitoli</th><th>Riassunto</th><th>Orale</th><th>Voto unico</th><th></th></tr></thead><tbody>' + R.map(function (s) {
    return '<tr><td>' + esc(s.nome) + '<div class="muted" style="font-size:12px">' + esc(s.classe) + (s.extra ? ' · +' + s.extra + ' min' : '') + '</div></td><td>' + ccFaseLab(s) + '</td>' +
      '<td>' + s.f1.risolte + ' risolte / ' + s.f1.aperte + ' aperte<div class="muted" style="font-size:12px">' + s.f1.trovati + '/' + s.f1.errori + ' errori · ' + s.f1.falsi + ' falsi allarmi</div></td>' +
      '<td><b>' + (s.esito1 ? s.esito1.voto : '—') + '</b></td><td>' + (s.esito1 && s.esito1.passa ? '<b style="color:' + (s.prep >= 60 ? '#2E7D32' : '#B3261E') + '">' + s.prep + '%</b><div class="muted" style="font-size:12px">' + s.giorni + (s.giorni === 1 ? ' giorno · ' : ' giorni · ') + s.ripassi + (s.ripassi === 1 ? ' ripasso' : ' ripassi') + '</div>' : '—') + '</td>' +
      '<td>' + (s.esito2 && s.esito2.passa ? s.f3.cons + '/9' + (s.f3.sospetti ? ' ' + ccPill(s.f3.sospetti + ' ⚑', CC_C.w) : '') : '—') + '</td><td>' + (s.riass ? '<b>' + ccNum(s.riass.voto) + '</b>' : '—') + '</td><td>' + (s.orale ? '<b>' + ccNum(s.orale.voto) + '</b>' : '—') + '</td>' +
      '<td><b style="font-size:18px">' + (s.finale ? s.finale.voto : '—') + '</b></td><td><button class="btn sec tb" onclick="ccDettaglio(\'' + esc(s.key) + '\')">Dettaglio</button></td></tr>'; }).join('') + '</tbody></table></div></section>';
  if (CC.det) h += ccDettaglioHtml();
  return h;
}
function ccDettaglio(key, tab) { api('cacciadettaglio', { key: key }).then(function (d) { CC.det = d; if (tab) CC.tab = tab; vistaDocente(); var el = $('ccDet'); if (el) el.scrollIntoView({ block: 'start' }); }).catch(function (e) { toast(errMsg(e), true); }); }
function ccNome(key) { var s = (CC.q.studenti || []).filter(function (x) { return x.key === key; })[0]; return s ? s.nome + ' · ' + s.classe : key; }
function ccDettaglioHtml() {
  var d = CC.det;
  var h = '<section class="card stack" id="ccDet"><div class="row" style="justify-content:space-between"><h2 class="h2s" style="margin:0">' + esc(ccNome(d.key)) + '</h2><button class="btn sec tb" onclick="CC.det=null;vistaDocente()">Chiudi</button></div>';
  h += '<h3 style="margin:4px 0 0;font-size:17px">Fase 1 · caccia agli errori</h3><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Scheda</th><th>Esito</th><th>Errori trovati</th><th>Falsi allarmi</th><th>Tentativi</th><th>Minuti</th><th>Punti</th></tr></thead><tbody>' + d.f1.map(function (x) {
    return '<tr><td>' + esc(x.termine) + '</td><td>' + ({ risolta: ccPill('risolta', CC_C.ok), scaduta: ccPill('tempo scaduto', CC_C.w), corso: ccPill('in corso', CC_C.acc), chiusa: ccPill('non aperta', CC_C.n) }[x.st] || x.st) + '</td><td>' + x.trov + '/' + x.n + '</td><td>' + x.falsi + '</td><td>' + x.tent + '</td><td>' + x.min + '</td><td><b>' + x.punti + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
  if (d.esito1 && d.esito1.passa) {
    h += '<h3 style="margin:8px 0 0;font-size:17px">Fase 2 · studio — preparazione ' + d.prep + '%</h3><p class="muted" style="margin:0">' + d.ripassi + (d.ripassi === 1 ? ' ripasso' : ' ripassi') + ' in ' + d.giorni.length + (d.giorni.length === 1 ? ' giorno' : ' giorni') + (d.giorni.length ? ' (' + d.giorni.map(function (g) { return g.slice(8) + '/' + g.slice(5, 7); }).join(', ') + ')' : '') + '</p>' +
      '<div class="stack" style="gap:4px">' + d.perScheda.map(function (x) { var p = x.tot ? Math.round(x.sap / x.tot * 100) : 0; return '<div class="row" style="gap:10px;flex-wrap:nowrap"><span style="width:180px;font-size:14px">' + esc(x.termine) + '</span><div style="flex:1;height:12px;background:#EEF1F4;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:' + p + '%;background:' + (p >= 60 ? '#2E7D32' : '#1F5FA8') + '"></i></div><span style="width:60px;text-align:right;font-size:14px">' + x.sap + '/' + x.tot + '</span></div>'; }).join('') + '</div>';
  }
  if (d.caps.some(function (c) { return c.st !== 'chiuso'; })) h += '<h3 style="margin:8px 0 0;font-size:17px">Fase 3 · riassunto</h3>' + ccCapitoli(d);
  return h + '</section>';
}
function ccCoerenza(c) {
  if (!c.coerenza) return '';
  var z = c.coerenza, col = { coerente: CC_C.ok, parziale: CC_C.w, 'fuori tema': CC_C.ko, errori: CC_C.ko }[z.giudizio];
  return '<div class="row" style="gap:8px;font-size:13px">' + ccPill(z.giudizio === 'errori' ? 'errori noti' : z.giudizio, col) + '<span>pertinenza ' + z.pert + '%</span><span>punti chiave ' + z.presi.length + '/' + z.tot + '</span></div>' + (z.noti.length ? '<div style="font-size:13px;color:#B3261E">Ha scritto: ' + z.noti.map(esc).join(' · ') + '</div>' : '');
}
function ccCapitoli(d) {
  return d.caps.map(function (c) {
    if (c.st === 'chiuso') return '<div class="muted" style="font-size:14px">Capitolo ' + (c.k + 1) + ' · ' + esc(c.termine) + ': non scritto</div>';
    var R = c.reg || {}, usc = R.uscite || [];
    return '<details class="card" style="padding:12px"' + (c.sospetti.length ? ' open' : '') + '><summary style="cursor:pointer"><b>Capitolo ' + (c.k + 1) + ' · ' + esc(c.termine) + '</b> — ' + c.parole + ' parole ' + (c.st === 'consegnato' ? ccPill('consegnato', CC_C.ok) : c.st === 'perso' ? ccPill('non consegnato', CC_C.ko) : ccPill('in corso', CC_C.acc)) + (c.sospetti.length ? ' ' + ccPill('⚑ ' + c.sospetti.length, CC_C.w) : '') + '</summary>' +
      '<div class="stack" style="gap:8px;margin-top:10px">' + ccCoerenza(c) +
      (c.sospetti.length ? '<div class="note warn" style="margin:0">' + c.sospetti.map(esc).join(' · ') + '</div>' : '') +
      '<div style="white-space:pre-wrap;line-height:1.6;border-left:3px solid #DCE2E8;padding-left:10px">' + esc(c.testo || '') + '</div>' +
      '<div class="muted" style="font-size:13px">Tasti ' + (R.tasti || 0) + ' · cancellazioni ' + (R.canc || 0) + ' · pause lunghe ' + (R.pause || 0) + ' · inserimento più lungo ' + (R.maxIns || 0) + ' caratteri · uscite dall\'app ' + usc.length + (usc.length ? ' (' + usc.map(function (u) { return new Date(u.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + ' per ' + Math.round(u.ms / 1000) + ' s'; }).join(', ') + ')' : '') + (c.min != null ? ' · scritto in ' + c.min + ' min' : '') + '</div>' +
      '<div><button class="btn sec tb" onclick="ccReplay(\'' + esc(d.key) + '\',' + c.k + ')">Guarda il replay</button></div>' + (CC.replay && CC.replay.key === d.key && CC.replay.k === c.k ? ccReplayHtml() : '') + '</div></details>';
  }).join('');
}
function ccReplay(key, k) { api('cacciareplay', { key: key, k: k }).then(function (d) { CC.replay = { key: key, k: k, snap: d.snap, i: d.snap.length - 1, play: null }; vistaDocente(); }).catch(function (e) { toast(errMsg(e), true); }); }
function ccReplayHtml() {
  var R = CC.replay; if (!R.snap.length) return '<p class="muted" style="margin:0">Nessuna istantanea salvata.</p>';
  var s = R.snap[R.i];
  return '<div class="card stack" style="gap:8px;background:#F7F9FB"><div class="row" style="gap:10px"><button class="btn sec tb" onclick="ccPlay()">' + (R.play ? 'Pausa' : '▶ Riproduci') + '</button><input type="range" min="0" max="' + (R.snap.length - 1) + '" value="' + R.i + '" oninput="CC.replay.i=Number(this.value);ccReplayAgg()" style="flex:1" aria-label="Momento"><span id="ccRt" style="font-size:14px;width:80px;text-align:right">' + Math.floor(s[0] / 60) + ':' + String(s[0] % 60).padStart(2, '0') + '</span></div>' +
    '<div id="ccRx" style="white-space:pre-wrap;line-height:1.6;min-height:80px">' + esc(s[1]) + '</div><span class="muted" style="font-size:12px">Un\'istantanea ogni 15 secondi circa e a ogni rientro nell\'app.</span></div>';
}
function ccReplayAgg() { var R = CC.replay, s = R.snap[R.i]; if ($('ccRx')) { $('ccRx').textContent = s[1]; $('ccRt').textContent = Math.floor(s[0] / 60) + ':' + String(s[0] % 60).padStart(2, '0'); } }
function ccPlay() {
  var R = CC.replay; if (R.play) { clearInterval(R.play); R.play = null; return vistaDocente(); }
  if (R.i >= R.snap.length - 1) R.i = 0;
  R.play = setInterval(function () { if (!CC.replay || CC.replay.i >= CC.replay.snap.length - 1) { clearInterval(R.play); R.play = null; return; } CC.replay.i++; var r = document.querySelector('#ccDet input[type=range], #ccRias input[type=range]'); if (r) r.value = CC.replay.i; ccReplayAgg(); }, 700);
  vistaDocente();
}

/* ---------- riassunti: valutazione con la griglia ---------- */
var CC_GRIGLIA = [['c', 'Correttezza dei contenuti', 3], ['t', 'Uso dei termini tecnici', 3], ['l', 'Collegamenti fra le schede', 2], ['h', 'Chiarezza ed esposizione', 2]];
function ccRiassunti() {
  var R = ccRighe().filter(function (s) { return s.esito3 && s.esito3.passa; });
  var h = '<div class="row" style="justify-content:space-between"><span class="muted">Riassunti completi da valutare: ' + R.filter(function (s) { return !s.riass; }).length + ' · valutati: ' + R.filter(function (s) { return s.riass; }).length + '</span>' + ccFiltroClassi() + '</div>';
  if (!R.length) return h + '<section class="card"><p class="muted" style="margin:0">I riassunti compaiono qui alla chiusura della fase 3, per chi ha consegnato tutti i capitoli.</p></section>';
  h += '<section class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Studente</th><th>Segnalazioni</th><th>Voto</th><th></th></tr></thead><tbody>' + R.map(function (s) {
    return '<tr><td>' + esc(s.nome) + ' <span class="muted">' + esc(s.classe) + '</span></td><td>' + (s.f3.sospetti ? ccPill(s.f3.sospetti + ' capitoli', CC_C.w) : '—') + '</td><td><b>' + (s.riass ? ccNum(s.riass.voto) : '—') + '</b></td><td><button class="btn ' + (s.riass ? 'sec ' : '') + 'tb" onclick="ccDettaglio(\'' + esc(s.key) + '\',\'riassunti\')">' + (s.riass ? 'Rivedi' : 'Valuta') + '</button></td></tr>'; }).join('') + '</tbody></table></div></section>';
  if (CC.det) {
    var d = CC.det, g = (d.riass && d.riass.g) || {};
    h += '<section class="card stack" id="ccRias"><div class="row" style="justify-content:space-between"><h2 class="h2s" style="margin:0">' + esc(ccNome(d.key)) + '</h2><button class="btn sec tb" onclick="CC.det=null;vistaDocente()">Chiudi</button></div>' + ccCapitoli(d) +
      '<div class="card stack" style="background:#F7F9FB"><b>Griglia di valutazione</b>' + CC_GRIGLIA.map(function (x) {
        var op = ''; for (var v = 0; v <= x[2]; v += 0.5) op += '<option value="' + v + '"' + (Number(g[x[0]]) === v ? ' selected' : '') + '>' + ccNum(v) + '</option>';
        return '<label class="row" style="justify-content:space-between"><span>' + x[1] + ' (0–' + x[2] + ')</span><select class="ccG" data-k="' + x[0] + '" onchange="ccTotGriglia()">' + op + '</select></label>'; }).join('') +
      '<input id="ccNota" placeholder="Nota (facoltativa)" value="' + esc((d.riass && d.riass.nota) || '') + '"><div class="row" style="justify-content:space-between"><b>Voto del riassunto: <span id="ccTot">' + ccNum(d.riass ? d.riass.voto : 0) + '</span></b><button class="btn" onclick="ccSalvaRias()">Salva il voto</button></div></div></section>';
  }
  return h;
}
function ccTotGriglia() { var t = 0; document.querySelectorAll('.ccG').forEach(function (s) { t += Number(s.value) || 0; }); $('ccTot').textContent = ccNum(t); }
function ccSalvaRias() {
  var g = {}; document.querySelectorAll('.ccG').forEach(function (s) { g[s.dataset.k] = Number(s.value) || 0; });
  api('cacciariassunto', { key: CC.det.key, griglia: g, nota: $('ccNota').value }).then(function () { toast('Voto del riassunto salvato'); CC.det = null; ccRicarica(); }).catch(function (e) { toast(errMsg(e), true); });
}

/* ---------- interrogazione ---------- */
var CC_SCALA = { 9: 10, 8.5: 9, 8: 8, 7.5: 7, 7: 6, 6.5: 5.5, 6: 5, 5.5: 4.5 };
function ccInterroga() {
  var R = ccRighe().filter(function (s) { return s.esito3 && s.esito3.passa; });
  if (CC.inter) return ccCruscotto();
  var h = '<div class="row" style="justify-content:space-between"><span class="muted">Ammessi all\'interrogazione: ' + R.length + ' · interrogati: ' + R.filter(function (s) { return s.orale; }).length + '</span>' + ccFiltroClassi() + '</div>';
  if (!R.length) return h + '<section class="card"><p class="muted" style="margin:0">Qui compaiono gli studenti che hanno superato le prime tre fasi.</p></section>';
  return h + '<section class="card"><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Studente</th><th>F1</th><th>Preparazione</th><th>Riassunto</th><th>Orale</th><th></th></tr></thead><tbody>' + R.map(function (s) {
    return '<tr><td>' + esc(s.nome) + ' <span class="muted">' + esc(s.classe) + '</span></td><td>' + s.esito1.voto + '</td><td>' + s.prep + '%</td><td>' + (s.riass ? ccNum(s.riass.voto) : '—') + '</td><td><b>' + (s.orale ? ccNum(s.orale.voto) : '—') + '</b></td><td><button class="btn ' + (s.orale ? 'sec ' : '') + 'tb" onclick="ccApriInter(\'' + esc(s.key) + '\')">' + (s.orale ? 'Rivedi' : 'Interroga') + '</button></td></tr>'; }).join('') + '</tbody></table></div></section>';
}
function ccApriInter(key) { api('cacciadettaglio', { key: key }).then(function (d) { CC.inter = d; CC.risp = d.orale ? d.orale.r.slice() : d.punti.map(function () { return null; }); vistaDocente(); window.scrollTo(0, 0); }).catch(function (e) { toast(errMsg(e), true); }); }
function ccCruscotto() {
  var d = CC.inter, r = CC.risp, c = r.reduce(function (a, x) { return a + (x || 0); }, 0), tutte = r.every(function (x) { return x !== null; }), voto = CC_SCALA[c] || (c >= 9 ? 10 : 4);
  var sosp = d.caps.reduce(function (a, x) { return a + (x.sospetti && x.sospetti.length ? 1 : 0); }, 0);
  var h = '<section style="background:#15212B;color:#fff;border-radius:18px;padding:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px">' +
    '<div style="grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:22px">' + esc(ccNome(d.key)) + '</b><button class="btn sec tb" style="background:#22313D;color:#fff;border-color:#3A4B59" onclick="CC.inter=null;vistaDocente()">← Elenco</button></div>' +
    [['Caccia agli errori', d.esito1 ? d.esito1.voto : '—', d.esito1 ? d.esito1.ris + ' schede risolte su 5' : ''], ['Preparazione', d.prep + '%', d.ripassi + (d.ripassi === 1 ? ' ripasso' : ' ripassi') + ' in ' + d.giorni.length + (d.giorni.length === 1 ? ' giorno' : ' giorni')], ['Riassunto', d.riass ? ccNum(d.riass.voto) : 'da valutare', sosp ? sosp + ' capitoli segnalati' : 'nessuna segnalazione'], ['Interrogazione', tutte ? ccNum(voto) : '…', ccNum(c) + ' giuste su 9 · sufficienza con 7']].map(function (k) {
      return '<div style="background:#1D2C38;border-radius:14px;padding:12px"><div style="font-size:12px;color:#9FB0BF;font-weight:700">' + k[0] + '</div><div style="font-size:30px;font-weight:700;font-family:\'Space Grotesk\',Inter,sans-serif">' + k[1] + '</div><div style="font-size:12px;color:#C9D3DB">' + k[2] + '</div></div>'; }).join('') + '</section>';
  h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px">' + d.punti.map(function (p, i) {
    var b = function (v, t, cl) { return '<button class="btn ' + (r[i] === v ? cl : 'sec') + ' tb" onclick="ccRisp(' + i + ',' + v + ')">' + t + '</button>'; };
    return '<section class="card stack" style="gap:8px;border-top:6px solid ' + (r[i] === 1 ? '#2E7D32' : r[i] === 0.5 ? '#E3B341' : r[i] === 0 ? '#B3261E' : '#DCE2E8') + '"><div class="muted" style="font-size:12px;font-weight:700">SCHEDA ' + (i + 1) + (i >= 5 ? ' · aggiuntiva' : '') + '</div><b style="font-size:18px">' + esc(p.termine) + '</b>' +
      '<details><summary style="cursor:pointer;font-size:14px;color:#1F5FA8">Punti chiave (' + p.punti.length + ')</summary><ul style="margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5">' + p.punti.map(function (x) { return '<li>' + esc(x.f) + '</li>'; }).join('') + '</ul></details>' +
      '<div class="row" style="gap:6px">' + b(1, 'Giusta', 'ok') + b(0.5, 'Parziale', '') + b(0, 'Sbagliata', 'warn') + '</div></section>'; }).join('') + '</div>';
  h += '<section class="card row" style="justify-content:space-between;position:sticky;bottom:10px;z-index:5;box-shadow:0 8px 24px rgba(0,0,0,.12)"><input id="ccNotaO" placeholder="Nota (facoltativa)" value="' + esc((d.orale && d.orale.nota) || '') + '" style="flex:1;min-width:180px"><b>' + ccNum(c) + '/9 → voto ' + (tutte ? ccNum(voto) : '…') + '</b><button class="btn" onclick="ccSalvaInter()"' + (tutte ? '' : ' disabled') + '>Salva l\'interrogazione</button></section>';
  return h;
}
function ccRisp(i, v) { CC.risp[i] = v; vistaDocente(); }
function ccSalvaInter() {
  api('cacciainterroga', { key: CC.inter.key, risposte: CC.risp, nota: $('ccNotaO').value }).then(function (d) { toast('Interrogazione salvata: voto ' + ccNum(d.orale.voto) + (d.finale ? ' · voto unico ' + d.finale.voto : '')); CC.inter = null; ccRicarica(); }).catch(function (e) { toast(errMsg(e), true); });
}

/* ---------- report ---------- */
function ccTabella(R) {
  return R.map(function (s) {
    return [s.classe, s.nome, s.esito1 ? s.esito1.voto : '', s.f1.risolte, s.esito1 && s.esito1.passa ? s.prep + '%' : '', s.esito2 && s.esito2.passa ? s.f3.cons + '/9' : '', s.riass ? ccNum(s.riass.voto) : '', s.orale ? ccNum(s.orale.voto) : '', s.finale ? (s.finale.escluso ? 'escluso fase ' + s.finale.escluso : ccNum(s.finale.media)) : '', s.finale ? s.finale.voto : ''];
  });
}
var CC_INTEST = ['Classe', 'Studente', 'Voto fase 1', 'Schede risolte', 'Preparazione', 'Capitoli', 'Riassunto', 'Orale', 'Media pesata', 'Voto unico'];
function ccReport() {
  var R = ccRighe(), T = ccTabella(R);
  return '<div class="row" style="justify-content:space-between"><div class="row"><button class="btn" onclick="ccStampa()">Stampa il report</button><button class="btn sec" onclick="ccCsv()">Scarica per Excel (.csv)</button></div>' + ccFiltroClassi() + '</div>' +
    '<section class="card stack"><p class="muted" style="margin:0">Voto unico = caccia 30% + riassunto 20% + interrogazione 50%, arrotondato all\'intero (sopra ,5 si sale). Esclusi: 3 alla fase 1, 4 alla fase 2 o 3.</p><div style="overflow-x:auto"><table class="tbl"><thead><tr>' + CC_INTEST.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
    T.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i === 9 ? ' style="font-weight:700;font-size:17px"' : '') + '>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>';
}
function ccCsv() {
  var T = [CC_INTEST].concat(ccTabella(ccRighe())), csv = T.map(function (r) { return r.map(function (x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';'); }).join('\r\n');
  var url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), a = document.createElement('a');
  a.href = url; a.download = 'caccia-all-errore-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
}
function ccStampa() {
  var w = window.open('', '_blank'); if (!w) return toast('Il browser ha bloccato la finestra di stampa', true);
  var R = ccRighe(), T = ccTabella(R), per = {};
  R.forEach(function (s, i) { (per[s.classe] = per[s.classe] || []).push(T[i]); });
  var doc = '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Caccia all\'errore · report</title><style>body{font:12px/1.4 Arial,sans-serif;color:#15212B;margin:16mm}h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #CCD3DA;padding:4px 6px;text-align:left}th{background:#EEF1F4}td:last-child{font-weight:700}p{margin:0 0 8px;color:#5B6670}</style></head><body>' +
    '<h1>Caccia all\'errore · report</h1><p>Prof. Danilo Cerrato - Laboratorio Odontotecnico · ' + new Date().toLocaleDateString('it-IT') + '. Voto unico = caccia 30% + riassunto 20% + interrogazione 50%.</p>' +
    Object.keys(per).sort().map(function (c) { return '<h2>Classe ' + esc(c) + '</h2><table><thead><tr>' + CC_INTEST.slice(1).map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + per[c].map(function (r) { return '<tr>' + r.slice(1).map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }).join('') +
    '<script>setTimeout(function(){window.print()},300)<\/script></body></html>';
  w.document.open(); w.document.write(doc); w.document.close();
}

/* ---------- fogli di accesso: una pagina A4 per studente ---------- */
function ccStampaAccessi() {
  var cl = ($('ccAccCl') || {}).value || 'tutte', w = window.open('', '_blank');
  if (!w) { toast('Consenti le finestre popup per stampare', true); return; }
  w.document.write('<p style="font:16px Arial;margin:30px">Preparo i fogli di accesso…</p>');
  api('cacciaaccessi', { classe: cl }).then(function (d) {
    var host = location.origin.replace(/^https?:\/\//, ''), lista = d.studenti.filter(function (s) { return s.codice; });
    if (!lista.length) { w.close(); toast('Nessuno studente', true); return; }
    var dt = function (iso, ora) { if (!iso) return 'da fissare'; var x = new Date(iso).toLocaleString('it-IT', ora ? { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' } : { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome' }); return x.charAt(0).toUpperCase() + x.slice(1); };
    var fasi = [['1', 'Trova gli errori', '5 schede, una alla volta, ognuna con il suo tempo', 'Scade ' + dt(d.scad.f1, true)], ['2', 'Studia', 'ripassi sulle tue 9 schede: serve almeno il 60%', 'Scade ' + dt(d.scad.f2, true)], ['3', 'Riassunto', 'un capitolo per scheda, da 150 a 300 parole', 'Scade ' + dt(d.scad.f3, true)], ['4', 'Interrogazione', 'una domanda per scheda: sufficienza con 7 su 9', 'Entro ' + dt(d.scad.f4, false)]];
    var pagine = lista.map(function (a) {
      var link = location.origin + '/caccia?c=' + encodeURIComponent(a.codice);
      return '<section class="pg"><header>' + Poster.sigillo(17) + '<div><div class="sc">' + esc(firmaFogli()) + '</div><div class="pr">Caccia all\'errore · Classe ' + esc(a.classe) + '</div></div></header>' +
        '<div class="tit">Caccia all\'errore</div><div class="nome">' + esc(a.nome) + '</div><div class="gr">Classe ' + esc(a.classe) + ' · da casa, dal telefono o dal PC</div>' +
        '<table class="fasi">' + fasi.map(function (f) { return '<tr><td class="n">' + f[0] + '</td><td><b>' + f[1] + '</b><span>' + f[2] + '</span></td><td class="q">' + esc(f[3]) + '</td></tr>'; }).join('') + '</table>' +
        '<div class="acc"><div class="qr">' + qrSvg(link, 44) + '</div><div class="dati"><div class="lb">Indirizzo</div><div class="url">' + esc(host) + '/caccia</div><div class="lb" style="margin-top:3mm">Codice personale</div><div class="cod">' + esc(a.codice) + '</div><div class="nt"><b>Stesso codice dell\'app del glossario.</b> Inquadra il QR: entri direttamente.</div></div></div>' +
        '<div class="come"><b>Come funziona.</b> Nella fase 1 tocca le parole che ti sembrano sbagliate e scegli quella giusta fra 5: il tempo di ogni scheda corre anche se chiudi l\'app, e per passare servono almeno 3 schede risolte. Alla scadenza trovi nella tua cartella le schede corrette e 4 schede nuove da studiare. Nel riassunto non si possono consultare le schede né incollare testo, e la scrittura viene registrata. Le scadenze non si spostano: organizzati da subito.</div>' +
        '<div class="warn"><b>Codice e QR sono personali.</b> Non fotografarli e non darli a nessuno: quello che si fa con il tuo codice risulta tuo.</div>' +
        '<footer>' + esc(firmaFogli()) + '</footer></section>';
    }).join('');
    var css = '@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;color:#15212B;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.pg{width:210mm;height:297mm;padding:11mm 15mm 9mm;display:flex;flex-direction:column;page-break-after:always;break-after:page;overflow:hidden}.pg:last-child{page-break-after:auto;break-after:auto}' +
      'header{display:flex;gap:5mm;align-items:center;border-bottom:1.2pt solid #15212B;padding-bottom:2.5mm}.sc{font-family:Archivo,Arial,sans-serif;font-weight:800;font-size:14pt}.pr{font-size:10pt;color:#5B6976;margin-top:1mm}' +
      '.tit{font-family:Archivo,Arial,sans-serif;font-weight:800;font-size:12.5pt;letter-spacing:.14em;text-transform:uppercase;margin-top:6mm;color:#1F5FA8}' +
      '.nome{font-family:Archivo,Arial,sans-serif;font-weight:900;font-size:28pt;line-height:1.1;margin-top:1mm}.gr{align-self:flex-start;border-left:3mm solid #1F5FA8;padding:1mm 3mm;font-size:12pt;margin-top:2mm;background:#E6EFF9}' +
      '.fasi{width:100%;border-collapse:collapse;margin-top:5mm;font-size:10.5pt}.fasi td{padding:2.2mm 2mm;border-bottom:.5pt solid #DCE3E8;vertical-align:middle}.fasi td.n{width:9mm;font-family:Archivo,Arial,sans-serif;font-weight:900;font-size:15pt;color:#1F5FA8}.fasi b{display:block;font-size:11.5pt}.fasi span{color:#5B6976;font-size:9.5pt}.fasi td.q{text-align:right;font-weight:700;white-space:nowrap}' +
      '.acc{display:flex;gap:8mm;align-items:center;margin-top:5mm}.qr{padding:3mm;border:1.4pt solid #1F5FA8;border-radius:3mm;flex:none}.qr svg{display:block;width:44mm;height:44mm}' +
      '.dati{flex:1}.lb{font-size:9pt;color:#5B6976;text-transform:uppercase;letter-spacing:.08em}.url{font-weight:700;font-size:17pt;margin-top:.5mm}' +
      '.cod{font-family:"Courier New",monospace;font-weight:700;font-size:26pt;letter-spacing:.2em;margin-top:.5mm}.nt{display:inline-block;font-size:10pt;padding:1mm 3mm;border-radius:2mm;margin-top:2mm;background:#E6EFF9;color:#174A85}' +
      '.come{margin-top:5mm;font-size:10.5pt;line-height:1.42;background:#F2F5F7;border-left:1.2mm solid #1F5FA8;border-radius:0 2mm 2mm 0;padding:3mm 4.5mm}' +
      '.warn{margin-top:auto;border:1pt solid #E5B9B4;background:#FBEDEB;border-radius:2mm;padding:2.5mm 3.5mm;font-size:10pt}footer{margin-top:3mm;font-size:9pt;color:#5B6976;text-align:right}';
    w.document.open();
    w.document.write('<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Accessi caccia all\'errore ' + esc(cl === 'tutte' ? (CC.q.cfg.classi || []).join('-') : cl) + '</title><style>' + cssFonti(location.origin) + css + '</style></head><body>' + pagine +
      scriptStampa('document.body.setAttribute("data-pronto","1");setTimeout(function(){window.print()},400)') + '</body></html>');
    w.document.close();
  }).catch(function (e) { w.close(); toast(errMsg(e), true); });
}
