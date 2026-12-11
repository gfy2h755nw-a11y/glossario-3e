# Costruisce public/index.html da src/ (stile, modello del cartellone, app).
import os
B = os.path.dirname(os.path.abspath(__file__))
import base64
# logo ufficiale della scuola, incorporato nelle pagine (PNG 360×360 dal file di lib/logo-scuola.js)
LOGO_URI = 'data:image/png;base64,' + __import__('re').search(r"module\.exports = '([A-Za-z0-9+/=]+)'", open(os.path.join(B, 'netlify/functions/lib/logo-scuola.js'), encoding='utf-8').read()).group(1)
r = lambda p: open(os.path.join(B, p), encoding='utf-8').read().replace('__LOGO_SCUOLA__', LOGO_URI)
# caratteri ospitati dall'app (public/fonts): niente dipendenza da Google Fonts, misure dei cartelloni sempre uguali
FONTI = [('Archivo', 400, 'normal', 'archivo-latin-400-normal'), ('Archivo', 600, 'normal', 'archivo-latin-600-normal'), ('Archivo', 600, 'italic', 'archivo-latin-600-italic'),
         ('Archivo', 700, 'normal', 'archivo-latin-700-normal'), ('Archivo', 800, 'normal', 'archivo-latin-800-normal'), ('Archivo', 900, 'normal', 'archivo-latin-900-normal'),
         ('Cormorant Garamond', 500, 'italic', 'cormorant-garamond-latin-500-italic'), ('Cormorant Garamond', 600, 'italic', 'cormorant-garamond-latin-600-italic'),
         ('Atkinson Hyperlegible', 400, 'normal', 'atkinson-hyperlegible-latin-400-normal'), ('Atkinson Hyperlegible', 700, 'normal', 'atkinson-hyperlegible-latin-700-normal'),
         ('Atkinson Hyperlegible', 400, 'italic', 'atkinson-hyperlegible-latin-400-italic'), ('Atkinson Hyperlegible', 700, 'italic', 'atkinson-hyperlegible-latin-700-italic')]
# carattere con grazie della pagina pubblica (termini e titoli): solo lì
FONTI_PUB = FONTI + [('Source Serif 4', 500, 'normal', 'source-serif-4-latin-500-normal'), ('Source Serif 4', 600, 'normal', 'source-serif-4-latin-600-normal'), ('Source Serif 4', 700, 'normal', 'source-serif-4-latin-700-normal'),
         ('Source Serif 4', 500, 'italic', 'source-serif-4-latin-500-italic'), ('Source Serif 4', 600, 'italic', 'source-serif-4-latin-600-italic')]
for f in FONTI_PUB: assert os.path.exists(os.path.join(B, 'public/fonts', f[3] + '.woff2')), f
# area docenti (nuovo stile 02/12/2026): Inter per il testo, Space Grotesk per titoli e numeri; si scaricano solo dove servono (.dapp)
FONTI_DOC = [('Inter', 400, 'normal', 'inter-latin-400-normal'), ('Inter', 500, 'normal', 'inter-latin-500-normal'), ('Inter', 600, 'normal', 'inter-latin-600-normal'), ('Inter', 700, 'normal', 'inter-latin-700-normal'),
             ('Space Grotesk', 500, 'normal', 'space-grotesk-latin-500-normal'), ('Space Grotesk', 600, 'normal', 'space-grotesk-latin-600-normal'), ('Space Grotesk', 700, 'normal', 'space-grotesk-latin-700-normal')]
