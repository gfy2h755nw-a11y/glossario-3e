/* App del glossario installata sul telefono del prof. Cerrato: riceve le notifiche (definizioni inviate, moduli privacy,
   quiz superati) e mette sull'icona il numero delle novità non ancora viste. Non salva pagine: l'app arriva sempre dalla rete. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) { m = { titolo: 'Glossario', testo: e.data ? e.data.text() : '' }; }
  var n = Number(m.n) || 0;
  var badge = (self.navigator && self.navigator.setAppBadge) ? (n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge()).catch(function () {}) : Promise.resolve();
  e.waitUntil(Promise.all([badge, self.registration.showNotification(m.titolo || 'Glossario', {
    body: m.testo || '', tag: m.tag || undefined, icon: '/icon-192.png', badge: '/icon-192.png', data: { url: m.url || '/?novita=1' }
  })]));
});

/* tocco sulla notifica: apre l'app sulla schermata «Novità» (o «Collegati ora» per gli accessi degli studenti) */
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/?novita=1';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if (new URL(cs[i].url).origin === self.location.origin && 'focus' in cs[i]) { cs[i].postMessage(/online=1/.test(url) ? { online: 1 } : { novita: 1 }); return cs[i].focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
