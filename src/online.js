/* ---------- «Collegati ora»: gli studenti collegati in tempo reale, 3E, 3F e 4E insieme (11/12/2026) ----------
   Solo il prof. Cerrato. Si aggiorna da sola ogni 20 secondi mentre la pagina è aperta e in primo piano.
   Collegato = un segnale negli ultimi 3 minuti (l'app, il quiz e la pagina pubblica ne mandano uno al minuto;
   la preparazione solo se lo studente sta davvero lavorando). Dati e notifiche: netlify/functions/lib/online.js */
var ONL_VIVO = 3 * 60 * 1000, ONL_OGNI = 20000;
var ONL_DOVE = { app: ['App', '#1F5F8B'], quiz: ['Quiz', '#2E7D32'], allena: ['Preparazione all\'interrogazione', '#7A4FA0'], pubblica: ['Pagina pubblica', '#B5532A'], caccia: ['Caccia all\'errore', '#0E7C7B'] };
function contaOnline() { var o = S.onl; if (!o) return 0; var d = o.ora + (Date.now() - o._t); return (o.righe || []).filter(function (r) { return d - r.t <= ONL_VIVO; }).length; }
function paginaOnline() {
  return '<section class="card stack" id="onlBox"><h2 style="margin:0;font-size:22px">Studenti collegati adesso</h2><p class="muted" style="margin:0">Carico…</p></section>' +
    '<section class="card stack" id="onlAvvisi"></section>';
}
function avviaOnline() {
  if (S.onl) disegnaOnline();
  caricaOnline();
  clearInterval(S._onlT);
  S._onlT = setInterval(function () {
    if (S.pag !== 'online' || !$('onlBox')) { clearInterval(S._onlT); S._onlT = null; return; }
    if (document.visibilityState === 'visible') caricaOnline(); else disegnaOnline();
  }, ONL_OGNI);
}
function caricaOnline() {
  return api('online', {}).then(function (x) { x._t = Date.now(); S.onl = x; disegnaOnline(); })
    .catch(function (e) { var b = $('onlBox'); if (b && !S.onl) b.innerHTML = '<p class="note warn" style="margin:0">' + esc(errMsg(e)) + '</p>'; });
}
function minOnl(ms) { var m = Math.max(0, Math.round(ms / 60000)); return m < 1 ? 'meno di 1 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); }
function disegnaOnline() {
  var b = $('onlBox'), o = S.onl; if (!b || !o) return;
  var ora = o.ora + (Date.now() - o._t), righe = (o.righe || []).slice();
  var vivi = righe.filter(function (r) { return ora - r.t <= ONL_VIVO; }), usciti = righe.filter(function (r) { return ora - r.t > ONL_VIVO; });
  // le classi: sempre quelle con qualcuno collegato o uscito da poco, nell'ordine 3E, 3F, 4E…
  var classi = {}; righe.forEach(function (r) { classi[r.classe || '—'] = 1; });
  var ord = Object.keys(classi).sort(function (a, c) { return a.localeCompare(c, 'it', { numeric: true }); });
  var h = '<div class="onlhead"><h2 style="margin:0;font-size:22px">Studenti collegati adesso</h2>' +
    '<span class="onlvivo"><i></i>' + vivi.length + (vivi.length === 1 ? ' collegato' : ' collegati') + ' · aggiornato alle ' + new Date(ora).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Rome' }) + '</span></div>';
  if (!righe.length) h += '<p style="margin:0">Nessuno studente collegato nelle ultime 3 ore.</p>';
  h += '<div class="onlgrid">' + ord.map(function (c) {
    var v = vivi.filter(function (r) { return (r.classe || '—') === c; }).sort(function (a, z) { return z.dal - a.dal; });
    return '<div class="onlcl"><div class="onlclt"><b>' + esc(c) + '</b><span>' + v.length + (v.length === 1 ? ' collegato' : ' collegati') + '</span></div>' +
      (v.length ? v.map(function (r) {
        var D = ONL_DOVE[r.dove] || ONL_DOVE.app;
        return '<div class="onlr"><span class="onlpt"></span><div class="onltx"><b>' + esc(r.nome) + '</b><span><em style="--c:' + D[1] + '">' + esc(D[0]) + '</em> · da ' + minOnl(ora - r.dal) +
          (r.disp ? ' · ' + esc(r.disp) : '') + (r.accessiOggi > 1 ? ' · ' + r.accessiOggi + 'º accesso oggi' : '') + '</span></div></div>';
      }).join('') : '<p class="muted" style="margin:6px 0 0;font-size:14px">Nessuno collegato</p>') + '</div>';
  }).join('') + '</div>';
  if (usciti.length) {
    usciti.sort(function (a, z) { return z.t - a.t; });
    h += '<details class="onlusc"' + (S.onlUsc ? ' open' : '') + ' ontoggle="S.onlUsc=this.open"><summary>Usciti nelle ultime 3 ore (' + usciti.length + ')</summary>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Studente</th><th>Classe</th><th>Dove</th><th>Collegato</th><th>Uscito</th></tr></thead><tbody>' +
      usciti.map(function (r) {
        var D = ONL_DOVE[r.dove] || ONL_DOVE.app, hh = function (t) { return new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }); };
        return '<tr><td>' + esc(r.nome) + '</td><td>' + esc(r.classe) + '</td><td>' + esc(D[0]) + '</td><td>' + hh(r.dal) + ' · ' + minOnl(r.t - r.dal) + '</td><td>' + hh(r.t) + '</td></tr>';
      }).join('') + '</tbody></table></div></details>';
  }
  h += '<p class="muted" style="margin:0;font-size:13px">Si aggiorna da sola ogni 20 secondi. Uno studente risulta collegato se ha l\'app, il quiz o la pagina pubblica aperti in primo piano, o se sta lavorando alla preparazione all\'interrogazione.</p>';
  b.innerHTML = h;
  disegnaAvvisiOnline();
  aggiornaBadgeOnline();
}
function aggiornaBadgeOnline() { var n = contaOnline(); document.querySelectorAll('[data-tab="online"] .pbd').forEach(function (x) { x.textContent = n; }); }
function disegnaAvvisiOnline() {
  var b = $('onlAvvisi'), o = S.onl; if (!b || !o) return;
  var h = '<h3 style="margin:0;font-size:18px">Notifica quando uno studente si collega</h3>' +
    '<label class="onlsw"><input type="checkbox" id="onlChk"' + (o.avvisi ? ' checked' : '') + ' onchange="impostaAvvisiOnline(this)"> <span>Avvisami sul telefono ogni volta che uno studente entra nell\'app, nel quiz, nella preparazione o nella pagina pubblica</span></label>' +
    '<p class="muted" style="margin:0;font-size:13.5px">Arriva una notifica a ogni nuovo collegamento; se lo studente rientra entro 10 minuti non ne arriva un\'altra.</p>';
  if (!o.telefoni) h += '<p class="note warn" style="margin:0">Le notifiche non sono ancora attive su nessun telefono. <button class="btn sec" style="margin-left:6px" onclick="vai(\'novita\')">Attivale in «Novità»</button></p>';
  else h += '<p class="muted" style="margin:0;font-size:13.5px">Le ricevi su ' + o.telefoni + (o.telefoni === 1 ? ' dispositivo' : ' dispositivi') + ' (gli stessi delle altre notifiche, gestiti in «Novità»).</p>';
  b.innerHTML = h;
}
function impostaAvvisiOnline(chk) {
  chk.disabled = true;
  api('onlineimposta', { avvisi: chk.checked }).then(function (r) { S.onl.avvisi = r.avvisi; chk.disabled = false; toast(r.avvisi ? 'Ti avviso quando uno studente si collega' : 'Niente più notifiche sui collegamenti'); })
    .catch(function (e) { chk.checked = !chk.checked; chk.disabled = false; toast(errMsg(e), true); });
}