for f in FONTI_DOC: assert os.path.exists(os.path.join(B, 'public/fonts', f[3] + '.woff2')), f
FONTCSS = lambda L: ''.join("@font-face{font-family:'%s';font-style:%s;font-weight:%d;font-display:swap;src:url(/fonts/%s.woff2) format('woff2')}" % (f[0], f[2], f[1], f[3]) for f in L)
FONT_CSS = FONTCSS(FONTI)
html = '''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Glossario odontotecnico</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#2E7D32">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Glossario">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<style>''' + FONTCSS(FONTI_PUB + FONTI_DOC) + '''</style>
<style>''' + r('src/stile.css') + r('src/docente.css') + '''</style>
</head>
<body>
<div id="app"></div>
<div id="toast" role="status" aria-live="polite"></div>
<script>
''' + r('src/qrcode.js') + '''
</script>
<script>
''' + r('src/poster.js') + '''
</script>
<script>
''' + r('src/app.js') + '''
''' + r('src/visore.js') + '''
''' + r('src/intro.js') + '''
</script>
<script>
''' + r('src/gestione.js') + '''
''' + r('src/layout.js') + '''
''' + r('src/orale.js') + '''
''' + r('src/studenti-quiz.js') + '''
''' + r('src/wizard.js') + '''
''' + r('src/banca.js') + '''
''' + r('src/promo.js') + '''
''' + r('src/novita.js') + '''
''' + r('src/online.js') + '''
''' + r('src/attestato.js') + '''
''' + r('src/punto.js') + '''
''' + r('src/pubblica.js') + '''
''' + r('src/salute.js') + '''
''' + r('src/restyle.js') + '''
''' + r('src/organizza.js') + '''
''' + r('src/render3d.js') + '''
''' + r('src/wiki.js') + '''
</script>
</body>
</html>
'''
open(os.path.join(B, 'public/index.html'), 'w', encoding='utf-8').write(html)
# versione corrente, per l'aggiornamento automatico dell'app (src/app.js, controllaVersione)
import json as _json, re
_v = re.search(r"var VERSIONE = '([^']*)'", open(os.path.join(B, 'src/app.js'), encoding='utf-8').read()).group(1)
open(os.path.join(B, 'public/versione.json'), 'w', encoding='utf-8').write(_json.dumps({'v': _v}, ensure_ascii=False))
print('public/index.html', len(html))

# pagina pubblica di consultazione (/glossario): logo dal modello del cartellone
con = r('src/consulta.html').replace('/*POSTER*/', r('src/poster.js')).replace('/*FONTI*/', FONTCSS(FONTI_PUB))
open(os.path.join(B, 'public/glossario.html'), 'w', encoding='utf-8').write(con)
print('public/glossario.html', len(con))
# pagina del quiz (/quiz): separata dalla pagina pubblica, si entra con il codice personale o con il QR della scheda
qz = r('src/quiz.html').replace('/*POSTER*/', r('src/poster.js')).replace('/*FONTI*/', FONT_CSS)
open(os.path.join(B, 'public/quiz.html'), 'w', encoding='utf-8').write(qz)
print('public/quiz.html', len(qz))
# allenamento per l'interrogazione (/allena): si entra con il codice personale, solo quando il docente lo apre
al = r('src/allena.html').replace('/*FONTI*/', FONTCSS(FONTI_DOC))
open(os.path.join(B, 'public/allena.html'), 'w', encoding='utf-8').write(al)
print('public/allena.html', len(al))
# pagina del consenso privacy (/consenso): modulo da compilare e firmare sul telefono
cs = r('src/consenso.html').replace('/*POSTER*/', r('src/poster.js')).replace('/*FONTI*/', FONT_CSS)
open(os.path.join(B, 'public/consenso.html'), 'w', encoding='utf-8').write(cs)
print('public/consenso.html', len(cs))
# glossario riservato per i docenti di sostegno (/r/CODICE)
rs = r('src/riservata.html').replace('/*POSTER*/', r('src/poster.js')).replace('/*FONTI*/', FONT_CSS)
open(os.path.join(B, 'public/riservata.html'), 'w', encoding='utf-8').write(rs)
print('public/riservata.html', len(rs))
# pagina di presentazione per i colleghi (/scopri?c=CODICE): si entra con nome e cognome, la visita va nella sezione «Promo App»
PROMO_JS = '''var PROMO = { entra: function (c, nome, cognome) {
  return fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ azione: 'promo', c: c, nome: nome, cognome: cognome }) })
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.errore || 'Accesso non riuscito.'); return j.dati || {}; }); });
}, tempo: function (c, g, sec, nuova) {
  var b = JSON.stringify({ azione: 'promotempo', c: c, nome: g.nome, cognome: g.cognome, sec: sec, nuova: nuova ? 1 : 0 });
  try { if (navigator.sendBeacon && !nuova) { navigator.sendBeacon('/api', new Blob([b], { type: 'text/plain' })); return; } } catch (e) {}
  fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b, keepalive: true }).catch(function () {});
}, numeri: function (c) {
  return fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ azione: 'promonumeri', c: c }) })
    .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.errore); return j.dati.numeri; });
} };
'''
sc = r('src/scopri.html').replace('<!--FONTI-->', '<style>' + FONT_CSS + '</style>').replace('/*INTRO*/', r('src/intro.js') + '\n' + PROMO_JS)
open(os.path.join(B, 'public/scopri.html'), 'w', encoding='utf-8').write(sc)
print('public/scopri.html', len(sc))
