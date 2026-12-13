/**
 * «Caccia all'errore»: attività a 4 fasi sulle schede della wiki (solo voci approvate).
 *   Fase 1 · caccia: 5 schede alterate, una alla volta, timer di 1 minuto per errore (minimo 10) + minuti extra.
 *            2 punti per scheda risolta, 1 con almeno metà degli errori; meno di 3 risolte → escluso, voto 3.
 *   Fase 2 · studio: ripassi su 9 schede (5 + 4 aggiuntive); preparazione = domande sapute ÷ totali; sotto il 60% → escluso, voto 4.
 *   Fase 3 · riassunto: 9 capitoli, 20 minuti l'uno (+ extra), 150–300 parole, tutto registrato; capitoli mancanti → escluso, voto 4.
 *   Fase 4 · interrogazione: una domanda per scheda; sufficienza con 7 su 9.
 *   Voto unico: caccia 30% + riassunto 20% + interrogazione 50%, arrotondato (sopra ,5 si sale).
 * Le versioni con gli errori le prepara Claude fuori dall'app (file da importare): {{giusta|sbagliata|altra|altra|altra}}.
 * Valgono solo se il testo coincide con la voce approvata in quel momento (impronta del testo).
 * Dati: config/_caccia (impostazioni e assegnazioni), caccia_ver/<voce> (versioni), caccia_st/<spazio__alunno> (percorso),
 *       caccia_txt/<spazio__alunno__k> (istantanee della scrittura per il replay).
 */
const crypto = require('crypto');
const L = require('./logica');
const W = require('./wiki');

const err = (m) => L.errore(m);
const MIN = 60000, GIORNO = 86400000;
const N_CACCIA = 5, N_EXTRA = 4, N_TOT = 9;
const CAP_MIN = 20, PAROLE_MIN = 150, PAROLE_MAX = 300, SOGLIA_PREP = 60, SOGLIA_RISOLTE = 3;
const PESI = { f1: 0.3, f3: 0.2, f4: 0.5 };
const SCALA_ORALE = { 9: 10, 8.5: 9, 8: 8, 7.5: 7, 7: 6, 6.5: 5.5, 6: 5, 5.5: 4.5 };
const VOTO_ESCL = { f1: 3, f2: 4, f3: 4 };
const PAUSA_SERIE = 5, PAUSA_MS = 30000;
const STOP = new Set('alla alle agli allo anche ancora come così cioè con cui dalla dalle dagli dello della delle degli dove dentro dopo durante essere hanno molto nella nelle negli nello ogni oppure perché perciò poco prima quale quando quanto quella quelle quelli quello questa queste questi questo quindi resta sono sotto sulla sulle sugli sullo tanto tutte tutti viene vengono rispetto mentre senza circa sarà sempre stesso stessa loro però tutto tutta altro altra altri altre fino verso'.split(' '));
const giornoRoma = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const arrot = (x) => { const r = Math.floor(x + 1e-9); return x - r > 0.5 + 1e-9 ? r + 1 : r; };
const r1 = (x) => Math.round(x * 10) / 10;

