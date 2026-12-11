/* ---------- «Novità»: cosa è successo dall'ultima volta, e notifiche sul telefono (28/11/2026) ----------
   Solo il prof. Cerrato. All'apertura dell'app, se ci sono novità non viste, si parte da qui.
   Eventi: definizione inviata, modulo privacy inviato, quiz superato (lib/notifiche.js). */
var NOV_TIPI = {
  definizione: { t: 'Definizioni inviate', uno: 'definizione inviata', molti: 'definizioni inviate', pag: 'revisione', bott: 'Vai alle risposte da rivedere', col: '#1F5F8B', ico: 'revisione' },
  consenso: { t: 'Moduli privacy', uno: 'modulo privacy', molti: 'moduli privacy', pag: 'consensi', bott: 'Apri i consensi privacy', col: '#7A4B00', ico: 'riservata' },
  quiz: { t: 'Quiz superati', uno: 'quiz superato', molti: 'quiz superati', pag: 'quiz', bott: 'Apri il quiz', col: '#2E7D32', ico: 'quiz' }
};
function contaNovita() { return (S.d && S.d.novita && S.d.novita.nonLetti) || 0; }
function badgeIcona(n) { try { if (navigator.setAppBadge) (n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () {}); } catch (e) { /* non supportato */ } }

function paginaNovita() {
  return '<section class="card stack" id="novBox"><h2 style="margin:0;font-size:22px">Cosa è successo</h2><p class="muted" style="margin:0">Carico…</p></section>' +
    '<section class="card stack" id="novPush"></section>';
}
function avviaNovita() {
  if (S.nov && Date.now() - S.nov._t < 4000) { disegnaNovita(); disegnaPush(); return; }
  api('novita', {}).then(function (x) {
    x._t = Date.now(); x._prima = x.letto; S.nov = x; disegnaNovita(); disegnaPush();
    if (x.nonLetti > 0) {
      // aperte: da ora non sono più «nuove» (restano evidenziate in questa visita)
      api('novitalette', {}).then(function () { if (S.d.novita) S.d.novita.nonLetti = 0; badgeIcona(0); S.nov._t = Date.now(); if (S.pag === 'novita') vistaDocente(); }).catch(function () {});
    } else badgeIcona(0);
  }).catch(function (e) { var b = $('novBox'); if (b) b.innerHTML = '<p class="note warn" style="margin:0">' + esc(errMsg(e)) + '</p>'; });
}
function giornoNov(iso) {
  var d = new Date(iso), oggi = new Date(), ieri = new Date(Date.now() - 86400000);
  var g = function (x) { return x.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }); };
  if (g(d) === g(oggi)) return 'Oggi';
  if (g(d) === g(ieri)) return 'Ieri';
  return d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
}
function oraNov(iso) { return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }); }
function disegnaNovita() {
  var b = $('novBox'); if (!b || !S.nov) return;
  var ev = S.nov.eventi || [], prima = S.nov._prima, nuovo = function (e) { return !prima || e.t > prima; };
  var nuovi = ev.filter(nuovo), quanti = {};
  nuovi.forEach(function (e) { quanti[e.tipo] = (quanti[e.tipo] || 0) + 1; });
  var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h2 style="margin:0;font-size:22px">Cosa è successo</h2>' +
    '<span class="muted" style="font-size:14px">' + (prima ? 'dall\'ultima visita, ' + giornoNov(prima).toLowerCase() + ' alle ' + oraNov(prima) : 'dall\'attivazione') + '</span></div>';
  if (!nuovi.length) h += '<p style="margin:0">Nessuna novità dall\'ultima volta.' + (ev.length ? ' Qui sotto quello che è successo prima.' : '') + '</p>';
  else h += '<div class="novsom">' + Object.keys(NOV_TIPI).filter(function (k) { return quanti[k]; }).map(function (k) {
    var T = NOV_TIPI[k];
    return '<button class="novnum" style="--c:' + T.col + '" onclick="vaiNovita(\'' + k + '\')"><b>' + quanti[k] + '</b><span>' + (quanti[k] === 1 ? T.uno : T.molti) + '</span><i>' + esc(T.bott) + ' ›</i></button>';
  }).join('') + '</div>';
  if (ev.length) {
    var giorni = [], per = {};
    ev.forEach(function (e, i) { var g = giornoNov(e.t); if (!per[g]) { per[g] = []; giorni.push(g); } per[g].push(i); });
    var mostra = S.novTutte ? ev.length : 60, fatti = 0;
    h += giorni.map(function (g) {
      if (fatti >= mostra) return '';
      var righe = per[g].filter(function () { return fatti++ < mostra; });
      return '<div class="novg"><div class="novgt">' + esc(g.charAt(0).toUpperCase() + g.slice(1)) + '</div>' + righe.map(function (i) {
        var e = ev[i], T = NOV_TIPI[e.tipo] || NOV_TIPI.definizione;
        return '<button class="novr' + (nuovo(e) ? ' nuovo' : '') + '" style="--c:' + T.col + '" onclick="apriEvento(' + i + ')">' +
          '<span class="novo">' + oraNov(e.t) + (nuovo(e) ? '<em>nuovo</em>' : '') + '</span><span class="novi">' + svgIco(T.ico) + '</span>' +
          '<span class="novtx"><b>' + esc(e.titolo) + '</b><span>' + esc(e.testo) + '</span></span></button>';
      }).join('') + '</div>';
    }).join('');
    if (ev.length > mostra) h += '<button class="btn sec" onclick="S.novTutte=true;disegnaNovita()">Mostra tutto (' + ev.length + ')</button>';
  }
  b.innerHTML = h;
}
/* dal riepilogo: la pagina giusta (le definizioni nell'attività dove ce ne sono di nuove) */
function vaiNovita(tipo) {
  var e = (S.nov.eventi || []).filter(function (x) { return x.tipo === tipo && (!S.nov._prima || x.t > S.nov._prima); })[0];
  if (e) return apriEvento(S.nov.eventi.indexOf(e));
  vai(NOV_TIPI[tipo].pag);
}
function apriEvento(i) {
  var e = S.nov.eventi[i], T = NOV_TIPI[e.tipo] || NOV_TIPI.definizione;
  if (e.tipo === 'definizione') S.filtro.lingua = e.lingua === 'en' ? 'en' : 'it';
  if ((e.att || 'main') !== (S.d.att || 'main')) { S.pag = T.pag; ricordaPag(T.pag); cambiaAttivita(e.att); return; }
  vai(T.pag);
}

