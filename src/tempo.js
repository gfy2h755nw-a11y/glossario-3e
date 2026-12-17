/* ===== Tempo in APP (17/12/2026): tempo di utilizzo di tutte le classi → classe → studente =====
   Dati dal server (azione tempoapp): per ogni studente i minuti giorno per giorno divisi per tipo.
   Il periodo (oggi, 7, 30 giorni, da sempre) vale per tutte le viste. Solo il prof. Cerrato. */
var TA = { q: null, carica: false, per: '30', classe: null, st: null, ord: 'tot', dir: -1 };
var TA_TIPI = [['app', 'App (scritto e consultazione)', '#1F5FA8'], ['quiz', 'Quiz', '#7B4FB5'], ['prep', 'Preparazione', '#2FA37E'], ['pub', 'Pagina pubblica', '#B5532A'], ['caccia', 'Caccia all\'errore', '#E3B341']];
var TA_PER = [['1', 'Oggi', 1], ['7', '7 giorni', 7], ['30', '30 giorni', 30], ['tutto', 'Da sempre', 0]];
function avviaTempo() { if (!TA.carica && (!TA.q || Date.now() - (TA.letto || 0) > 120000)) taRicarica(); }
function taRicarica() {
  TA.carica = true;
  return api('tempoapp').then(function (d) { TA.q = d; TA.letto = Date.now(); TA.carica = false; if (S.pag === 'tempo') vistaDocente(); }).catch(function (e) { TA.carica = false; toast(errMsg(e), true); });
}
function taGiorni() {
  var n = TA_PER.filter(function (p) { return p[0] === TA.per; })[0][2], out = [], o = TA.q.oggi.split('-');
  var base = new Date(+o[0], +o[1] - 1, +o[2], 12);
  if (!n) { var min = TA.q.oggi; TA.q.studenti.forEach(function (s) { Object.keys(s.gg).forEach(function (g) { if (g < min) min = g; }); }); var m = min.split('-'); n = Math.round((base - new Date(+m[0], +m[1] - 1, +m[2], 12)) / 86400000) + 1; }
  for (var k = n - 1; k >= 0; k--) { var d = new Date(base); d.setDate(d.getDate() - k); out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
  return out;
}
function taSomma(lista, gg) {
  var r = { tot: 0, oggi: 0, att: 0, giorni: 0, serie: gg.map(function () { return 0; }) };
  TA_TIPI.forEach(function (t) { r[t[0]] = 0; });
  lista.forEach(function (s) {
    var usato = 0;
    gg.forEach(function (g, i) { var x = s.gg[g]; if (!x) return; TA_TIPI.forEach(function (t) { r[t[0]] += x[t[0]] || 0; }); r.tot += x.tot || 0; r.serie[i] += x.tot || 0; if (x.tot) { usato = 1; r.giorni++; } });
    if (usato) r.att++;
    var o = s.gg[TA.q.oggi]; r.oggi += (o && o.tot) || 0;
  });
  return r;
}
function taHm(m) { m = Math.round(m || 0); var h = Math.floor(m / 60), x = m % 60; return h >= 10 ? h + ' h' : h ? h + ' h' + (x ? ' ' + x + ' min' : '') : x + ' min'; }
function taUltimo(s) { if (!s.ultimo) return 'mai'; var d = new Date(s.ultimo), g = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000); return g <= 0 ? 'oggi alle ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : g === 1 ? 'ieri' : g + ' giorni fa'; }
function taMini(r, w) { var t = Math.max(0.1, r.tot ? TA_TIPI.reduce(function (a, x) { return a + r[x[0]]; }, 0) : 0.1); return '<span style="display:flex;width:' + (w || '110px') + ';height:9px;border-radius:5px;overflow:hidden;background:#E6EBF0">' + TA_TIPI.map(function (x) { return '<i style="display:block;height:100%;width:' + (r[x[0]] / t * 100) + '%;background:' + x[2] + '"></i>'; }).join('') + '</span>'; }

function paginaTempo() {
  if (!TA.q) return '<section class="card">' + scheletro(4) + '</section>';
  var gg = taGiorni(), per = TA_PER.filter(function (p) { return p[0] === TA.per; })[0][1];
  var cr = ['<button class="btn sec tb" style="border:0;padding:4px 2px;color:#1F5FA8" onclick="TA.classe=null;TA.st=null;vistaDocente()">Tutte le classi</button>'];
  if (TA.classe) cr.push(TA.st ? '<button class="btn sec tb" style="border:0;padding:4px 2px;color:#1F5FA8" onclick="TA.st=null;vistaDocente()">' + esc(TA.classe) + '</button>' : '<b>' + esc(TA.classe) + '</b>');
  var stud = TA.st ? TA.q.studenti.filter(function (s) { return s.key === TA.st; })[0] : null;
  if (stud) cr.push('<b>' + esc(stud.nome) + '</b>');
  var h = '<section class="card" style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap"><nav class="row" style="gap:6px" aria-label="Percorso">' + cr.join('<span class="muted">›</span>') + '</nav>' +
    '<div class="row" style="gap:6px"><div role="group" aria-label="Periodo" style="display:inline-flex;border:1px solid #DCE2E8;border-radius:12px;padding:3px;gap:2px">' + TA_PER.map(function (p) { var on = TA.per === p[0]; return '<button aria-pressed="' + on + '" onclick="TA.per=\'' + p[0] + '\';vistaDocente()" style="border:0;border-radius:9px;padding:7px 12px;font-weight:700;font-size:14px;background:' + (on ? '#15212B' : 'transparent') + ';color:' + (on ? '#fff' : '#5B6670') + '">' + p[1] + '</button>'; }).join('') + '</div><button class="btn sec tb" onclick="taRicarica()">Aggiorna</button></div></section>';
  var lista = stud ? [stud] : TA.classe ? TA.q.studenti.filter(function (s) { return s.classe === TA.classe; }) : TA.q.studenti;
  var r = taSomma(lista, gg), n = lista.length;
  // numeri principali
  var k;
  if (stud) { var cl = TA.q.studenti.filter(function (s) { return s.classe === stud.classe; }), med = taSomma(cl, gg).tot / Math.max(1, cl.length);
    k = [['Tempo totale', taHm(r.tot), per.toLowerCase()], ['Giorni di utilizzo', r.giorni, 'nel periodo'], ['Media al giorno', taHm(r.tot / Math.max(1, r.giorni)), 'nei giorni di utilizzo'], ['Oggi', taHm(r.oggi), (r.tot >= med ? 'sopra' : 'sotto') + ' la media della classe (' + taHm(med) + ')']]; }
  else k = [['Tempo totale', taHm(r.tot), per.toLowerCase()], ['Media per studente', taHm(r.tot / Math.max(1, n)), n + ' studenti'], ['Studenti attivi', r.att + ' su ' + n, Math.round(r.att / Math.max(1, n) * 100) + '% ha usato l\'app'], ['Oggi', taHm(r.oggi), 'fino a questo momento']];
  h += '<h1 style="margin:4px 0 0;font-size:clamp(26px,5vw,34px)">' + (stud ? esc(stud.nome) + ' <span class="muted" style="font-size:.6em">' + esc(stud.classe) + '</span>' : TA.classe ? 'Classe ' + esc(TA.classe) : 'Tempo in APP') + '</h1>';
  h += '<section class="kpis" style="margin:0">' + k.map(function (x) { return '<div class="card kcard"><div class="kl">' + x[0] + '</div><div class="kv">' + x[1] + '</div><div class="muted ks">' + esc(x[2]) + '</div></div>'; }).join('') + '</section>';
  // ripartizione e grafico
  var t = Math.max(0.1, TA_TIPI.reduce(function (a, x) { return a + r[x[0]]; }, 0));
  var rip = '<section class="card stack" style="gap:10px"><h2 class="h2s" style="margin:0">Dove va il tempo</h2><div style="display:flex;height:22px;border-radius:11px;overflow:hidden;background:#E6EBF0">' + TA_TIPI.map(function (x) { return '<i title="' + x[1] + '" style="display:block;height:100%;width:' + (r[x[0]] / t * 100) + '%;background:' + x[2] + '"></i>'; }).join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:6px 14px;font-size:14px">' + TA_TIPI.map(function (x) { return '<div class="row" style="gap:8px;flex-wrap:nowrap"><i style="width:12px;height:12px;border-radius:3px;flex:none;background:' + x[2] + '"></i><span>' + x[1] + '</span><b style="margin-left:auto">' + taHm(r[x[0]]) + '</b></div>'; }).join('') + '</div>' +
    '<p class="muted" style="margin:0;font-size:12.5px">Le voci si possono sovrapporre (es. app e quiz aperti insieme): il tempo totale le conta una volta sola.</p></section>';
  var gra;
  if (gg.length === 1) gra = '<section class="card stack" style="gap:8px"><h2 class="h2s" style="margin:0">Oggi</h2><p class="muted" style="margin:0">Scegli «7 giorni» o «30 giorni» per l\'andamento giorno per giorno.</p><div class="kv" style="font-size:40px">' + taHm(r.tot) + '</div></section>';
  else {
    var ser = r.serie.length > 60 ? r.serie.slice(-60) : r.serie, gl = gg.slice(-ser.length), mx = Math.max.apply(null, [1].concat(ser));
    var lab = function (g) { var x = g.split('-'); return new Date(+x[0], +x[1] - 1, +x[2]).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }); };
    gra = '<section class="card stack" style="gap:8px"><h2 class="h2s" style="margin:0">Giorno per giorno</h2><div style="display:flex;align-items:flex-end;gap:2px;height:150px;border-bottom:1px solid #DCE2E8">' + ser.map(function (v, i) { return '<div title="' + lab(gl[i]) + ': ' + taHm(v) + '" style="flex:1;min-height:2px;border-radius:3px 3px 0 0;height:' + (v / mx * 100) + '%;background:' + (gl[i] === TA.q.oggi ? '#E3B341' : '#1F5FA8') + '"></div>'; }).join('') + '</div>' +
      '<div class="row" style="justify-content:space-between;font-size:12px" ><span class="muted">' + lab(gl[0]) + '</span><span class="muted">oggi</span></div>' + (r.serie.length > 60 ? '<p class="muted" style="margin:0;font-size:12.5px">Il grafico mostra gli ultimi 60 giorni; i totali contano tutto il periodo.</p>' : '') + '</section>';
  }
  h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px">' + rip + gra + '</div>';
  // elenco: classi, studenti o sessioni
  if (!TA.classe) {
    h += '<section class="card stack" style="gap:10px"><h2 class="h2s" style="margin:0">Le classi</h2><p class="muted" style="margin:0;font-size:14px">Tocca una classe per vedere il suo tempo e i suoi studenti.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px">' + TA.q.classi.map(function (c) {
      var L2 = TA.q.studenti.filter(function (s) { return s.classe === c; }), x = taSomma(L2, gg);
      return '<button class="card" onclick="TA.classe=\'' + esc(c) + '\';TA.st=null;vistaDocente();window.scrollTo(0,0)" style="text-align:left;display:grid;gap:6px;cursor:pointer"><span style="font-family:Archivo,Arial,sans-serif;font-weight:900;font-size:26px">' + esc(c) + '</span><span style="font-family:Archivo,Arial,sans-serif;font-weight:800;font-size:22px;color:#1F5FA8">' + taHm(x.tot) + '</span><span class="muted" style="font-size:14px">' + L2.length + ' studenti · media ' + taHm(x.tot / Math.max(1, L2.length)) + ' · ' + x.att + ' attivi</span>' + taMini(x, '100%') + '<span style="font-size:13px;color:#1F5FA8;font-weight:700">Apri la classe →</span></button>';
    }).join('') + '</div></section>';
  } else if (!stud) {
    var righe = lista.map(function (s) { var x = taSomma([s], gg); x.nome = s.nome; x.s = s; return x; });
    righe.sort(function (a, b) { return TA.dir * (TA.ord === 'nome' ? String(a.nome).localeCompare(String(b.nome)) : (a[TA.ord] - b[TA.ord])); });
    var th = function (c, l) { return '<th><button onclick="taOrdina(\'' + c + '\')" style="border:0;background:none;font-weight:700;padding:0;color:' + (TA.ord === c ? '#15212B' : '#5B6670') + '"' + (TA.ord === c ? ' aria-sort="' + (TA.dir < 0 ? 'descending' : 'ascending') + '"' : '') + '>' + l + (TA.ord === c ? (TA.dir < 0 ? ' ↓' : ' ↑') : '') + '</button></th>'; };
    h += '<section class="card stack" style="gap:8px"><h2 class="h2s" style="margin:0">Studenti</h2><p class="muted" style="margin:0;font-size:14px">Tocca un\'intestazione per ordinare, una riga per aprire lo studente.</p><div style="overflow-x:auto"><table class="tbl"><thead><tr>' + th('nome', 'Studente') + th('tot', 'Tempo totale') + th('oggi', 'Oggi') + th('giorni', 'Giorni') + '<th>Ripartizione</th><th>Ultimo uso</th></tr></thead><tbody>' +
      righe.map(function (x) { return '<tr tabindex="0" style="cursor:pointer" onclick="TA.st=\'' + esc(x.s.key) + '\';vistaDocente();window.scrollTo(0,0)" onkeydown="if(event.key===\'Enter\')this.click()"><td><b>' + esc(x.nome) + '</b></td><td><b>' + taHm(x.tot) + '</b></td><td>' + (x.oggi ? taHm(x.oggi) : '—') + '</td><td>' + x.giorni + '</td><td>' + taMini(x) + '</td><td class="muted">' + taUltimo(x.s) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  } else {
    var col = {}; TA_TIPI.forEach(function (x) { col[x[0]] = x; });
    h += '<section class="card stack" style="gap:6px"><h2 class="h2s" style="margin:0">Ultime sessioni</h2>' + (stud.ses.length ? stud.ses.map(function (x) {
      var d = new Date(x.i), c = col[x.t];
      return '<div class="row" style="justify-content:space-between;border-bottom:1px solid #DCE2E8;padding:6px 0;font-size:14.5px"><span>' + d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) + ' alle ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + ' · <span style="display:inline-block;border-radius:999px;padding:1px 9px;font-size:12.5px;font-weight:700;color:#fff;background:' + c[2] + '">' + c[1].split(' (')[0] + '</span></span><b>' + (x.m < 1 ? '< 1 min' : taHm(x.m)) + '</b></div>'; }).join('') : '<p class="muted" style="margin:0">Nessuna sessione registrata.</p>') + '</section>';
  }
  return h;
}
function taOrdina(c) { if (TA.ord === c) TA.dir = -TA.dir; else { TA.ord = c; TA.dir = c === 'nome' ? 1 : -1; } vistaDocente(); }