/* ---------- testo delle schede ---------- */
// testo di una voce approvata: approfondimento + laboratorio, senza collegamenti [[…]] né *corsivi*
function testoVoce(pub) {
  const pulito = (t) => String(t || '').replace(/\r/g, '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => b || a).replace(/\*([^*\n]+)\*/g, '$1').trim();
  return [pulito(pub && pub.approfondimento), pulito(pub && pub.laboratorio)].filter(Boolean).join('\n\n');
}
const normT = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const impronta = (t) => crypto.createHash('sha1').update(normT(t)).digest('hex').slice(0, 16);
const LET = 'A-Za-zÀ-ÖØ-öø-ÿ0-9';
const RE_TOK = new RegExp('\\{\\{([^}]+)\\}\\}|([' + LET + ']+)|(\\n\\s*\\n)|(\\s+)|([^\\s' + LET + '{]+)', 'g');
// versione con errori → elementi: w (parola), e (errore), s (spazio), n (a capo), p (punteggiatura); s = numero di frase
function tokens(v) {
  const out = []; let m, frase = 0, ne = 0; RE_TOK.lastIndex = 0;
  while ((m = RE_TOK.exec(v))) {
    if (m[1]) { const o = m[1].split('|').map((x) => x.trim()); out.push({ k: 'e', orig: o[0], wrong: o[1], opts: o, e: ne++, s: frase }); }
    else if (m[2]) out.push({ k: 'w', x: m[2], s: frase });
    else if (m[3]) { out.push({ k: 'n', s: frase }); frase++; }
    else if (m[4]) out.push({ k: 's', s: frase });
    else { out.push({ k: 'p', x: m[5], s: frase }); if (/[.!?]/.test(m[5])) frase++; }
  }
  out.forEach((t, i) => { t.i = i; });
  return out;
}
const toccabile = (t) => t.k === 'e' || (t.k === 'w' && (/\d/.test(t.x) || (t.x.length >= 4 && !STOP.has(t.x.toLowerCase()))));
const originale = (tk) => tk.map((t) => (t.k === 'e' ? t.orig : t.k === 'w' || t.k === 'p' ? t.x : t.k === 'n' ? '\n\n' : ' ')).join('');
// controllo di una versione: errori ben formati e testo identico a quello della voce
function verificaVersione(testo, sorgente) {
  const tk = tokens(testo), errs = tk.filter((t) => t.k === 'e');
  if (errs.length < 3) return 'meno di 3 errori';
  for (const e of errs) {
    if (e.opts.length !== 5) return '«' + e.orig + '»: servono 5 opzioni';
    if (new Set(e.opts.map((x) => x.toLowerCase())).size !== 5) return '«' + e.orig + '»: opzioni ripetute';
    if (!e.orig || !e.wrong || e.orig.toLowerCase() === e.wrong.toLowerCase()) return '«' + e.orig + '»: la parola sbagliata deve essere diversa';
  }
  if (normT(originale(tk)) !== normT(sorgente)) return 'il testo non coincide con la voce approvata';
  return '';
}
const errAttivi = (ver) => tokens(ver.testo).filter((t) => t.k === 'e' && !(ver.scarti || []).includes(t.e));
const minutiScheda = (ver) => Math.max(10, errAttivi(ver).length);

/* ---------- configurazione ---------- */
const CFG0 = () => ({ stato: 'bozza', classi: [], scad: { f1: '', f2: '', f3: '', f4: '' }, extra: {}, asg: {}, creata: new Date().toISOString() });
async function cfg(main) { return Object.assign(CFG0(), (await main.leggiCaccia()) || {}); }
const gruppoDi = (classe) => (/^4/.test(String(classe || '')) ? 4 : 3);
const ms = (iso) => (iso ? new Date(iso).getTime() : NaN);

// tutti gli studenti delle classi scelte (anche delle altre attività, es. 4E), con la chiave spazio__id
async function studenti(dbf, main, classi) {
  const reg = (await main.leggiRegistro()) || [], out = [];
  for (const sp of ['main'].concat(reg.map((x) => x.id).filter((x) => x && x !== 'main'))) {
    let st; try { st = await dbf(sp).leggiTutto(); } catch (e) { continue; }
    (st.alunni || []).forEach((a) => {
      const classe = L.classeDi(a);
      if (classi && !classi.includes(classe)) return;
      out.push({ key: sp + '__' + a.id, spazio: sp, id: a.id, nome: a.nome, classe, gruppo: gruppoDi(classe), codice: a.codice });
    });
  }
  return out.sort((a, b) => a.classe.localeCompare(b.classe) || String(a.nome).localeCompare(String(b.nome)));
}
async function classiDisponibili(dbf, main) {
  const s = await studenti(dbf, main, null), c = {};
  s.forEach((x) => { c[x.classe] = (c[x.classe] || 0) + 1; });
  return Object.keys(c).sort().map((k) => ({ classe: k, n: c[k], gruppo: gruppoDi(k) }));
}

/* ---------- schede: voci approvate e versioni ---------- */
async function schede(main) {
  const [voci, vers] = await Promise.all([main.leggiWiki(), main.leggiVersioniCaccia()]);
  const cat = {}; W.catalogo().forEach((t) => { cat[t.slug] = t; });
  const V = {}; vers.forEach((v) => { V[v.id] = v; });
  return voci.filter((v) => v.pub && cat[v.id]).map((v) => {
    const src = testoVoce(v.pub), h = impronta(src), ver = V[v.id] || null;
    const stato = !ver ? 'manca' : ver.base !== h ? 'superata' : ver.ok ? 'pronta' : 'controllo';
    return { slug: v.id, termine: cat[v.id].termine, area: cat[v.id].area, gruppo: cat[v.id].q, testo: src, base: h, ver, stato, errori: ver && ver.base === h ? errAttivi(ver).length : 0 };
  });
}

/* ---------- percorso di uno studente: chiusura delle fasi alla scadenza ---------- */
const S0 = () => ({ f1: { sk: [] }, f2: { sap: {}, giorni: {}, ripassi: 0, corso: null }, f3: { cap: [] }, riass: null, orale: null });
function apertaScheda(x, now) { return x && x.st === 'corso' && now < x.t0 + x.dur * 1000; }
function chiudiScaduti(st, now) {
  (st.f1.sk || []).forEach((x) => { if (x.st === 'corso' && now >= x.t0 + x.dur * 1000) x.st = 'scaduta'; });
  (st.f3.cap || []).forEach((c) => { if (c.st === 'corso' && now >= c.t0 + c.dur * 1000 + 20000) c.st = parole(c.testo) >= PAROLE_MIN ? 'consegnato' : 'perso'; });
}
const puntiScheda = (x) => (x.st === 'risolta' ? 2 : x.n && Object.keys(x.trov || {}).length >= x.n / 2 ? 1 : 0);
// esiti delle fasi già scadute (la scheda o il capitolo aperti prima della scadenza finiscono il loro tempo)
function aggiornaEsiti(C, st, now) {
  chiudiScaduti(st, now);
  let cambia = false;
  if (!st.esito1 && now >= ms(C.scad.f1) && !(st.f1.sk || []).some((x) => apertaScheda(x, now))) {
    const sk = st.f1.sk || [];
    const ris = sk.filter((x) => x.st === 'risolta').length, voto = sk.reduce((a, x) => a + puntiScheda(x), 0);
    st.esito1 = { ris, voto, passa: ris >= SOGLIA_RISOLTE, il: now }; cambia = true;
  }
  if (st.esito1 && st.esito1.passa && !st.esito2 && now >= ms(C.scad.f2)) { const p = st.f2.prepUltima || 0; st.esito2 = { p, passa: p >= SOGLIA_PREP, il: now }; cambia = true; }
  if (st.esito2 && st.esito2.passa && !st.esito3 && now >= ms(C.scad.f3) && !(st.f3.cap || []).some((c) => c.st === 'corso')) {
    const cons = (st.f3.cap || []).filter((c) => c.st === 'consegnato').length;
    st.esito3 = { cons, passa: cons >= N_TOT, il: now }; cambia = true;
  }
  return cambia;
}
function votoOrale(r) { const c = (r || []).reduce((a, x) => a + (Number(x) || 0), 0); return { c, voto: SCALA_ORALE[c] || (c > 9 ? 10 : 4) }; }
function votoFinale(st) {
  if (st.esito1 && !st.esito1.passa) return { voto: VOTO_ESCL.f1, escluso: 1 };
  if (st.esito2 && !st.esito2.passa) return { voto: VOTO_ESCL.f2, escluso: 2 };
  if (st.esito3 && !st.esito3.passa) return { voto: VOTO_ESCL.f3, escluso: 3 };
  if (!(st.esito1 && st.riass && st.riass.voto != null && st.orale && st.orale.voto != null)) return null;
  const m = st.esito1.voto * PESI.f1 + st.riass.voto * PESI.f3 + st.orale.voto * PESI.f4;
  return { media: r1(m * 100) / 100, voto: arrot(m) };
}
const parole = (t) => String(t || '').trim().split(/\s+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w)).length;

