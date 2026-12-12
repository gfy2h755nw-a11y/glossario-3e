/**
 * Wiki del glossario (10/12/2026): un approfondimento per ogni voce.
 * Le bozze le propone Claude (file da importare), il prof. Cerrato le corregge, le approva o le rimanda con una nota.
 * Online va solo la copia approvata («pub»): modificare una voce già online non cambia la pagina finché non si riapprova.
 * Firestore: collezione «wiki» (una voce per documento, id = slug del termine) e config/_wikiindice (voci online, una lettura sola).
 * Pagine pubbliche: /wiki (indice) e /wiki/<slug> (voce), generate dalla funzione wiki.js.
 */
const logica = require('./logica');
const EN = require('./inglese');
const DATI = require('./dati');
const ED = require('./edizioni');
const DIS = require('./wiki-disegni');
const SIGILLO = require('./wiki-sigillo');
const Q4 = require('./wiki-4e');
const CAT = require('./catalogo');
const FS = require('./firestore');
const TUTTE = DATI.AREE.concat(Q4.AREE);

const err = (m) => { throw Object.assign(new Error(m), { utente: true }); };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function slug(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }
const oggi = () => new Date().toISOString();

/* ---------- termini che possono avere una voce: le 4 aree di laboratorio (terze) e le 4 aree della quarta ---------- */
let CATALOGO = null;
function catalogo() {
  if (!CATALOGO) {
    CATALOGO = [];
    DATI.AREE.forEach((a) => DATI.TERMINI[a.n].forEach((t, k) => {
      CATALOGO.push({ slug: slug(t[0]), termine: t[0], area: a.n, areaNome: a.it, colore: a.colore, en: t[1] || (EN[t[0]] || [])[0] || '', rif: (DATI.DEFINIZIONI[a.n][k] || [''])[0], q: 3 });
    }));
    Q4.AREE.forEach((a) => Q4.TERMINI[a.n].forEach((t) => {
      CATALOGO.push({ slug: slug(t[0]), termine: t[0], area: a.n, areaNome: a.it, colore: a.colore, en: (EN[t[0]] || [])[0] || '', rif: t[1], q: 4 });
    }));
  }
  return CATALOGO.map((t) => Object.assign({}, t));
}
/* definizione che apre la voce: quella degli studenti già online sulla pagina pubblica; se non c'è, quella di riferimento del catalogo */
/* definizione che apre la voce: quella approvata in questo momento per i cartelloni (la stessa che il cartellone stampa),
   per le terze dall'attività principale, per la quarta dall'attività con le sue aree; se manca, quella di riferimento */
const DEFS = { t: 0, v: null };
function defsDaStato(st, out, slugs) {
  const P = CAT.con(st.config, () => logica.pubblicoDa(st));
  (P.aree || []).forEach((a) => (a.termini || []).forEach((t) => { const k = slug(t.termine); if (t.def && slugs.has(k) && !out[k]) out[k] = t.def; }));
}
async function definizioniPubbliche(main) {
  if (DEFS.v && Date.now() - DEFS.t < 60000) return DEFS.v;
  const out = {}, cat = catalogo();
  const s3 = new Set(cat.filter((t) => t.q === 3).map((t) => t.slug)), s4 = new Set(cat.filter((t) => t.q === 4).map((t) => t.slug));
  try { defsDaStato(await main.leggiTutto(), out, s3); } catch (e) { /* attività non leggibile: restano quelle di riferimento */ }
  try {
    const nomi = new Set(Q4.AREE.map((a) => a.it.toLowerCase()));
    const reg = main.leggiRegistro ? await main.leggiRegistro() : [];
    for (const x of reg) {
      if (!x || !x.id || x.id === 'main') continue;
      const d4 = main.spazioDi ? main.spazioDi(x.id) : FS.db(x.id);
      const st = await d4.leggiTutto();
      const aree = (st.config && st.config.aree) || [];
      if (!aree.some((a) => nomi.has(String(a.it || '').toLowerCase()))) continue;
      defsDaStato(st, out, s4);
    }
  } catch (e) { /* la quarta non leggibile: restano le definizioni dei cartelloni stampati */ }
  DEFS.t = Date.now(); DEFS.v = out;
  return out;
}