/* ---- notifiche su questo telefono ---- */
function suppPush() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function suIosNonInstallata() { return /iPhone|iPad|iPod/.test(navigator.userAgent) && !(window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); }
function registraSW() {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  return navigator.serviceWorker.register('/sw-app.js', { scope: '/' }).catch(function () { return null; });
}
function chiaveB64(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
function nomeDispositivo() { var u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Dispositivo'; }
function iscrizioneAttuale() {
  if (!suppPush()) return Promise.resolve(null);
  return navigator.serviceWorker.getRegistration('/').then(function (r) { return r ? r.pushManager.getSubscription() : null; }).catch(function () { return null; });
}
function disegnaPush() {
  var b = $('novPush'); if (!b || !S.nov) return;
  var tel = S.nov.telefoni || [];
  var testa = '<h3 style="margin:0;font-size:18px">Notifiche su questo telefono</h3><p class="muted" style="margin:0;font-size:14px">Una notifica a ogni definizione inviata, a ogni modulo privacy e quando uno studente supera il quiz; sull\'icona dell\'app il numero delle novità da vedere.</p>';
  if (!suppPush()) {
    b.innerHTML = testa + '<p class="note" style="margin:0">' + (suIosNonInstallata() ? 'Per attivarle apri l\'app dall\'icona sulla schermata Home (non da Safari).' : 'Questo browser non riceve notifiche. Sull\'iPhone servono iOS 16.4 o successivo e l\'app aggiunta alla schermata Home.') + '</p>' + elencoTelefoni(tel);
    return;
  }
  iscrizioneAttuale().then(function (sub) {
    var attiva = !!(sub && tel.some(function (t) { return t.endpoint === sub.endpoint; }));
    var negate = Notification.permission === 'denied';
    b.innerHTML = testa + (attiva
      ? '<p class="note ok" style="margin:0">Attive su questo ' + esc(nomeDispositivo()) + '.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec" onclick="provaPush(this)">Manda una notifica di prova</button><button class="btn sec" onclick="disattivaPush(this)">Disattiva su questo telefono</button></div>'
      : negate ? '<p class="note warn" style="margin:0">Le notifiche per questa app sono bloccate. Riattivale da Impostazioni › Notifiche › Glossario, poi torna qui.</p>'
      : '<div><button class="btn" id="bPush" onclick="attivaPush(this)">Attiva le notifiche su questo telefono</button></div>') + elencoTelefoni(tel);
  });
}
function elencoTelefoni(tel) {
  if (!tel.length) return '';
  return '<p class="muted" style="margin:0;font-size:13px">Attive su ' + tel.length + (tel.length === 1 ? ' dispositivo' : ' dispositivi') + ': ' + tel.map(function (t) { return esc(t.disp || 'dispositivo') + ' (dal ' + new Date(t.il).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }) + ')'; }).join(', ') + '</p>';
}
function attivaPush(btn) {
  btn.disabled = true; btn.textContent = 'Attivo…';
  // il permesso va chiesto subito, dentro il tocco (iPhone)
  Notification.requestPermission().then(function (p) {
    if (p !== 'granted') throw new Error('Permesso non concesso: senza permesso il telefono non mostra le notifiche.');
    return registraSW().then(function () { return navigator.serviceWorker.ready; });
  }).then(function (reg) {
    return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiaveB64(S.nov.chiave) }); });
  }).then(function (sub) {
    return api('pushiscrivi', { sub: sub.toJSON(), disp: nomeDispositivo() });
  }).then(function () { return api('novita', {}); }).then(function (x) {
    x._t = Date.now(); x._prima = S.nov._prima; S.nov = x; disegnaPush(); toast('Notifiche attive: ti arriva una prova');
    return api('pushprova', {});
  }).catch(function (e) { toast(errMsg(e), true); disegnaPush(); });
}
function provaPush(btn) { btn.disabled = true; api('pushprova', {}).then(function (r) { btn.disabled = false; toast(r.inviate ? 'Notifica di prova inviata' : 'Nessun telefono ha ricevuto la prova: riattiva le notifiche', !r.inviate); }).catch(function (e) { btn.disabled = false; toast(errMsg(e), true); }); }
function disattivaPush(btn) {
  btn.disabled = true;
  iscrizioneAttuale().then(function (sub) {
    var ep = sub && sub.endpoint;
    return (sub ? sub.unsubscribe().catch(function () {}) : Promise.resolve()).then(function () { return ep ? api('pushtogli', { endpoint: ep }) : null; });
  }).then(function () { return api('novita', {}); }).then(function (x) { x._t = Date.now(); x._prima = S.nov._prima; S.nov = x; disegnaPush(); toast('Notifiche disattivate su questo telefono'); })
    .catch(function (e) { btn.disabled = false; toast(errMsg(e), true); });
}