/* ---------- studente ---------- */
async function chi(d, codice) {
  const a = await d.alunnoDaCodice(String(codice || '').trim().toUpperCase());
  if (!a) err('Codice non riconosciuto. Controlla di averlo scritto bene.');
  return { a, key: (d.spazio || 'main') + '__' + a.id, classe: L.classeDi(a) };
}
async function contesto(d, p, main) {
  const { a, key, classe } = await chi(d, p.codice), C = await cfg(main);
  if (C.stato !== 'attiva' || !C.classi.includes(classe)) err('La caccia all\'errore non è attiva per la tua classe.');
  const asg = C.asg[key];
  if (!asg) err('Non hai schede assegnate: avvisa il professore.');
  const st = Object.assign(S0(), (await main.leggiStatoCaccia(key)) || {});
  st.f1 = Object.assign({ sk: [] }, st.f1); st.f2 = Object.assign(S0().f2, st.f2); st.f3 = Object.assign({ cap: [] }, st.f3);
  return { a, key, classe, C, asg, st, now: Date.now() };
}
async function versioneDi(main, slug) {
  const [ver, voce] = await Promise.all([main.leggiVersioneCaccia(slug), main.leggiVoceWiki(slug)]);
  if (!ver || !voce || !voce.pub || ver.base !== impronta(testoVoce(voce.pub))) err('Questa scheda è in aggiornamento: avvisa il professore.');
  return ver;
}
const extraMin = (C, key) => Math.max(0, Number(C.extra[key]) || 0);
function fase(C, st, now) {
  if (now < ms(C.scad.f1) || !st.esito1) return 1;
  if (!st.esito1.passa) return 0;
  if (!st.esito2) return 2; if (!st.esito2.passa) return 0;
  if (!st.esito3) return 3; if (!st.esito3.passa) return 0;
  return 4;
}
function prepDi(st, items) { const tot = items.length; if (!tot) return 0; return Math.round(items.filter((x) => st.f2.sap[x.key]).length / tot * 100); }
async function items9(main, asg) {
  const out = [];
  for (const slug of asg.s.concat(asg.x)) {
    const ver = await main.leggiVersioneCaccia(slug); if (!ver) continue;
    const tk = tokens(ver.testo), scarti = ver.scarti || [];
    tk.filter((t) => t.k === 'e' && !scarti.includes(t.e)).forEach((t) => out.push({ key: slug + '|' + t.e, slug, e: t.e, tk, t }));
  }
  return out;
}
// vista per lo studente: niente soluzioni finché la fase 1 non è chiusa
async function vistaStudente(ctx, main) {
  const { C, st, asg, now, key } = ctx;
  const its = st.esito1 && st.esito1.passa ? await items9(main, asg) : [];
  st._prep = prepDi(st, its);
  const f = fase(C, st, now), out = { fase: f, scad: C.scad, ora: now, extra: extraMin(C, key), voto: votoFinale(st) };
  out.f1 = asg.s.map((slug, i) => {
    const x = st.f1.sk[i] || { st: 'chiusa' };
    const disp = x.st === 'chiusa' && now < ms(C.scad.f1) && st.f1.sk.slice(0, i).length === i && st.f1.sk.slice(0, i).every((y) => y.st === 'risolta' || y.st === 'scaduta');
    return { i, st: x.st, disp, fine: x.st === 'corso' ? x.t0 + x.dur * 1000 : null, titolo: x.st === 'chiusa' ? null : x.termine };
  });
  if (st.esito1) out.esito1 = Object.assign({}, st.esito1, { schede: asg.s.map((slug, i) => { const x = st.f1.sk[i] || {}; return { termine: x.termine || '', st: x.st || 'mai', trov: Object.keys(x.trov || {}).length, n: x.n || 0, punti: puntiScheda(x) }; }) });
  if (st.esito1 && st.esito1.passa) {
    out.prep = st._prep; out.nDom = its.length; out.giorni = Object.keys(st.f2.giorni || {}).sort(); out.ripassi = st.f2.ripassi || 0;
    out.cartella = [];
    for (const slug of asg.s.concat(asg.x)) { const ver = await main.leggiVersioneCaccia(slug); out.cartella.push({ slug, termine: ver ? ver.termine : slug, extra: asg.x.includes(slug), risolta: (st.f1.sk[asg.s.indexOf(slug)] || {}).st === 'risolta' }); }
  }
  if (st.esito2) out.esito2 = st.esito2;
  if (st.esito2 && st.esito2.passa) out.f3 = asg.s.concat(asg.x).map((slug, k) => { const c = st.f3.cap[k] || { st: 'chiuso' }; return { k, st: c.st, parole: parole(c.testo), fine: c.st === 'corso' ? c.t0 + c.dur * 1000 : null, termine: (out.cartella[k] || {}).termine }; });
  if (st.esito3) out.esito3 = st.esito3;
  return out;
}
async function salvaSe(main, key, st, cambia) { if (cambia) { const c = Object.assign({}, st); delete c._prep; await main.scriviStatoCaccia(key, c); } }