/* ---------- bozza: campi ammessi e pulizia ---------- */
const LIM = { approfondimento: 6000, laboratorio: 3000, etimologia: 400, inglese: 200, fonti: 800 };
function pulisci(b) {
  b = b || {};
  const out = {};
  Object.keys(LIM).forEach((k) => { out[k] = String(b[k] == null ? '' : b[k]).replace(/\r/g, '').trim().slice(0, LIM[k]); });
  out.scheda = (Array.isArray(b.scheda) ? b.scheda : []).filter((r) => Array.isArray(r) && r[0] && r[1]).slice(0, 8).map((r) => [String(r[0]).trim().slice(0, 40), String(r[1]).trim().slice(0, 240)]);
  out.correlate = (Array.isArray(b.correlate) ? b.correlate : []).map((x) => String(x || '').trim()).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).slice(0, 12);
  const dg = b.disegno && typeof b.disegno === 'object' ? b.disegno : null;
  out.figura = pulisciImg(b.figura);
  out.foto = pulisciImg(b.foto);
  out.disegno = dg && DIS.TIPI.indexOf(dg.tipo) >= 0 ? { tipo: dg.tipo, evid: String(dg.evid || '').slice(0, 30), didascalia: String(dg.didascalia || '').trim().slice(0, 160) } : null;
  return out;
}
/* immagine archiviata nella wiki (collezione wikiimg): { img: id, didascalia, credito } */
const ID_IMG = /^[a-f0-9]{16}$/;
function pulisciImg(x) {
  if (!x || typeof x !== 'object' || !ID_IMG.test(String(x.img || ''))) return null;
  return { img: String(x.img), didascalia: String(x.didascalia || '').trim().slice(0, 400), credito: String(x.credito || '').trim().slice(0, 300), larga: !!x.larga };
}
const uguali = (a, b) => JSON.stringify(pulisci(a)) === JSON.stringify(pulisci(b));