/* all'accesso del prof. Cerrato: numero sull'icona, service worker, e le novità quando si torna nell'app */
function avvioNovita(d) {
  if (!d || !d.utente || !d.utente.admin) return;
  badgeIcona(contaNovita());
  registraSW();
  if (!S._novAscolto && 'serviceWorker' in navigator) {
    S._novAscolto = true;
    // tocco su una notifica con l'app già aperta: si va alle novità
    navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.novita && S.d && ADM()) { S.nov = null; vai('novita'); } if (e.data && e.data.online && S.d && ADM() && !RO()) vai('online'); });
    // ritorno nell'app (era in sottofondo): se nel frattempo è successo qualcosa, lo dice in alto
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' || !S.d || !ADM() || RO()) return;
      api('novita', {}).then(function (x) {
        if (!S.d.novita) S.d.novita = {};
        var prima = S.d.novita.nonLetti || 0; S.d.novita.nonLetti = x.nonLetti; badgeIcona(x.nonLetti);
        if (S.pag === 'novita') { x._t = Date.now(); x._prima = x.letto; S.nov = x; avviaNovita(); return; }
        // niente ridisegno (si perderebbe quello che si sta scrivendo): un avviso, e il numero nel menu al prossimo cambio di pagina
        if (x.nonLetti > prima) { toast(x.nonLetti === 1 ? '1 novità: apri «Novità»' : x.nonLetti + ' novità: apri «Novità»'); }
      }).catch(function () {});
    });
  }
}