async function entra(d, p, main) {
  const ctx = await contesto(d, p, main);
  const cambia = aggiornaEsiti(ctx.C, ctx.st, ctx.now);
  const v = await vistaStudente(ctx, main);
  await salvaSe(main, ctx.key, ctx.st, cambia);
  return Object.assign({ nome: L.nomePubblico(ctx.a.nome), classe: ctx.classe }, v);
}
// fase 1: testo alterato della scheda, senza soluzioni
function vistaScheda(ver, x) {
  const tk = tokens(ver.testo), scarti = ver.scarti || [];
  return tk.map((t) => {
    if (t.k === 'e') {
      if (scarti.includes(t.e)) return { k: 'w', x: t.orig };
      if (x.trov[t.e]) return { k: 'w', x: t.orig, ok: 1, i: t.i };
      return { k: 'w', x: t.wrong, i: t.i, t: 1 };
    }
    if (t.k === 'w') return x.falsi[t.i] ? { k: 'w', x: t.x, no: 1 } : toccabile(t) ? { k: 'w', x: t.x, i: t.i, t: 1 } : { k: 'w', x: t.x };
    return t.k === 'p' ? { k: 'p', x: t.x } : { k: t.k };
  });
}
function statoScheda(ver, x, now) { return { titolo: ver.termine, fine: x.t0 + x.dur * 1000, ora: now, resta: x.n - Object.keys(x.trov).length, pausa: x.pausa > now ? x.pausa : 0, st: x.st, testo: vistaScheda(ver, x) }; }
async function apri(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, asg, now, key } = ctx;
  aggiornaEsiti(C, st, now);
  const i = Number(p.i);
  if (!(i >= 0 && i < N_CACCIA)) err('Scheda non valida.');
  let x = st.f1.sk[i];
  if (!x) {
    if (now < ms(C.inizio || 0)) err('La caccia all\'errore non è ancora iniziata.');
    if (now >= ms(C.scad.f1)) err('La fase 1 è chiusa.');
    if (st.f1.sk.length !== i || st.f1.sk.some((y) => y.st === 'corso')) err('Prima completa la scheda precedente.');
    const ver = await versioneDi(main, asg.s[i]);
    x = { slug: asg.s[i], termine: ver.termine, st: 'corso', t0: now, n: errAttivi(ver).length, dur: (minutiScheda(ver) + extraMin(C, key)) * 60, trov: {}, falsi: {}, serie: 0, pausa: 0, tent: 0 };
    st.f1.sk.push(x);
    await salvaSe(main, key, st, true);
  }
  const ver = await main.leggiVersioneCaccia(x.slug);
  return statoScheda(ver, x, now);
}
async function opzioni(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, now, key } = ctx;
  aggiornaEsiti(C, st, now);
  const x = st.f1.sk[Number(p.i)];
  if (!x || x.st !== 'corso') { await salvaSe(main, key, st, true); err('Il tempo di questa scheda è finito.'); }
  if (x.pausa > now) err('Rileggi con calma: la scheda riprende tra poco.');
  const ver = await main.leggiVersioneCaccia(x.slug), tk = tokens(ver.testo), t = tk[Number(p.t)];
  if (!t || !toccabile(t) || (t.k === 'e' && (x.trov[t.e] || (ver.scarti || []).includes(t.e))) || (t.k === 'w' && x.falsi[t.i])) err('Parola non valida.');
  let o;
  if (t.k === 'e') o = mix(t.opts);
  else if (/^\d+$/.test(t.x)) { const n = Number(t.x); o = mix([t.x].concat(mix([n * 2, Math.max(0, Math.round(n / 2)), n + 10, n + 1, n > 1 ? n - 1 : n + 3, n * 10].map(String).filter((v, k, a) => v !== t.x && a.indexOf(v) === k)).slice(0, 4))); }
  else {
    const banca = [...new Set(tk.filter((y) => (y.k === 'w' && y.x.length >= 5 && !STOP.has(y.x.toLowerCase()) && !/\d/.test(y.x)) || y.k === 'e').map((y) => (y.k === 'e' ? y.orig : y.x).toLowerCase()))].filter((w) => w !== t.x.toLowerCase());
    o = mix([t.x].concat(mix(banca).slice(0, 4)));
  }
  return { opzioni: o, parola: t.k === 'e' ? t.wrong : t.x };
}
async function scegli(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, now, key } = ctx;
  aggiornaEsiti(C, st, now);
  const x = st.f1.sk[Number(p.i)];
  if (!x || x.st !== 'corso') { await salvaSe(main, key, st, true); err('Il tempo di questa scheda è finito.'); }
  if (x.pausa > now) err('Rileggi con calma: la scheda riprende tra poco.');
  const ver = await main.leggiVersioneCaccia(x.slug), tk = tokens(ver.testo), t = tk[Number(p.t)], o = String(p.o || '');
  if (!t || !toccabile(t)) err('Parola non valida.');
  let esito;
  x.tent = (x.tent || 0) + 1;
  if (t.k === 'e' && !(ver.scarti || []).includes(t.e)) {
    if (o.toLowerCase() === t.orig.toLowerCase()) { x.trov[t.e] = now; x.serie = 0; esito = 'giusta'; if (Object.keys(x.trov).length >= x.n) { x.st = 'risolta'; x.fineIl = now; } }
    else esito = 'riprova';
  } else if (o.toLowerCase() === String(t.x || t.orig).toLowerCase()) esito = 'invariata';
  else { x.falsi[t.i] = now; x.serie = (x.serie || 0) + 1; esito = 'corretta'; if (x.serie >= PAUSA_SERIE) { x.serie = 0; x.pausa = now + PAUSA_MS; esito = 'pausa'; } }
  await salvaSe(main, key, st, true);
  return Object.assign({ esito }, statoScheda(ver, x, now));
}
// cartella: scheda vera (dopo la chiusura della fase 1), con errori trovati e mancati o punti chiave
async function leggiScheda(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, asg, now, key } = ctx;
  if (aggiornaEsiti(C, st, now)) await salvaSe(main, key, st, true);
  if (!st.esito1 || !st.esito1.passa) err('La cartella si apre alla chiusura della fase 1.');
  const tutte = asg.s.concat(asg.x), slug = tutte[Number(p.k)];
  if (!slug) err('Scheda non trovata.');
  const ver = await main.leggiVersioneCaccia(slug), tk = tokens(ver.testo), scarti = ver.scarti || [], i = asg.s.indexOf(slug), x = st.f1.sk[i] || { trov: {} };
  return { termine: ver.termine, extra: i < 0, testo: tk.map((t) => (t.k === 'e' ? (scarti.includes(t.e) ? { k: 'w', x: t.orig } : { k: 'w', x: t.orig, m: i < 0 ? 'key' : x.trov[t.e] ? 'ok' : 'miss' }) : t.k === 'w' || t.k === 'p' ? { k: t.k, x: t.x } : { k: t.k })) };
}
/* fase 2: ripassi */
function frase(tk, t) { return tk.filter((y) => y.s === t.s && y.k !== 'n').map((y) => (y.i === t.i ? '___' : y.k === 'e' ? y.orig : y.k === 's' ? ' ' : y.x)).join('').trim(); }
async function ripasso(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, asg, now, key } = ctx;
  aggiornaEsiti(C, st, now);
  if (fase(C, st, now) !== 2) err('I ripassi sono aperti solo durante la fase 2.');
  const its = await items9(main, asg);
  const q = mix(its).sort((a, b) => (st.f2.sap[a.key] ? 1 : 0) - (st.f2.sap[b.key] ? 1 : 0)).slice(0, 10).map((x) => ({ key: x.key, o: mix(x.t.opts), f: frase(x.tk, x.t), termine: '' }));
  for (const x of q) { const v = await main.leggiVersioneCaccia(x.key.split('|')[0]); x.termine = v ? v.termine : ''; }
  st.f2.corso = { q, n: 0, ok: 0, il: now };
  await salvaSe(main, key, st, true);
  return { q: q.map((x) => ({ f: x.f, o: x.o, termine: x.termine })), n: 0 };
}
async function risposta(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, asg, now, key } = ctx;
  aggiornaEsiti(C, st, now);
  if (fase(C, st, now) !== 2) err('I ripassi sono aperti solo durante la fase 2.');
  const R = st.f2.corso; if (!R || R.n >= R.q.length) err('Nessun ripasso in corso.');
  const x = R.q[R.n], [slug, e] = x.key.split('|'), ver = await main.leggiVersioneCaccia(slug), t = tokens(ver.testo).find((y) => y.k === 'e' && y.e === Number(e));
  const ok = String(p.o || '').toLowerCase() === t.orig.toLowerCase();
  st.f2.sap[x.key] = ok; if (ok) R.ok++; R.n++;
  st.f2.giorni[giornoRoma(now)] = (st.f2.giorni[giornoRoma(now)] || 0) + 1;
  if (R.n >= R.q.length) { st.f2.ripassi = (st.f2.ripassi || 0) + 1; st.f2.storia = (st.f2.storia || []).concat([{ il: now, ok: R.ok }]).slice(-60); }
  const its = await items9(main, asg); st.f2.prepUltima = prepDi(st, its);
  await salvaSe(main, key, st, true);
  return { ok, giusta: t.orig, ok10: R.ok, n: R.n, fine: R.n >= R.q.length, prep: st.f2.prepUltima };
}
/* fase 3: capitoli */
async function capApri(d, p, main) {
  const ctx = await contesto(d, p, main), { C, st, asg, now, key } = ctx;
  aggiornaEsiti(C, st, now);
  if (fase(C, st, now) !== 3) err('Il riassunto si scrive solo durante la fase 3.');
  const k = Number(p.k); if (!(k >= 0 && k < N_TOT)) err('Capitolo non valido.');
  let c = st.f3.cap[k];
  if (!c) {
    if (now >= ms(C.scad.f3)) err('La fase 3 è chiusa.');
    if (st.f3.cap.length !== k || st.f3.cap.some((y) => y.st === 'corso')) err('Prima completa il capitolo precedente.');
    const ver = await main.leggiVersioneCaccia(asg.s.concat(asg.x)[k]);
    c = { slug: asg.s.concat(asg.x)[k], termine: ver ? ver.termine : '', st: 'corso', t0: now, dur: (CAP_MIN + extraMin(C, key)) * 60, testo: '', reg: { tasti: 0, canc: 0, pause: 0, maxIns: 0, uscite: [] } };
    st.f3.cap.push(c); await salvaSe(main, key, st, true);
  }
  if (c.st !== 'corso') err('Questo capitolo è già chiuso.');
  return { k, termine: c.termine, testo: c.testo, fine: c.t0 + c.dur * 1000, ora: now, uscite: (c.reg.uscite || []).length };
}
async function capSalva(d, p, main) {
  const ctx = await contesto(d, p, main), { st, now, key } = ctx;
  const k = Number(p.k), c = st.f3.cap[k];
  if (!c || c.st !== 'corso') err('Questo capitolo è già chiuso.');
  if (now > c.t0 + c.dur * 1000 + 20000) { chiudiScaduti(st, now); await salvaSe(main, key, st, true); err('Il tempo del capitolo è finito.'); }
  let testo = String(p.testo || '').slice(0, 6000);
  if (parole(testo) > PAROLE_MAX) testo = testo.trim().split(/\s+/).slice(0, PAROLE_MAX).join(' ');
  const e = p.ev || {}, R = c.reg;
  R.tasti = Math.max(R.tasti || 0, Number(e.tasti) || 0); R.canc = Math.max(R.canc || 0, Number(e.canc) || 0); R.pause = Math.max(R.pause || 0, Number(e.pause) || 0);
  R.maxIns = Math.max(R.maxIns || 0, Number(e.maxIns) || 0); R.incolla = Math.max(R.incolla || 0, Number(e.incolla) || 0);
  (Array.isArray(e.uscite) ? e.uscite : []).slice(0, 50).forEach((u) => { if (u && Number(u.t) && !R.uscite.some((y) => y.t === Number(u.t))) R.uscite.push({ t: Number(u.t), ms: Math.max(0, Number(u.ms) || 0) }); });
  R.uscite = R.uscite.slice(-80);
  const cambiato = testo !== c.testo; c.testo = testo;
  if (cambiato) { const id = key + '__' + k, doc = (await main.leggiTestoCaccia(id)) || { snap: [] }; doc.snap.push([Math.round((now - c.t0) / 1000), testo]); doc.snap = doc.snap.slice(-200); await main.scriviTestoCaccia(id, doc); }
  let fine = false;
  if (p.consegna) { if (parole(testo) < PAROLE_MIN) err('Servono almeno ' + PAROLE_MIN + ' parole.'); c.st = 'consegnato'; c.il = now; fine = true; }
  await salvaSe(main, key, st, true);
  return { ok: true, parole: parole(testo), consegnato: fine };
}