/* ---------- azioni del docente (solo prof. Cerrato) ---------- */
async function soloAdmin(d, p) { await logica.verificaAdmin(d, p.codice); }
async function elenco(d, p, main) {
  await soloAdmin(d, p);
  const [voci, defs, lotti] = await Promise.all([main.leggiWiki(), definizioniPubbliche(main), main.leggiLottiWiki ? main.leggiLottiWiki().catch(() => ({})) : {}]);
  const termini = catalogo().map((t) => Object.assign(t, { def: defs[t.slug] || t.rif, daStudenti: !!defs[t.slug] }));
  return { termini, voci, lotti, aree: TUTTE.map((a) => ({ n: a.n, it: a.it, colore: a.colore })), disegni: DIS.EVID };
}
function termineDi(s) { const t = catalogo().find((x) => x.slug === s); if (!t) err('Voce non trovata nel glossario.'); return t; }
async function salva(d, p, main) {
  await soloAdmin(d, p);
  const t = termineDi(String(p.slug || ''));
  const cur = (await main.leggiVoceWiki(t.slug)) || {};
  const bozza = pulisci(p.bozza);
  const v = Object.assign({}, cur, { termine: t.termine, area: t.area, bozza, agg: oggi() });
  delete v.id;
  // voce online e bozza identica: resta approvata; altrimenti torna da rivedere (la copia online non cambia)
  v.stato = cur.pub && uguali(cur.pub, bozza) ? 'approvata' : 'bozza';
  await main.scriviVoceWiki(t.slug, v);
  return { voce: Object.assign({ id: t.slug }, v) };
}
async function aggiornaIndice(main, s, voce) {
  const ind = (await main.leggiIndiceWiki()) || { voci: {} };
  ind.voci = ind.voci || {};
  if (voce && voce.pub) { const t = termineDi(s); ind.voci[s] = { t: t.termine, a: t.area, d: String(voce.pub.def || '').slice(0, 180), il: voce.pub.il }; }
  else delete ind.voci[s];
  ind.agg = oggi();
  await main.scriviIndiceWiki(ind);
}
async function approva(d, p, main) {
  await soloAdmin(d, p);
  const t = termineDi(String(p.slug || ''));
  const cur = (await main.leggiVoceWiki(t.slug)) || {};
  const bozza = pulisci(p.bozza || cur.bozza);
  if (!bozza.approfondimento) err('Scrivi almeno l\'approfondimento prima di approvare.');
  const def = (await definizioniPubbliche(main))[t.slug] || t.rif;
  const v = Object.assign({}, cur, { termine: t.termine, area: t.area, bozza, stato: 'approvata', nota: '', agg: oggi(), pub: Object.assign({}, bozza, { def, il: oggi() }) });
  delete v.id;
  await main.scriviVoceWiki(t.slug, v);
  await aggiornaIndice(main, t.slug, v);
  CACHE.indice = null; delete CACHE.voci[t.slug];
  return { voce: Object.assign({ id: t.slug }, v) };
}
async function rimanda(d, p, main) {
  await soloAdmin(d, p);
  const t = termineDi(String(p.slug || ''));
  const cur = (await main.leggiVoceWiki(t.slug)) || {};
  const nota = String(p.nota || '').trim().slice(0, 1000);
  if (!nota) err('Scrivi la nota: serve per riscrivere la voce.');
  const v = Object.assign({}, cur, { termine: t.termine, area: t.area, bozza: p.bozza ? pulisci(p.bozza) : pulisci(cur.bozza), stato: 'rimandata', nota, agg: oggi() });
  delete v.id;
  await main.scriviVoceWiki(t.slug, v);
  return { voce: Object.assign({ id: t.slug }, v) };
}
async function ritira(d, p, main) {
  await soloAdmin(d, p);
  const t = termineDi(String(p.slug || ''));
  const cur = await main.leggiVoceWiki(t.slug);
  if (!cur) err('Voce non trovata.');
  const v = Object.assign({}, cur, { pub: null, stato: 'bozza', agg: oggi() });
  delete v.id;
  await main.scriviVoceWiki(t.slug, v);
  await aggiornaIndice(main, t.slug, null);
  CACHE.indice = null; delete CACHE.voci[t.slug];
  return { voce: Object.assign({ id: t.slug }, v) };
}
/* file di bozze: { voci: [ { termine, approfondimento, laboratorio, etimologia, inglese, fonti, scheda, disegno, correlate } ] }
   Le voci già approvate non si toccano (a meno di «sovrascrivi»): la bozza nuova resta da rivedere, la pagina online non cambia. */
async function importa(d, p, main) {
  await soloAdmin(d, p);
  const arr = p.file && Array.isArray(p.file.voci) ? p.file.voci : Array.isArray(p.voci) ? p.voci : null;
  if (!arr || !arr.length) err('Il file non contiene voci.');
  if (arr.length > 400) err('Troppe voci in un solo file.');
  const cat = {}; catalogo().forEach((t) => { cat[t.slug] = t; });
  const esistenti = {}; (await main.leggiWiki()).forEach((v) => { esistenti[v.id] = v; });
  const scrivi = [], sconosciute = [], saltate = [];
  arr.forEach((x) => {
    const t = cat[slug(x && (x.slug || x.termine))];
    if (!t) { sconosciute.push(String((x && x.termine) || '?').slice(0, 60)); return; }
    const cur = esistenti[t.slug] || {};
    const bozza = pulisci(x);
    if (cur.pub && !p.sovrascrivi) { saltate.push(t.termine); return; }
    const v = Object.assign({}, cur, { id: t.slug, termine: t.termine, area: t.area, bozza, stato: cur.pub && uguali(cur.pub, bozza) ? 'approvata' : 'bozza', nota: '', agg: oggi(), importata: oggi() });
    scrivi.push(v);
  });
  if (scrivi.length) await main.scriviVociWiki(scrivi);
  const lotto = String(p.lotto || '').replace(/[^\w.-]/g, '').slice(0, 40);
  if (lotto && main.segnaLottoWiki) await main.segnaLottoWiki(lotto, { quando: oggi(), importate: scrivi.length });
  return { importate: scrivi.length, saltate, sconosciute };
}

