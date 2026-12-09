/* ---------- Render 3D: gli 8 cartelloni (3E-3F e 4E) appesi in corridoio, navigabile (09/12/2026) ----------
   three.js (r147, in /vendor) caricato solo quando si apre la pagina. Unità: metri.
   Parete lungo x (z = 0), corridoio verso z positivo. Cartelloni 0,70 × 1,00 m, 10 cm l'uno dall'altro, centro a 1,55 m.
   Le immagini dei cartelloni sono in /render/cartellone-N.jpg. Se WebGL non c'è, si vede la foto del render. */
var R3 = { attivo: null };
var R3_CARTELLONI = [
  { f: 'cartellone-1.jpg', t: 'Anatomia e morfologia dentale', cl: '3E e 3F' },
  { f: 'cartellone-2.jpg', t: 'Occlusione e gnatologia', cl: '3E e 3F' },
  { f: 'cartellone-3.jpg', t: 'Materiali dentali', cl: '3E e 3F' },
  { f: 'cartellone-4.jpg', t: 'Laboratorio: attrezzature e procedure', cl: '3E e 3F' },
  { f: 'cartellone-5.jpg', t: 'Tecnologie digitali', cl: '4E' },
  { f: 'cartellone-6.jpg', t: 'Protesi fissa', cl: '4E' },
  { f: 'cartellone-7.jpg', t: 'Implantoprotesi', cl: '4E' },
  { f: 'cartellone-8.jpg', t: 'Ortodonzia', cl: '4E' }
];
function paginaRender() {
  setTimeout(avviaRender3D, 30);
  return '<section class="card stack r3card"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
    '<div><h2 style="margin:0">Render 3D dei cartelloni</h2><p class="muted" style="margin:2px 0 0;font-size:14px">Gli 8 cartelloni 70×100 in corridoio, 10 cm l\'uno dall\'altro: 6,30 m di parete.</p></div>' +
    '<div class="row r3btn" style="gap:6px;flex-wrap:wrap"><button class="btn sec" onclick="r3Vai(-1)" aria-label="Cartellone precedente">◀</button><button class="btn sec" onclick="r3Insieme()">Vista d\'insieme</button><button class="btn sec" onclick="r3Vai(1)" aria-label="Cartellone successivo">▶</button><button class="btn sec" onclick="r3Intero()">Schermo intero</button></div></div>' +
    '<div id="r3box" class="r3box"><div id="r3msg" class="r3msg">Preparo il corridoio…</div><div id="r3tit" class="r3tit" hidden></div></div>' +
    '<p class="muted" style="margin:0;font-size:13px">Trascina per girare intorno · rotellina o due dita per avvicinarti · trascina con il tasto destro (o tre dita) per spostarti · doppio clic su un cartellone per andarci davanti.</p></section>';
}
function avviaRender3D() {
  var box = $('r3box'); if (!box) return;
  if (R3.attivo) { R3.attivo.ferma(); R3.attivo = null; }
  var webgl = (function () { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } })();
  if (!webgl) { box.innerHTML = '<img src="/render/corridoio.jpg" alt="Gli 8 cartelloni appesi in corridoio" style="width:100%;height:100%;object-fit:cover">'; return; }
  caricaScript('/vendor/three-0.147.0.min.js').then(function () { return attendi(function () { return window.THREE; }); })
    .then(function () { return caricaScript('/vendor/three-orbitcontrols-0.147.0.js'); }).then(function () { return attendi(function () { return window.THREE && THREE.OrbitControls; }); })
    .then(function () { if ($('r3box') === box) costruisciScena(box); })
    .catch(function () { box.innerHTML = '<img src="/render/corridoio.jpg" alt="Gli 8 cartelloni appesi in corridoio" style="width:100%;height:100%;object-fit:cover">'; });
}
function attendi(cond) { return new Promise(function (ok, ko) { var n = 0; (function g() { if (cond()) return ok(); if (++n > 200) return ko(new Error('timeout')); setTimeout(g, 30); })(); }); }
/* trama disegnata su canvas (intonaco, piastrelle) */
function r3Trama(w, h, disegna) { var c = document.createElement('canvas'); c.width = w; c.height = h; disegna(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
function r3Rumore(g, w, h, a) { var d = g.getImageData(0, 0, w, h), p = d.data; for (var i = 0; i < p.length; i += 4) { var n = (Math.random() - 0.5) * a; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }
function costruisciScena(box) {
  var T = THREE, W = box.clientWidth, H = box.clientHeight;
  box.querySelector('#r3msg').textContent = 'Carico i cartelloni…';
  var renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H);
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.physicallyCorrectLights = true;
  box.appendChild(renderer.domElement);
  var scena = new T.Scene(); scena.background = new T.Color('#BFB9AE'); scena.fog = new T.Fog('#BFB9AE', 10, 24);
  var cam = new T.PerspectiveCamera(45, W / H, 0.05, 60);
  var ctl = new T.OrbitControls(cam, renderer.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.minDistance = 0.45; ctl.maxDistance = 6.5; ctl.maxPolarAngle = Math.PI * 0.62; ctl.minPolarAngle = Math.PI * 0.18;
  ctl.minAzimuthAngle = -Math.PI * 0.46; ctl.maxAzimuthAngle = Math.PI * 0.46; ctl.screenSpacePanning = true; ctl.zoomSpeed = 0.9;
  var L = 14, ALTO = 3, PROF = 5.2, anis = renderer.capabilities.getMaxAnisotropy();
  // parete con i cartelloni: intonaco chiaro sopra, verde-grigio sotto (zoccolo a 1,26 m), fascia e battiscopa
  var pareteTx = r3Trama(1024, 512, function (g, w, h) {
    var y0 = h * (1 - 1.26 / ALTO); g.fillStyle = '#ECE7DD'; g.fillRect(0, 0, w, y0); g.fillStyle = '#C9D2C6'; g.fillRect(0, y0, w, h - y0);
    g.fillStyle = '#AEB9AC'; g.fillRect(0, y0 - 2, w, 4); r3Rumore(g, w, h, 10);
  });
  pareteTx.wrapS = T.RepeatWrapping; pareteTx.repeat.set(4, 1);
  var parete = new T.Mesh(new T.PlaneGeometry(L, ALTO), new T.MeshStandardMaterial({ map: pareteTx, roughness: 0.95 }));
  parete.position.set(0, ALTO / 2, 0); parete.receiveShadow = true; scena.add(parete);
  var batt = new T.Mesh(new T.BoxGeometry(L, 0.1, 0.02), new T.MeshStandardMaterial({ color: '#6E7470', roughness: 0.6 })); batt.position.set(0, 0.05, 0.01); scena.add(batt);
  // parete di fronte, pavimento e soffitto
  var fronte = new T.Mesh(new T.PlaneGeometry(L, ALTO), new T.MeshStandardMaterial({ color: '#E4DFD5', roughness: 1 })); fronte.position.set(0, ALTO / 2, PROF); fronte.rotation.y = Math.PI; scena.add(fronte);
  var pavTx = r3Trama(512, 512, function (g, w, h) {
    g.fillStyle = '#B4AEA3'; g.fillRect(0, 0, w, h); r3Rumore(g, w, h, 26);
    g.strokeStyle = 'rgba(60,55,50,.35)'; g.lineWidth = 3; for (var i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  });
  pavTx.wrapS = pavTx.wrapT = T.RepeatWrapping; pavTx.repeat.set(L / 1.6, PROF / 1.6); pavTx.anisotropy = anis;
  var pav = new T.Mesh(new T.PlaneGeometry(L, PROF), new T.MeshStandardMaterial({ map: pavTx, roughness: 0.45, metalness: 0.05 }));
  pav.rotation.x = -Math.PI / 2; pav.position.set(0, 0, PROF / 2); pav.receiveShadow = true; scena.add(pav);
  var soff = new T.Mesh(new T.PlaneGeometry(L, PROF), new T.MeshStandardMaterial({ color: '#DCD8D0', roughness: 1 })); soff.rotation.x = Math.PI / 2; soff.position.set(0, ALTO, PROF / 2); scena.add(soff);
  for (var k = -2; k <= 2; k++) { var pl = new T.Mesh(new T.PlaneGeometry(1.2, 0.3), new T.MeshBasicMaterial({ color: '#F3EFE6' })); pl.rotation.x = Math.PI / 2; pl.position.set(k * 2.8, ALTO - 0.005, PROF * 0.62); scena.add(pl); }
  // luce d'ambiente (plafoniere) e binario con un faretto per cartellone
  scena.add(new T.HemisphereLight('#FFF6E8', '#8C877E', 0.75));
  var amb = new T.PointLight('#FFF4E0', 4, 0, 2); amb.position.set(0, 2.8, 2.6); scena.add(amb);
  var binario = new T.Mesh(new T.BoxGeometry(6.9, 0.03, 0.04), new T.MeshStandardMaterial({ color: '#1E1E1E', roughness: 0.5 })); binario.position.set(0, ALTO - 0.02, 0.75); scena.add(binario);
  var N = R3_CARTELLONI.length, passo = 0.8, x0 = -(N - 1) * passo / 2, CY = 1.55, cartelloni = [], loader = new T.TextureLoader(), caricati = 0;
  R3_CARTELLONI.forEach(function (c, i) {
    var x = x0 + i * passo;
    // cartellone in forex (5 mm), staccato 1 cm dal muro
    var lato = new T.MeshStandardMaterial({ color: '#F4F4F2', roughness: 0.7 });
    var fronteM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
    var mesh = new T.Mesh(new T.BoxGeometry(0.7, 1.0, 0.005), [lato, lato, lato, lato, fronteM, lato]);
    mesh.position.set(x, CY, 0.0125); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData = { i: i }; scena.add(mesh); cartelloni.push(mesh);
    loader.load('/render/' + c.f, function (tx) {
      tx.encoding = T.sRGBEncoding; tx.anisotropy = anis; fronteM.map = tx; fronteM.needsUpdate = true;
      if (++caricati === N) { var m = $('r3msg'); if (m) m.hidden = true; }
    }, undefined, function () { var m = $('r3msg'); if (m) m.textContent = 'Non riesco a caricare un cartellone.'; });
    // faretto sul binario puntato al cartellone
    var corpo = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.13, 20), new T.MeshStandardMaterial({ color: '#1A1A1A', roughness: 0.4, metalness: 0.3 }));
    corpo.position.set(x, ALTO - 0.11, 0.75); corpo.lookAt(x, CY + 0.2, 0); corpo.rotateX(Math.PI / 2); scena.add(corpo);
    var s = new T.SpotLight('#FFE9C8', 7, 0, 0.45, 0.65, 2); s.position.set(x, ALTO - 0.16, 0.72); s.target.position.set(x, CY + 0.05, 0);
    if (i % 2 === 0) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.radius = 4; }
    scena.add(s); scena.add(s.target);
  });
  // movimenti della telecamera: volo morbido verso un punto
  var volo = null, attuale = -1;
  function vola(pos, tgt) { volo = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: pos, t1: tgt, inizio: performance.now(), durata: 900 }; }
  function insieme() { attuale = -1; mostraTitolo(); vola(new T.Vector3(0.9, 1.62, 4.9), new T.Vector3(0.15, 1.5, 0)); }
  function davanti(i) { attuale = (i + N) % N; mostraTitolo(); var x = cartelloni[attuale].position.x; vola(new T.Vector3(x, CY + 0.02, 1.5), new T.Vector3(x, CY, 0)); }
  function mostraTitolo() { var e = $('r3tit'); if (!e) return; if (attuale < 0) { e.hidden = true; return; } var c = R3_CARTELLONI[attuale]; e.hidden = false; e.textContent = (attuale + 1) + ' di ' + N + ' · ' + c.t + ' · ' + (c.cl.indexOf(' e ') > 0 ? 'classi ' : 'classe ') + c.cl; }
  cam.position.set(2.6, 1.8, 4.9); ctl.target.set(0, 1.45, 0); ctl.update(); insieme();
  // doppio clic (o doppio tocco) su un cartellone
  var ray = new T.Raycaster(), mouse = new T.Vector2();
  function colpito(ev) { var r = renderer.domElement.getBoundingClientRect(); mouse.x = ((ev.clientX - r.left) / r.width) * 2 - 1; mouse.y = -((ev.clientY - r.top) / r.height) * 2 + 1; ray.setFromCamera(mouse, cam); var h = ray.intersectObjects(cartelloni)[0]; return h ? h.object.userData.i : -1; }
  renderer.domElement.addEventListener('dblclick', function (ev) { var i = colpito(ev); if (i >= 0) davanti(i); });
  var ultimoTocco = 0; renderer.domElement.addEventListener('pointerup', function (ev) { if (ev.pointerType !== 'touch') return; var t = performance.now(); if (t - ultimoTocco < 320) { var i = colpito(ev); if (i >= 0) davanti(i); } ultimoTocco = t; });
  ctl.addEventListener('start', function () { volo = null; });
  // il punto osservato resta dentro il corridoio
  ctl.addEventListener('change', function () { var t = ctl.target; t.x = Math.max(-3.6, Math.min(3.6, t.x)); t.y = Math.max(0.4, Math.min(2.6, t.y)); t.z = Math.max(0, Math.min(PROF - 0.4, t.z)); cam.position.z = Math.max(0.25, Math.min(PROF - 0.2, cam.position.z)); cam.position.y = Math.max(0.3, Math.min(ALTO - 0.1, cam.position.y)); });
  var vivo = true;
  function ciclo(now) {
    if (!vivo) return;
    if (!renderer.domElement.isConnected) { ferma(); return; }
    if (volo) { var k = Math.min(1, (now - volo.inizio) / volo.durata), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; cam.position.lerpVectors(volo.p0, volo.p1, e); ctl.target.lerpVectors(volo.t0, volo.t1, e); if (k >= 1) volo = null; }
    ctl.update(); renderer.render(scena, cam); requestAnimationFrame(ciclo);
  }
  function adatta() { var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  var ro = window.ResizeObserver ? new ResizeObserver(adatta) : null; if (ro) ro.observe(box); else window.addEventListener('resize', adatta);
  function ferma() { vivo = false; if (ro) ro.disconnect(); ctl.dispose(); renderer.dispose(); scena.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }); }
  R3.attivo = { ferma: ferma, insieme: insieme, vai: function (d) { davanti(attuale < 0 ? (d > 0 ? 0 : N - 1) : attuale + d); } };
  requestAnimationFrame(ciclo);
}
function r3Insieme() { if (R3.attivo) R3.attivo.insieme(); }
function r3Vai(d) { if (R3.attivo) R3.attivo.vai(d); }
function r3Intero() {
  var b = $('r3box'); if (!b) return;
  if (document.fullscreenElement) { document.exitFullscreen(); return; }
  if (b.requestFullscreen) b.requestFullscreen().catch(function () { b.classList.toggle('r3pieno'); }); else b.classList.toggle('r3pieno');
}