/* ---------- docente (solo prof. Cerrato) ---------- */
async function admin(main, p) { await L.verificaAdmin(main, p.codice); }
// coerenza di un capitolo con la sua scheda: pertinenza, punti chiave ripresi, errori noti scritti
const radice = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 6);
function coerenza(ver, testo) {
  const tk = tokens(ver.testo), scarti = ver.scarti || [];
  const parole_ = (t) => (String(t).match(new RegExp('[' + LET + ']+', 'g')) || []).filter((w) => w.length >= 5 && !STOP.has(w.toLowerCase()));
  const sch = new Set(parole_(originale(tk)).map(radice)), mie = new Set(parole_(testo).map(radice));
  const comuni = [...sch].filter((x) => mie.has(x)).length, pert = sch.size ? Math.min(1, comuni / Math.min(25, sch.size)) : 0;
  const err_ = tk.filter((t) => t.k === 'e' && !scarti.includes(t.e));
  const presi = err_.filter((t) => mie.has(radice(t.orig))).map((t) => t.orig);
  const noti = []; err_.forEach((t) => { if (!mie.has(radice(t.orig))) t.opts.slice(1).forEach((w) => { if (w.length >= 4 && mie.has(radice(w)) && !sch.has(radice(w))) noti.push(w + ' (al posto di ' + t.orig + ')'); }); });
  const cop = err_.length ? presi.length / err_.length : 0;
  return { pert: Math.round(pert * 100), cop: Math.round(cop * 100), presi, tot: err_.length, noti, giudizio: noti.length ? 'errori' : pert >= 0.5 && cop >= 0.4 ? 'coerente' : pert >= 0.25 ? 'parziale' : 'fuori tema' };
}
function sospetti(c) {
  const R = c.reg || {}, n = parole(c.testo), out = [];
  const usc = R.uscite || [], durUsc = usc.reduce((a, u) => a + (u.ms || 0), 0);
  if (usc.length >= 3) out.push(usc.length + ' uscite dall\'app');
  if (durUsc >= 60000) out.push('fuori dall\'app ' + Math.round(durUsc / 60000) + ' min');
  if (n >= 100 && R.tasti && R.canc / R.tasti < 0.02) out.push('quasi nessuna correzione');
  if (R.maxIns >= 40) out.push('testo comparso tutto insieme (' + R.maxIns + ' caratteri)');
  if (R.incolla) out.push('tentativi di incollare: ' + R.incolla);
  const min = c.il && c.t0 ? (c.il - c.t0) / 60000 : null;
  if (min && n / min > 35) out.push('scritto molto velocemente (' + Math.round(n / min) + ' parole al minuto)');
  return out;
}
function riepilogo(C, s, st, now) {
  aggiornaEsiti(C, st, now);
  const sk = st.f1.sk || [], caps = st.f3.cap || [];
  return {
    key: s.key, nome: s.nome, classe: s.classe, extra: extraMin(C, s.key), asg: C.asg[s.key] || null, fase: C.stato === 'attiva' ? fase(C, st, now) : null,
    f1: { aperte: sk.length, risolte: sk.filter((x) => x.st === 'risolta').length, trovati: sk.reduce((a, x) => a + Object.keys(x.trov || {}).length, 0), errori: sk.reduce((a, x) => a + (x.n || 0), 0), falsi: sk.reduce((a, x) => a + Object.keys(x.falsi || {}).length, 0), tempo: sk.reduce((a, x) => a + Math.max(0, Math.min((x.fineIl || now), x.t0 + x.dur * 1000) - x.t0), 0) },
    esito1: st.esito1 || null, prep: st.esito2 ? st.esito2.p : st.f2.prepUltima || 0, giorni: Object.keys(st.f2.giorni || {}).length, ripassi: st.f2.ripassi || 0, esito2: st.esito2 || null,
    f3: { cons: caps.filter((c) => c.st === 'consegnato').length, persi: caps.filter((c) => c.st === 'perso').length, sospetti: caps.reduce((a, c) => a + (sospetti(c).length ? 1 : 0), 0) }, esito3: st.esito3 || null,
    riass: st.riass || null, orale: st.orale || null, finale: votoFinale(st)
  };
}
async function quadro(d, p, main, dbf) {
  await admin(main, p);
  const C = await cfg(main), now = Date.now();
  const [sch, classi, stati] = await Promise.all([schede(main), classiDisponibili(dbf, main), main.leggiStatiCaccia()]);
  const S = {}; stati.forEach((x) => { S[x.id] = x; });
  const stud = C.classi.length ? await studenti(dbf, main, C.classi) : [];
  const righe = stud.map((s) => { const st = Object.assign(S0(), S[s.key] || {}); st.f1 = Object.assign({ sk: [] }, st.f1); st.f2 = Object.assign(S0().f2, st.f2); st.f3 = Object.assign({ cap: [] }, st.f3); return riepilogo(C, s, st, now); });
  const per = (g) => { const x = sch.filter((v) => v.gruppo === g); return { approvate: x.length, pronte: x.filter((v) => v.stato === 'pronta').length, controllo: x.filter((v) => v.stato === 'controllo').length, manca: x.filter((v) => v.stato === 'manca').length, superate: x.filter((v) => v.stato === 'superata').length }; };
  const servono = { 3: stud.filter((s) => s.gruppo === 3).length * N_TOT, 4: stud.filter((s) => s.gruppo === 4).length * N_TOT };
  return { cfg: C, classi, schede: { 3: per(3), 4: per(4) }, servono, elenco: sch.map((v) => ({ slug: v.slug, termine: v.termine, gruppo: v.gruppo, stato: v.stato, errori: v.errori })), studenti: righe, ora: now, regole: { N_CACCIA, N_EXTRA, CAP_MIN, PAROLE_MIN, PAROLE_MAX, SOGLIA_PREP, SOGLIA_RISOLTE, PESI, VOTO_ESCL } };
}
async function imposta(d, p, main, dbf) {
  await admin(main, p);
  const C = await cfg(main);
  if (p.classi) { if (C.stato === 'attiva') err('Le classi non si cambiano ad attività avviata.'); C.classi = (Array.isArray(p.classi) ? p.classi : []).map(String).slice(0, 12); }
  if (p.scad) ['f1', 'f2', 'f3', 'f4'].forEach((k) => { if (p.scad[k] !== undefined) { const v = String(p.scad[k] || ''); if (v && isNaN(ms(v))) err('Data non valida.'); C.scad[k] = v ? new Date(v).toISOString() : ''; } });
  if (p.extra) Object.keys(p.extra).forEach((k) => { const m = Math.max(0, Math.min(60, Math.round(Number(p.extra[k]) || 0))); if (m) C.extra[k] = m; else delete C.extra[k]; });
  const sc = C.scad;
  if (sc.f1 && sc.f2 && sc.f3 && sc.f4 && !(ms(sc.f1) < ms(sc.f2) && ms(sc.f2) < ms(sc.f3) && ms(sc.f3) <= ms(sc.f4))) err('Le scadenze devono essere in ordine: fase 1, fase 2, fase 3, fase 4.');
  await main.scriviCaccia(C);
  return quadro(d, p, main, dbf);
}
/* versioni: esportazione per Claude, importazione, controllo rapido */
async function esporta(d, p, main) {
  await admin(main, p);
  const sch = await schede(main);
  return { schede: sch.filter((v) => (p.tutte ? true : v.stato === 'manca' || v.stato === 'superata')).map((v) => ({ slug: v.slug, termine: v.termine, gruppo: v.gruppo, base: v.base, testo: v.testo })) };
}
async function importa(d, p, main) {
  await admin(main, p);
  const arr = p.file && Array.isArray(p.file.versioni) ? p.file.versioni : null;
  if (!arr || !arr.length) err('Il file non contiene versioni.');
  const sch = await schede(main), per = {}; sch.forEach((v) => { per[v.slug] = v; });
  const ok = [], scarti = [];
  for (const x of arr.slice(0, 600)) {
    const v = per[String(x && x.slug || '')];
    if (!v) { scarti.push({ slug: x && x.slug, motivo: 'voce non approvata o inesistente' }); continue; }
    const testo = String(x.testo || '');
    const m = verificaVersione(testo, v.testo);
    if (m) { scarti.push({ slug: v.slug, termine: v.termine, motivo: m }); continue; }
    ok.push({ id: v.slug, termine: v.termine, gruppo: v.gruppo, base: v.base, testo, n: tokens(testo).filter((t) => t.k === 'e').length, ok: false, scarti: [], il: new Date().toISOString() });
  }
  if (ok.length) await main.scriviVersioniCaccia(ok);
  return { importate: ok.length, scarti };
}
async function versione(d, p, main) {
  await admin(main, p);
  const sch = (await schede(main)).find((v) => v.slug === String(p.slug || ''));
  if (!sch || !sch.ver) err('Versione non trovata.');
  const tk = tokens(sch.ver.testo);
  return { slug: sch.slug, termine: sch.termine, stato: sch.stato, ok: !!sch.ver.ok, scarti: sch.ver.scarti || [], testo: tk.map((t) => (t.k === 'e' ? { k: 'e', e: t.e, orig: t.orig, wrong: t.wrong, opts: t.opts } : t.k === 'w' || t.k === 'p' ? { k: t.k, x: t.x } : { k: t.k })) };
}
async function controlla(d, p, main) {
  await admin(main, p);
  const ver = await main.leggiVersioneCaccia(String(p.slug || ''));
  if (!ver) err('Versione non trovata.');
  const n = tokens(ver.testo).filter((t) => t.k === 'e').length;
  const sc = (Array.isArray(p.scarti) ? p.scarti : []).map(Number).filter((x) => x >= 0 && x < n);
  if (n - sc.length < 3) err('Una scheda deve avere almeno 3 errori validi.');
  const C = await cfg(main);
  if (C.stato === 'attiva' && Object.values(C.asg).some((a) => a.s.includes(ver.id) || a.x.includes(ver.id)) && JSON.stringify(sc) !== JSON.stringify(ver.scarti || [])) err('La scheda è già assegnata ad attività avviata: gli errori non si cambiano più.');
  await main.scriviVersioneCaccia(ver.id, Object.assign({}, ver, { ok: p.ok !== false, scarti: sc, controllata: new Date().toISOString() }));
  return { ok: true };
}
/* assegnazione: 5 schede della caccia + 4 aggiuntive, tutte diverse nel gruppo (terze / quarta), errori bilanciati */
async function assegna(d, p, main, dbf) {
  await admin(main, p);
  const C = await cfg(main);
  if (C.stato === 'attiva') err('Le schede non si riassegnano ad attività avviata.');
  if (!C.classi.length) err('Scegli prima le classi.');
  const stud = await studenti(dbf, main, C.classi), sch = (await schede(main)).filter((v) => v.stato === 'pronta');
  const asg = {};
  for (const g of [3, 4]) {
    const ss = mix(stud.filter((s) => s.gruppo === g)); if (!ss.length) continue;
    const pool = mix(sch.filter((v) => v.gruppo === g));
    if (pool.length < ss.length * N_TOT) err('Schede pronte insufficienti per le classi ' + (g === 4 ? 'della quarta' : 'delle terze') + ': ne servono ' + ss.length * N_TOT + ', pronte ' + pool.length + '.');
    const caccia = pool.slice(0, ss.length * N_CACCIA).sort((a, b) => b.errori - a.errori), extra = pool.slice(ss.length * N_CACCIA, ss.length * N_TOT);
    ss.forEach((s) => { asg[s.key] = { s: [], x: [] }; });
    // a serpentina: ognuno riceve schede con un numero di errori simile
    caccia.forEach((v, k) => { const giro = Math.floor(k / ss.length), pos = k % ss.length, s = ss[giro % 2 ? ss.length - 1 - pos : pos]; asg[s.key].s.push(v.slug); });
    extra.forEach((v, k) => { asg[ss[k % ss.length].key].x.push(v.slug); });
    ss.forEach((s) => { asg[s.key].s = mix(asg[s.key].s); });
  }
  C.asg = asg; await main.scriviCaccia(C);
  return quadro(d, p, main, dbf);
}
async function scambia(d, p, main, dbf) {
  await admin(main, p);
  const C = await cfg(main);
  if (C.stato === 'attiva') err('Le schede non si cambiano ad attività avviata.');
  const a = C.asg[String(p.key || '')]; if (!a) err('Studente senza schede.');
  const tutte = a.s.concat(a.x), vecchia = tutte[Number(p.k)], nuova = String(p.slug || '');
  if (!vecchia) err('Scheda non valida.');
  const usate = new Set(Object.values(C.asg).flatMap((x) => x.s.concat(x.x)));
  if (usate.has(nuova)) err('Questa scheda è già assegnata.');
  const v = (await schede(main)).find((x) => x.slug === nuova && x.stato === 'pronta');
  if (!v) err('Scheda non pronta.');
  const k = Number(p.k); if (k < N_CACCIA) a.s[k] = nuova; else a.x[k - N_CACCIA] = nuova;
  await main.scriviCaccia(C);
  return quadro(d, p, main, dbf);
}
// avvio: solo con wiki approvate, versioni pronte e controllate, schede assegnate a tutti, scadenze future e in ordine
async function avvia(d, p, main, dbf) {
  await admin(main, p);
  const C = await cfg(main), now = Date.now();
  if (p.stato === 'sospesa' || p.stato === 'bozza') { C.stato = p.stato; await main.scriviCaccia(C); return quadro(d, p, main, dbf); }
  if (!C.classi.length) err('Scegli le classi.');
  ['f1', 'f2', 'f3', 'f4'].forEach((k) => { if (!C.scad[k]) err('Mancano le scadenze di tutte e 4 le fasi.'); });
  if (C.stato !== 'sospesa' && ms(C.scad.f1) <= now) err('La scadenza della fase 1 deve essere nel futuro.');
  const stud = await studenti(dbf, main, C.classi), sch = {}; (await schede(main)).forEach((v) => { sch[v.slug] = v; });
  const senza = stud.filter((s) => !C.asg[s.key] || C.asg[s.key].s.length !== N_CACCIA || C.asg[s.key].x.length !== N_EXTRA);
  if (senza.length) err('Schede non assegnate a ' + senza.length + (senza.length === 1 ? ' studente' : ' studenti') + ': usa «Assegna le schede».');
  const nonPronte = new Set();
  stud.forEach((s) => C.asg[s.key].s.concat(C.asg[s.key].x).forEach((slug) => { if (!sch[slug] || sch[slug].stato !== 'pronta') nonPronte.add(slug); }));
  if (nonPronte.size) err(nonPronte.size + ' schede assegnate non sono più pronte (voce non approvata, modificata o non controllata). Controllale o riassegna.');
  C.stato = 'attiva'; if (!C.inizio) C.inizio = new Date(now).toISOString();
  await main.scriviCaccia(C);
  return quadro(d, p, main, dbf);
}
// dettaglio di uno studente: schede, ripassi, capitoli con coerenza, registro e replay
async function dettaglio(d, p, main) {
  await admin(main, p);
  const C = await cfg(main), key = String(p.key || ''), now = Date.now();
  const st = Object.assign(S0(), (await main.leggiStatoCaccia(key)) || {}); st.f1 = Object.assign({ sk: [] }, st.f1); st.f2 = Object.assign(S0().f2, st.f2); st.f3 = Object.assign({ cap: [] }, st.f3);
  aggiornaEsiti(C, st, now);
  const asg = C.asg[key] || { s: [], x: [] }, tutte = asg.s.concat(asg.x), V = {};
  for (const slug of tutte) V[slug] = await main.leggiVersioneCaccia(slug);
  const f1 = asg.s.map((slug, i) => { const x = st.f1.sk[i] || { st: 'chiusa', trov: {}, falsi: {} }; return { termine: V[slug] ? V[slug].termine : slug, st: x.st, trov: Object.keys(x.trov || {}).length, n: x.n || (V[slug] ? errAttivi(V[slug]).length : 0), falsi: Object.keys(x.falsi || {}).length, tent: x.tent || 0, min: x.t0 ? Math.round((Math.min(x.fineIl || now, x.t0 + x.dur * 1000) - x.t0) / 60000) : 0, punti: puntiScheda(x) }; });
  const its = st.esito1 && st.esito1.passa ? await items9(main, asg) : [];
  const perScheda = tutte.map((slug) => { const x = its.filter((y) => y.slug === slug); return { termine: V[slug] ? V[slug].termine : slug, tot: x.length, sap: x.filter((y) => st.f2.sap[y.key]).length }; });
  const caps = tutte.map((slug, k) => { const c = st.f3.cap[k]; if (!c) return { k, termine: V[slug] ? V[slug].termine : slug, st: 'chiuso' }; return { k, termine: c.termine, st: c.st, testo: c.testo, parole: parole(c.testo), reg: c.reg, min: c.il ? Math.round((c.il - c.t0) / 60000) : null, coerenza: V[slug] ? coerenza(V[slug], c.testo) : null, sospetti: sospetti(c) }; });
  const punti = tutte.map((slug) => { const v = V[slug]; if (!v) return { termine: slug, punti: [] }; const tk = tokens(v.testo); return { termine: v.termine, punti: tk.filter((t) => t.k === 'e' && !(v.scarti || []).includes(t.e)).map((t) => ({ f: frase(tk, t).replace('___', '«' + t.orig + '»'), w: t.orig })) }; });
  return { key, extra: extraMin(C, key), fase: fase(C, st, now), f1, esito1: st.esito1 || null, prep: st.esito2 ? st.esito2.p : st.f2.prepUltima || prepDi(st, its), giorni: Object.keys(st.f2.giorni || {}).sort(), ripassi: st.f2.ripassi || 0, storia: st.f2.storia || [], perScheda, esito2: st.esito2 || null, caps, esito3: st.esito3 || null, riass: st.riass || null, orale: st.orale || null, finale: votoFinale(st), punti };
}
async function replay(d, p, main) {
  await admin(main, p);
  const doc = await main.leggiTestoCaccia(String(p.key || '') + '__' + Number(p.k));
  return { snap: (doc && doc.snap) || [] };
}
async function valutaRiassunto(d, p, main) {
  await admin(main, p);
  const C = await cfg(main), key = String(p.key || ''), st = Object.assign(S0(), (await main.leggiStatoCaccia(key)) || {});
  st.f3 = Object.assign({ cap: [] }, st.f3); st.f2 = Object.assign(S0().f2, st.f2); st.f1 = Object.assign({ sk: [] }, st.f1);
  aggiornaEsiti(C, st, Date.now());
  const g = p.griglia || {}, lim = { c: 3, t: 3, l: 2, h: 2 }, out = {};
  Object.keys(lim).forEach((k) => { const v = Math.round((Number(g[k]) || 0) * 2) / 2; if (v < 0 || v > lim[k]) err('Punteggio non valido.'); out[k] = v; });
  if (!(st.esito3 && st.esito3.passa)) err('Il riassunto si valuta dopo la chiusura della fase 3, se lo studente ha consegnato tutti i capitoli.');
  st.riass = { g: out, voto: out.c + out.t + out.l + out.h, nota: String(p.nota || '').slice(0, 600), il: Date.now() };
  await main.scriviStatoCaccia(key, st);
  return { riass: st.riass, finale: votoFinale(st) };
}
async function interroga(d, p, main) {
  await admin(main, p);
  const C = await cfg(main), key = String(p.key || ''), st = Object.assign(S0(), (await main.leggiStatoCaccia(key)) || {});
  st.f3 = Object.assign({ cap: [] }, st.f3); st.f2 = Object.assign(S0().f2, st.f2); st.f1 = Object.assign({ sk: [] }, st.f1);
  aggiornaEsiti(C, st, Date.now());
  if (!(st.esito3 && st.esito3.passa)) err('L\'interrogazione si fa solo dopo aver superato le prime tre fasi.');
  const r = (Array.isArray(p.risposte) ? p.risposte : []).slice(0, N_TOT).map((x) => (x === 1 || x === 0.5 || x === 0 ? x : null));
  if (r.length !== N_TOT || r.some((x) => x === null)) err('Segna tutte e ' + N_TOT + ' le risposte.');
  const v = votoOrale(r);
  st.orale = { r, corrette: v.c, voto: v.voto, nota: String(p.nota || '').slice(0, 600), il: Date.now() };
  await main.scriviStatoCaccia(key, st);
  return { orale: st.orale, finale: votoFinale(st) };
}
// fogli di accesso: nome, classe e codice degli studenti con le schede assegnate (solo prof. Cerrato)
async function accessi(d, p, main, dbf) {
  await admin(main, p);
  const C = await cfg(main);
  const stud = await studenti(dbf, main, C.classi);
  return { scad: C.scad, extra: C.extra, studenti: stud.filter((s) => !p.classe || p.classe === 'tutte' || s.classe === p.classe).map((s) => ({ key: s.key, nome: s.nome, classe: s.classe, codice: s.codice, schede: !!C.asg[s.key] })) };
}
async function azzera(d, p, main) {
  await admin(main, p);
  if (p.conferma !== 'AZZERA') err('Conferma mancante.');
  await main.azzeraCaccia();
  return { ok: true };
}

// per l'app dello studente: la scheda «Caccia all'errore» compare solo se l'attività è attiva per lui
async function perLogin(main, d, codice) {
  const C = await cfg(main);
  if (C.stato !== 'attiva') return null;
  const a = await d.alunnoDaCodice(String(codice || '').trim().toUpperCase()); if (!a) return null;
  const key = (d.spazio || 'main') + '__' + a.id;
  return C.classi.includes(L.classeDi(a)) && C.asg[key] ? { attiva: 1, scad: C.scad } : null;
}

module.exports = { accessi, perLogin, entra, apri, opzioni, scegli, leggiScheda, ripasso, risposta, capApri, capSalva, quadro, imposta, esporta, importa, versione, controlla, assegna, scambia, avvia, dettaglio, replay, valutaRiassunto, interroga, azzera,
  _t: { tokens, verificaVersione, testoVoce, impronta, coerenza, votoOrale, votoFinale, arrot, aggiornaEsiti, puntiScheda, parole } };