/* immagine caricata (foto del docente o figura importata): JPEG o PNG in base64, al massimo ~700 KB */
async function immagine(d, p, main) {
  await soloAdmin(d, p);
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(p.data || ''));
  if (!m) err('Immagine non valida: usa una foto JPEG o PNG.');
  if (m[2].length > 950000) err('Immagine troppo grande: al massimo 700 KB.');
  const id = require('crypto').createHash('sha1').update(m[2]).digest('hex').slice(0, 16);
  if (!(await main.leggiImmagineWiki(id))) await main.scriviImmagineWiki(id, { tipo: m[1], dati: m[2], agg: oggi() });
  return { id };
}
async function immaginePubblica(main, id) {
  if (!ID_IMG.test(String(id || ''))) return null;
  return main.leggiImmagineWiki(id);
}

/* anteprima della voce com'è nella bozza, con i link alle voci già online */
async function anteprima(d, p, main) {
  await soloAdmin(d, p);
  const t = termineDi(String(p.slug || ''));
  const [ind, defs] = await Promise.all([main.leggiIndiceWiki(), definizioniPubbliche(main)]);
  const v = Object.assign({ termine: t.termine, area: t.area, def: defs[t.slug] || t.rif, il: oggi() }, pulisci(p.bozza));
  return { html: htmlVoce(v, (ind && ind.voci) || {}, t.slug).replace('<head>', '<head><base target="_blank">') };
}

/* ---------- pagine pubbliche ---------- */
const CACHE = { indice: null, voci: {} };
const CACHE_MS = 60 * 1000;
async function indice(main) {
  const now = Date.now();
  if (CACHE.indice && now - CACHE.indice.t < CACHE_MS) return CACHE.indice.v;
  const ind = (await main.leggiIndiceWiki()) || { voci: {} };
  try { const defs = await definizioniPubbliche(main); Object.keys(ind.voci || {}).forEach((k) => { if (defs[k]) ind.voci[k].d = String(defs[k]).slice(0, 180); }); } catch (e) { /* restano quelle salvate */ }
  CACHE.indice = { t: now, v: ind.voci || {} };
  return CACHE.indice.v;
}
async function vocePubblica(main, s) {
  const now = Date.now(), c = CACHE.voci[s];
  if (c && now - c.t < CACHE_MS) return c.v;
  const v = await main.leggiVoceWiki(s);
  const pub = v && v.pub ? Object.assign({ termine: v.termine, area: v.area }, v.pub) : null;
  if (pub) { try { const d = (await definizioniPubbliche(main))[s]; if (d) pub.def = d; } catch (e) { /* resta quella dell'approvazione */ } }
  CACHE.voci[s] = { t: now, v: pub };
  return pub;
}

/* testo: paragrafi separati da una riga vuota; [[Voce]] o [[Voce|testo]] diventa link se la voce è online; *corsivo* */
function testo(t, ind, inline) {
  const riga = (r) => esc(r)
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => { const k = slug(a.replace(/&#39;/g, "'").replace(/&amp;/g, '&')), txt = b || a; return ind[k] ? '<a href="/wiki/' + k + '">' + txt + '</a>' : txt; })
    .replace(/\*([^*\n]+)\*/g, '<i>$1</i>');
  if (inline) return riga(t);
  return String(t || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => '<p>' + riga(p).replace(/\n/g, '<br>') + '</p>').join('');
}
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
function dataIt(iso) { const d = new Date(iso); if (isNaN(d)) return ''; const r = new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Rome' })); return r.getDate() + ' ' + MESI[r.getMonth()] + ' ' + r.getFullYear(); }
const areaDi = (n) => TUTTE.find((a) => a.n === Number(n)) || { n, it: '', colore: '#1F5FA8' };

const FONTI = [['Atkinson Hyperlegible', 400, 'normal', 'atkinson-hyperlegible-latin-400-normal'], ['Atkinson Hyperlegible', 700, 'normal', 'atkinson-hyperlegible-latin-700-normal'], ['Atkinson Hyperlegible', 400, 'italic', 'atkinson-hyperlegible-latin-400-italic'],
  ['Source Serif 4', 600, 'normal', 'source-serif-4-latin-600-normal'], ['Source Serif 4', 700, 'normal', 'source-serif-4-latin-700-normal'], ['Source Serif 4', 500, 'normal', 'source-serif-4-latin-500-normal'], ['Archivo', 600, 'normal', 'archivo-latin-600-normal']];
const CSS = FONTI.map((f) => "@font-face{font-family:'" + f[0] + "';font-weight:" + f[1] + ';font-style:' + f[2] + ";font-display:swap;src:url(/fonts/" + f[3] + ".woff2) format('woff2')}").join('') + `
:root{--bg:#F6F4EF;--card:#fff;--ink:#2A1F1A;--muto:#6B6258;--linea:#E3DCD0;--link:#1F5FA8;--linkb:#B5CBE8;--b:#7A2E21}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 'Atkinson Hyperlegible',Arial,sans-serif}
a{color:var(--link);text-decoration:none;border-bottom:1px solid var(--linkb)}a:hover{border-bottom-color:var(--link)}
.ph{background:#fff;border-bottom:1px solid var(--linea);padding:10px max(16px,env(safe-area-inset-right,0px)) 10px max(16px,env(safe-area-inset-left,0px))}
.phi{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:12px;flex-wrap:wrap}.marchio{display:flex;align-items:center;gap:10px;border:0;color:inherit}.marchio svg{width:40px;height:40px;flex:none}
.marchio b{display:block;font:700 17px/1.2 'Source Serif 4',Georgia,serif;color:var(--b)}.marchio span{display:block;font-size:12.5px;color:var(--muto)}
.cerca{margin-left:auto;display:flex;flex:1 1 220px;max-width:360px}.cerca input{flex:1;min-width:0;border:1px solid #DDD6C8;border-radius:999px;padding:9px 16px;font:inherit;font-size:15px;background:#FBFAF7;color:inherit}
.wrap{max-width:1180px;margin:0 auto;padding:18px max(16px,env(safe-area-inset-right,0px)) 40px max(16px,env(safe-area-inset-left,0px))}
.bc{font-size:13.5px;color:var(--muto)}.bc a{border:0}.cols{display:flex;gap:34px;margin-top:4px;align-items:flex-start}article{flex:1;min-width:0}
h1{font:700 clamp(32px,6vw,44px)/1.15 'Source Serif 4',Georgia,serif;margin:4px 0 0;border-bottom:1px solid #DDD6C8;padding-bottom:8px;text-wrap:balance}
.sub{font-size:13px;color:var(--muto);margin:6px 0 14px}.lead{font:500 19px/1.55 'Source Serif 4',Georgia,serif;margin:0 0 6px}
article h2{font:700 23px/1.3 'Source Serif 4',Georgia,serif;border-bottom:1px solid var(--linea);padding-bottom:4px;margin:24px 0 8px}
article p{font-size:16.5px;line-height:1.68;margin:0 0 11px;max-width:72ch}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}.cards a{display:block;background:#fff;border:1px solid var(--linea);border-radius:12px;padding:10px 12px}.cards a:hover{border-color:var(--linkb)}
.cards b{display:block;color:var(--link);font-size:15px}.cards span{font-size:13px;color:var(--muto);line-height:1.4;display:block;margin-top:3px}
.rev{margin-top:20px;font-size:13px;color:var(--muto);border-top:1px solid var(--linea);padding-top:10px}.fonti{font-size:13.5px;color:var(--muto)}
.ib{width:330px;background:#fff;border:1px solid #DDD6C8;border-radius:14px;overflow:hidden;flex:none}.ibh{color:#fff;font:700 20px/1.25 'Source Serif 4',Georgia,serif;padding:10px 16px}
.ibimg{padding:10px 10px 6px;text-align:center;border-bottom:1px solid #EEE8DD}.ibimg{margin:0}.ibimg svg,.ibimg img{width:100%;height:auto;display:block;border-radius:6px}.ibimg em{display:block;font-size:11.5px;color:#8A8F98;font-style:normal;line-height:1.35;margin-top:4px;padding:0 6px}
.larga{margin:16px 0 8px}.larga img{width:100%;height:auto;display:block;border:1px solid var(--linea);border-radius:10px;background:#fff}.larga span{display:block;font-size:13.5px;color:var(--muto);margin-top:6px;line-height:1.45}.larga em{display:block;font-size:12px;color:#8A8F98;font-style:normal}.ibimg a,.larga a{border:0}
.foto{margin:14px 0 6px;max-width:560px}.foto img{width:100%;height:auto;border-radius:10px;border:1px solid var(--linea);display:block}.foto figcaption{font-size:13.5px;color:var(--muto);margin-top:6px;line-height:1.45}.foto em{font-style:normal;color:#8A8F98;font-size:12px}.ibimg span{display:block;font-size:12.5px;color:var(--muto);line-height:1.35;padding:2px 6px}
dl{margin:0;padding:10px 16px 14px;display:grid;grid-template-columns:104px 1fr;gap:7px 10px;font-size:14px;line-height:1.45}dt{color:var(--muto);font-weight:700}dd{margin:0;min-width:0}
.piede{max-width:1180px;margin:0 auto;padding:0 16px 30px;font-size:13px;color:var(--muto)}
.areah{display:flex;align-items:baseline;gap:10px;margin:26px 0 8px;border-bottom:2px solid var(--c);padding-bottom:4px}.areah b{font:700 22px 'Source Serif 4',Georgia,serif}.areah span{color:var(--muto);font-size:13px}
.voci{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}.voci a{display:block;background:#fff;border:1px solid var(--linea);border-left:4px solid var(--c);border-radius:10px;padding:10px 12px}
.voci a b{display:block;color:var(--ink);font-size:15.5px}.voci a span{display:block;font-size:13px;color:var(--muto);line-height:1.4;margin-top:2px}
.vuoto{background:#fff;border:1px dashed #D5CBBA;border-radius:14px;padding:22px;color:var(--muto);text-align:center}
@media (max-width:860px){.cols{flex-direction:column-reverse}.ib{width:100%}.cerca{max-width:none;flex-basis:100%;margin-left:0}}
`;
function pagina(titolo, descr, corpo, q) {
  return '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + esc(titolo) + '</title>' +
    '<meta name="description" content="' + esc(descr) + '"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><style>' + CSS + '</style></head><body>' +
    '<header class="ph"><div class="phi"><a class="marchio" href="/wiki">' + SIGILLO + '<div><b>Glossario odontotecnico</b><span>A cura del prof. Danilo Cerrato</span></div></a>' +
    '<form class="cerca" action="/wiki" method="get" role="search"><input name="q" type="search" placeholder="Cerca una voce…" aria-label="Cerca una voce" value="' + esc(q || '') + '"></form></div></header>' +
    corpo + '<footer class="piede">Glossario odontotecnico · Laboratorio odontotecnico · <a href="/glossario">Tutti i termini del glossario</a></footer></body></html>';
}
function htmlVoce(v, ind, s) {
  const a = areaDi(v.area);
  const def = String(v.def || '');
  const lead = def ? '<b>' + esc(v.termine) + '</b> — ' + esc(def) : '';
  const corr = (v.correlate || []).map((x) => slug(x)).filter((k) => k !== s && ind[k]);
  const svg = v.disegno ? DIS.disegno(v.disegno) : '';
  const imgF = (f, cl) => '<figure class="' + cl + '"><a href="/wiki/img/' + f.img + '.jpg" target="_blank" rel="noopener" title="Apri l\'immagine grande"><img src="/wiki/img/' + f.img + '.jpg" alt="' + esc(f.didascalia || v.termine) + '" loading="lazy"></a>' + (f.didascalia ? '<span>' + testo(f.didascalia, ind, true) + '</span>' : '') + (f.credito ? '<em>' + esc(f.credito) + '</em>' : '') + '</figure>';
  const fig = v.figura && !v.figura.larga ? imgF(v.figura, 'ibimg') : '';
  const figLarga = v.figura && v.figura.larga ? imgF(v.figura, 'larga') : '';
  const foto = v.foto ? '<figure class="foto"><img src="/wiki/img/' + v.foto.img + '.jpg" alt="' + esc(v.foto.didascalia || v.termine) + '" loading="lazy">' + (v.foto.didascalia || v.foto.credito ? '<figcaption>' + (v.foto.didascalia ? testo(v.foto.didascalia, ind, true) : '') + (v.foto.credito ? ' <em>' + esc(v.foto.credito) + '</em>' : '') + '</figcaption>' : '') + '</figure>' : '';
  const righe = [['Area', esc(a.it)]];
  if (v.inglese) righe.push(['In inglese', testo(v.inglese, ind, true)]);
  if (v.etimologia) righe.push(['Etimologia', testo(v.etimologia, ind, true)]);
  (v.scheda || []).forEach((r) => righe.push([esc(r[0]), testo(r[1], ind, true)]));
  const corpo = '<main class="wrap"><div class="bc"><a href="/wiki">Wiki</a> › <a href="/wiki#area' + a.n + '" style="color:' + esc(a.colore) + '">' + esc(a.it) + '</a> › ' + esc(v.termine) + '</div>' +
    '<h1>' + esc(v.termine) + '</h1><div class="sub">Voce del glossario · ' + esc(a.it) + '</div><div class="cols"><article>' +
    (lead ? '<p class="lead">' + lead + '</p>' : '') + figLarga +
    (v.approfondimento ? '<h2>Approfondimento</h2>' + testo(v.approfondimento, ind) : '') +
    (v.laboratorio || foto ? '<h2>Nel laboratorio</h2>' + testo(v.laboratorio, ind) + foto : '') +
    (corr.length ? '<h2>Voci correlate</h2><div class="cards">' + corr.map((k) => '<a href="/wiki/' + k + '"><b>' + esc(ind[k].t) + '</b><span>' + esc(ind[k].d.length > 92 ? ind[k].d.slice(0, 90).replace(/\s+\S*$/, '') + '…' : ind[k].d) + '</span></a>').join('') + '</div>' : '') +
    (v.fonti ? '<h2>Fonti</h2><p class="fonti">' + testo(v.fonti, ind, true) + '</p>' : '') +
    '<div class="rev">Voce rivista e approvata il ' + dataIt(v.il) + ' · prof. Danilo Cerrato</div></article>' +
    '<aside class="ib"><div class="ibh" style="background:' + esc(a.colore) + '">' + esc(v.termine) + '</div>' +
    (fig || (svg ? '<div class="ibimg">' + svg + (v.disegno.didascalia ? '<span>' + esc(v.disegno.didascalia) + '</span>' : '') + '</div>' : '')) +
    '<dl>' + righe.map((r) => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl></aside></div></main>';
  return pagina(v.termine + ' · Glossario odontotecnico', def || ('Voce del glossario odontotecnico: ' + v.termine), corpo);
}
function htmlIndice(ind, q) {
  const norm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const Q = norm(q).trim();
  const tutte = Object.keys(ind).map((k) => Object.assign({ k }, ind[k])).filter((x) => !Q || norm(x.t + ' ' + x.d).indexOf(Q) >= 0)
    .sort((x, y) => x.t.localeCompare(y.t, 'it', { sensitivity: 'base' }));
  const tot = Object.keys(ind).length;
  let h = '<main class="wrap"><h1>Wiki del glossario</h1><div class="sub">' + (Q ? tutte.length + ' voci per «' + esc(q) + '»' : tot === 1 ? '1 voce approfondita' : tot + ' voci approfondite') + ' · ogni voce è rivista e approvata dal prof. Danilo Cerrato</div>';
  if (!tutte.length) h += '<div class="vuoto">' + (Q ? 'Nessuna voce trovata. <a href="/wiki">Tutte le voci</a>' : 'Le prime voci saranno online a breve. Intanto trovi tutti i termini nel <a href="/glossario">glossario</a>.') + '</div>';
  TUTTE.forEach((a) => {
    const vs = tutte.filter((x) => Number(x.a) === a.n); if (!vs.length) return;
    h += '<section id="area' + a.n + '" style="--c:' + esc(a.colore) + '"><div class="areah"><b>' + esc(a.it) + '</b><span>' + vs.length + (vs.length === 1 ? ' voce' : ' voci') + '</span></div><div class="voci">' +
      vs.map((x) => '<a href="/wiki/' + x.k + '"><b>' + esc(x.t) + '</b><span>' + esc(x.d.length > 110 ? x.d.slice(0, 108).replace(/\s+\S*$/, '') + '…' : x.d) + '</span></a>').join('') + '</div></section>';
  });
  return pagina('Wiki del glossario odontotecnico', 'Approfondimenti delle voci del glossario odontotecnico, a cura del prof. Danilo Cerrato.', h + '</main>', q);
}
function html404() {
  return pagina('Voce non trovata · Glossario odontotecnico', 'Voce non trovata', '<main class="wrap"><h1>Voce non trovata</h1><div class="sub">Questa voce non esiste o non è ancora online.</div><p><a href="/wiki">Tutte le voci della wiki</a> · <a href="/glossario">Il glossario</a></p></main>');
}

/* pagina pubblica protetta: modulo per la password (poi si ricarica la stessa voce) */
function htmlPassword() {
  return pagina('Glossario odontotecnico', 'Pagina riservata', '<main class="wrap" style="max-width:460px"><h1>Pagina riservata</h1><div class="sub">Per consultare la wiki serve la password data dal prof.</div>' +
    '<form id="pwF" style="display:flex;flex-direction:column;gap:10px;margin-top:16px"><input id="pwI" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required style="font:inherit;font-size:17px;padding:12px 14px;border:1px solid #CFC6B5;border-radius:10px">' +
    '<button type="submit" style="font:inherit;font-weight:700;font-size:16px;padding:12px;border:0;border-radius:10px;background:#1F5FA8;color:#fff;cursor:pointer">Entra</button><p id="pwE" role="alert" style="color:#B3261E;margin:0;min-height:1.4em"></p></form>' +
    '<script>document.getElementById("pwF").addEventListener("submit",function(e){e.preventDefault();var b=this.querySelector("button"),m=document.getElementById("pwE");b.disabled=true;m.textContent="";' +
    'fetch("/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({azione:"accessopub",password:document.getElementById("pwI").value})}).then(function(r){return r.json();})' +
    '.then(function(j){if(j.ok)location.reload();else{m.textContent=j.errore||"Password non corretta.";b.disabled=false;}}).catch(function(){m.textContent="Connessione assente: riprova.";b.disabled=false;});});</script></main>');
}
module.exports = { definizioniPubbliche, htmlPassword, DEFS, immagine, immaginePubblica, slug, catalogo, pulisci, anteprima, elenco, salva, approva, rimanda, ritira, importa, indice, vocePubblica, htmlVoce, htmlIndice, html404, CACHE };
