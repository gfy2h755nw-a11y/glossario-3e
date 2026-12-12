/** Adattatore Firestore (firebase-admin) per la logica del glossario. */
const admin = require('firebase-admin');
const CAT = require('./catalogo');

let fs = null;
function firestore() {
  if (fs) return fs;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('Variabile FIREBASE_SERVICE_ACCOUNT non impostata su Netlify.');
  let cred;
  try { cred = JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')); }
  catch (e) { throw new Error('FIREBASE_SERVICE_ACCOUNT non è un JSON valido: incolla l\'intero file della chiave.'); }
  if (cred.private_key) cred.private_key = cred.private_key.replace(/\\n/g, '\n');
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(cred) });
  fs = admin.firestore();
  // un campo «undefined» (es. un dato facoltativo non impostato) non deve far fallire il salvataggio: si tralascia
  try { fs.settings({ ignoreUndefinedProperties: true }); } catch (e) { /* impostazioni già applicate */ }
  return fs;
}

const COL0 = { config: 'config', alunni: 'alunni', termini: 'termini', attivita: 'attivita', segreti: 'segreti', archivio: 'archivio', parti: 'archivio_parti', consensi: 'consensi' };
const PARTE = 300000; // caratteri per documento: anche con caratteri a 3 byte resta sotto il limite Firestore di 1 MiB
const docs = (snap) => snap.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => a.id.localeCompare(b.id));

/* docenti: sono sempre quelli dell'attività principale (un solo elenco di codici e facoltà per tutte le attività) */
function conDocenti(config, mainSnap) {
  if (config && mainSnap && mainSnap.exists) config.docenti = (mainSnap.data() || {}).docenti || [];
  return config;
}
/* attività da cui viene la configurazione (non si salva): serve a fermare i codici dei colleghi legati a un'altra attività */
function segna(config, ns) { if (config) Object.defineProperty(config, '_spazio', { value: ns, enumerable: false, configurable: true }); return config; }
function compone(cfgSnap, aluSnap, terSnap, mainSnap, ns) {
  if (!cfgSnap.exists) throw Object.assign(new Error('Glossario non ancora configurato: apri la pagina /setup.html.'), { utente: true });
  const alunni = aluSnap.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => a.id.localeCompare(b.id));
  const termini = terSnap.docs.map((d) => Object.assign({ id: d.id }, d.data())).sort((a, b) => a.id.localeCompare(b.id));
  const config = segna(conDocenti(cfgSnap.data(), mainSnap), ns || 'main');
  CAT.imposta(config); // catalogo dei termini dell'edizione in corso
  return { config, alunni, termini };
}

/* Attività parallele: «main» è l'attività di sempre (3E e 3F, collezioni con i nomi originali);
   ogni altra attività ha la sua configurazione (config/<id>) e le sue collezioni (alunni__<id>, termini__<id>, attivita__<id>).
   Segreti (Dropbox) e archivio sono comuni. L'elenco delle attività è in config/_attivita. */
const REGISTRO = '_attivita';
const ID_SPAZIO = /^[a-z0-9-]{1,40}$/;
function db(spazio) {
  const ns = spazio && spazio !== 'main' ? String(spazio) : 'main';
  if (ns !== 'main' && (!ID_SPAZIO.test(ns) || ns === REGISTRO)) throw Object.assign(new Error('Attività non valida.'), { utente: true });
  const f = firestore();
  const COL = ns === 'main' ? COL0 : Object.assign({}, COL0, { alunni: COL0.alunni + '__' + ns, termini: COL0.termini + '__' + ns, attivita: COL0.attivita + '__' + ns, consensi: COL0.consensi + '__' + ns });
  const cfgRef = f.collection(COL.config).doc(ns), mainRef = f.collection(COL.config).doc('main');
  const principale = ns === 'main';
  const leggiMain = () => (principale ? Promise.resolve(null) : mainRef.get());
  return {
    spazio: ns,
    async leggiTutto() {
      const [c, a, t, m] = await Promise.all([cfgRef.get(), f.collection(COL.alunni).get(), f.collection(COL.termini).get(), leggiMain()]);
      return compone(c, a, t, m, ns);
    },
    async leggiConfig() {
      const [c, m] = await Promise.all([cfgRef.get(), leggiMain()]);
      if (!c.exists) return null;
      const cfg = segna(conDocenti(c.data(), m), ns); CAT.imposta(cfg); return cfg;
    },
    async scriviConfig(mod) {
      if (!principale && mod && mod.docenti) { const { docenti, ...resto } = mod; await mainRef.set({ docenti }, { merge: true }); if (Object.keys(resto).length) await cfgRef.set(resto, { merge: true }); return; }
      await cfgRef.set(mod, { merge: true });
    },
    /* pagina per i colleghi: codice del link e visite */
    // pagina promo tolta (12/12/2026): il documento con le visite dei colleghi si cancella
    async cancellaPromo() { const r = f.collection(COL.config).doc('_promo'); const s = await r.get(); if (s.exists) { await r.delete(); return true; } return false; },
    async leggiRiservata() { const s = await f.collection(COL.config).doc('_riservata').get(); return s.exists ? s.data() : null; },
    async scriviRiservata(dati) { await f.collection(COL.config).doc('_riservata').set(dati); },
    /* versione pubblicata sulla pagina pubblica (termini, definizioni, autori): una per attività */
    async leggiPubblicazione() { const s = await f.collection('pubblicazioni').doc(ns).get(); return s.exists ? s.data() : null; },
    async scriviPubblicazione(dati) { await f.collection('pubblicazioni').doc(ns).set(dati); },
    /* salute dell'app: errori registrati per giorno e tipo, e quando il prof. Cerrato li ha visti */
    async aggiornaErrore(id, aggiorna) {
      const ref = f.collection('errori').doc(String(id));
      await f.runTransaction(async (tx) => { const s = await tx.get(ref); tx.set(ref, aggiorna(s.exists ? s.data() : null)); });
    },
    async leggiErrori(da) { return docs(await f.collection('errori').where('giorno', '>=', String(da)).get()); },
    async leggiSalute() { const s = await f.collection(COL.config).doc('_salute').get(); return s.exists ? s.data() : null; },
    async scriviSalute(dati) { await f.collection(COL.config).doc('_salute').set(dati, { merge: true }); },
    /* caccia all'errore: impostazioni (config/_caccia), versioni con errori, percorso degli studenti, istantanee della scrittura */
    async leggiCaccia() { const s = await f.collection(COL.config).doc('_caccia').get(); return s.exists ? s.data() : null; },
    async scriviCaccia(dati) { await f.collection(COL.config).doc('_caccia').set(dati); },
    async leggiVersioniCaccia() { return docs(await f.collection('caccia_ver').get()); },
    async leggiVersioneCaccia(id) { const s = await f.collection('caccia_ver').doc(String(id)).get(); return s.exists ? Object.assign({ id: s.id }, s.data()) : null; },
    async scriviVersioneCaccia(id, dati) { const { id: _x, ...r } = dati; await f.collection('caccia_ver').doc(String(id)).set(r); },
    async scriviVersioniCaccia(elenco) { for (let i = 0; i < elenco.length; i += 400) { const b = f.batch(); elenco.slice(i, i + 400).forEach((v) => { const { id, ...r } = v; b.set(f.collection('caccia_ver').doc(String(id)), r); }); await b.commit(); } },
    async leggiStatoCaccia(id) { const s = await f.collection('caccia_st').doc(String(id)).get(); return s.exists ? s.data() : null; },
    async scriviStatoCaccia(id, dati) { await f.collection('caccia_st').doc(String(id)).set(dati); },
    async leggiStatiCaccia() { return docs(await f.collection('caccia_st').get()); },
    async leggiTestoCaccia(id) { const s = await f.collection('caccia_txt').doc(String(id)).get(); return s.exists ? s.data() : null; },
    async scriviTestoCaccia(id, dati) { await f.collection('caccia_txt').doc(String(id)).set(dati); },
    async azzeraCaccia() { for (const c of ['caccia_st', 'caccia_txt']) { const q = await f.collection(c).get(); for (let i = 0; i < q.docs.length; i += 400) { const b = f.batch(); q.docs.slice(i, i + 400).forEach((x) => b.delete(x.ref)); await b.commit(); } } const r = f.collection(COL.config).doc('_caccia'); await r.delete(); },
    /* password della pagina pubblica: solo impronta, sale e segreto di firma */
    async leggiAccessoPub() { const s = await f.collection(COL.config).doc('_accessopub').get(); return s.exists ? s.data() : null; },
    async scriviAccessoPub(dati) { await f.collection(COL.config).doc('_accessopub').set(dati); },
    /* statistiche della pagina pubblica: un documento per giorno (raccolta comune a tutte le attività) */
    async aggiornaStatistica(giorno, aggiorna) {
      const ref = f.collection('statistiche').doc(String(giorno));
      await f.runTransaction(async (tx) => { const s = await tx.get(ref); tx.set(ref, aggiorna(s.exists ? s.data() : null)); });
    },
    async leggiStatistiche(da) { return docs(await f.collection('statistiche').where('giorno', '>=', String(da)).get()); },
    /* bozza della procedura «Nuova attività» (una sola, del prof. Cerrato) */
    async leggiBozzaWz() { const s = await f.collection(COL.config).doc('_bozzawz').get(); return s.exists ? s.data() : null; },
    async scriviBozzaWz(dati) { const r = f.collection(COL.config).doc('_bozzawz'); if (dati) await r.set(dati); else await r.delete(); },
    /* modifiche alla banca termini (un documento per tutte le attività) */
    /* novità per il prof. Cerrato (config/_novita): eventi recenti e quanti non ha ancora visto; in transazione, così due invii insieme non si perdono */
    async leggiNovita() { const s = await f.collection(COL.config).doc('_novita').get(); return s.exists ? s.data() : null; },
    async aggiornaNovita(aggiorna) {
      const ref = f.collection(COL.config).doc('_novita');
      return f.runTransaction(async (tx) => { const s = await tx.get(ref); const n = aggiorna(s.exists ? s.data() : null); tx.set(ref, n); return n; });
    },
    /* ---- wiki del glossario (comune a tutte le attività): una voce per documento in «wiki», indice delle voci online in config/_wikiindice ---- */
    // studenti collegati in tempo reale (11/12/2026): un documento per studente in «online», nell'attività principale
    async aggiornaOnline(chiave, aggiorna) {
      const ref = f.collection('online').doc(String(chiave));
      return f.runTransaction(async (tx) => { const s = await tx.get(ref); const prima = s.exists ? s.data() : null; const dopo = aggiorna(prima); tx.set(ref, dopo); return { prima, dopo }; });
    },
    async leggiOnline(daMs) { return docs(await f.collection('online').where('t', '>=', Number(daMs)).get()); },
    async leggiWiki() { return docs(await f.collection('wiki').get()); },
    async leggiVoceWiki(id) { const s = await f.collection('wiki').doc(String(id)).get(); return s.exists ? Object.assign({ id: s.id }, s.data()) : null; },
    async scriviVoceWiki(id, dati) { await f.collection('wiki').doc(String(id)).set(dati); },
    async scriviVociWiki(elenco) { for (let i = 0; i < elenco.length; i += 400) { const b = f.batch(); elenco.slice(i, i + 400).forEach((v) => { const { id, ...r } = v; b.set(f.collection('wiki').doc(String(id)), r); }); await b.commit(); } },
    async leggiImmagineWiki(id) { const s = await f.collection('wikiimg').doc(String(id)).get(); return s.exists ? s.data() : null; },
    async scriviImmagineWiki(id, dati) { await f.collection('wikiimg').doc(String(id)).set(dati); },
    async leggiIndiceWiki() { const s = await f.collection(COL.config).doc('_wikiindice').get(); return s.exists ? s.data() : null; },
    async scriviIndiceWiki(dati) { await f.collection(COL.config).doc('_wikiindice').set(dati); },
    async leggiLottiWiki() { const s = await f.collection(COL.config).doc('_wikilotti').get(); return s.exists ? (s.data().lotti || {}) : {}; },
    async segnaLottoWiki(k, v) { const s = await f.collection(COL.config).doc('_wikilotti').get(); const lotti = s.exists ? (s.data().lotti || {}) : {}; lotti[k] = v; await f.collection(COL.config).doc('_wikilotti').set({ lotti }); },
    async leggiBanca() { const s = await f.collection(COL.config).doc('_banca').get(); return s.exists ? s.data() : null; },
    async scriviBanca(dati) { await f.collection(COL.config).doc('_banca').set(dati); },
    /* elenco delle attività parallele (senza la principale) */
    async cancellaConfig() { await cfgRef.delete(); },
    async leggiRegistro() { const s = await f.collection(COL.config).doc(REGISTRO).get(); return s.exists ? ((s.data() || {}).elenco || []) : []; },
    async scriviRegistro(elenco) { await f.collection(COL.config).doc(REGISTRO).set({ elenco }); },
    /* codici di tutti gli alunni di uno spazio (per tenerli unici tra le attività) */
    async codiciAlunni() { return (await f.collection(COL.alunni).get()).docs.map((d) => (d.data() || {}).codice).filter(Boolean); },
    /* codici degli alunni di tutte le altre attività */
    async codiciAltriSpazi() {
      const reg = await this.leggiRegistro(), out = [];
      for (const x of ['main'].concat(reg.map((y) => y.id)).filter((y) => y !== ns)) out.push(...await db(x).codiciAlunni());
      return out;
    },
    /* configurazione dell'attività principale così com'è (senza toccare il catalogo attivo) */
    async configPrincipale() { const c = await mainRef.get(); return c.exists ? c.data() : null; },
    /* consensi privacy: un documento per modulo firmato, con l'immagine A4 */
    async scriviConsenso(id, dati) { await f.collection(COL.consensi).doc(String(id)).set(dati); },
    async leggiConsenso(id) { const s = await f.collection(COL.consensi).doc(String(id)).get(); return s.exists ? s.data() : null; },
    async scriviAlunno(id, mod) { await f.collection(COL.alunni).doc(String(id)).set(mod, { merge: true }); },
    /* allenamento: si legge e si riscrive per intero in una transazione (due invii insieme non si cancellano a vicenda) */
    async aggiornaAllena(id, fn) {
      const ref = f.collection(COL.alunni).doc(String(id)); let out = null;
      await f.runTransaction(async (tx) => { const s = await tx.get(ref); const r = fn(s.exists ? (s.data().allena || {}) : {}); out = r.ris; if (r.al) tx.update(ref, { allena: r.al }); });
      return out;
    },
    /* il quiz si sostituisce per intero: con la fusione i termini «persi» resterebbero nella mappa */
    async sostituisciQuiz(id, quiz) { await f.collection(COL.alunni).doc(String(id)).update({ quiz }); },
    /* lettura leggera per il quiz: un solo alunno, cercato per codice (2 letture invece di tutto il glossario) */
    async leggiAlunnoCodice(codice) {
      const s = await f.collection(COL.alunni).where('codice', '==', String(codice)).limit(1).get();
      return s.docs.length ? Object.assign({ id: s.docs[0].id }, s.docs[0].data()) : null;
    },
    async aggiungiAlunni(alunni) {
      const batch = f.batch();
      alunni.forEach((a) => { const { id, ...r } = a; batch.set(f.collection(COL.alunni).doc(id), r, { merge: true }); });
      await batch.commit();
    },
    async aggiungiTermini(termini) {
      for (let i = 0; i < termini.length; i += 400) {
        const batch = f.batch();
        termini.slice(i, i + 400).forEach((t) => { const { id, ...r } = t; batch.set(f.collection(COL.termini).doc(id), r); });
        await batch.commit();
      }
    },
    async esisteGlossario() { return (await cfgRef.get()).exists; },
    async creaGlossario(config, alunni, termini) {
      const batch = f.batch();
      batch.set(cfgRef, config);
      alunni.forEach((a) => { const { id, ...r } = a; batch.set(f.collection(COL.alunni).doc(id), r); });
      termini.forEach((t) => { const { id, ...r } = t; batch.set(f.collection(COL.termini).doc(id), r); });
      await batch.commit();
    },
    /* ---- registro attività ---- */
    /* termini di un alunno (per l'allenamento: quelli del suo scritto non escono all'orale) */
    async terminiAlunno(id) { return docs(await f.collection(COL.termini).where('alunno_id', '==', String(id)).get()); },
    async alunnoDaCodice(codice) {
      const q = await f.collection(COL.alunni).where('codice', '==', String(codice || '').trim().toUpperCase()).limit(1).get();
      return q.docs.length ? Object.assign({ id: q.docs[0].id }, q.docs[0].data()) : null;
    },
    async registraAttivita(id, aggiorna) {
      const ref = f.collection(COL.attivita).doc(String(id));
      await f.runTransaction(async (tx) => { const s = await tx.get(ref); tx.set(ref, aggiorna(s.exists ? s.data() : null)); });
    },
    async attivitaAlunno(id) { const d = await f.collection(COL.attivita).doc(String(id)).get(); return d.exists ? d.data() : null; },
    async leggiAttivita() {
      const out = {}; docs(await f.collection(COL.attivita).get()).forEach((d) => { const { id, ...r } = d; out[id] = r; }); return out;
    },
    /* ---- segreti (token Dropbox): mai inviati al browser ---- */
    async leggiSegreto(nome) { const s = await f.collection(COL.segreti).doc(nome).get(); return s.exists ? s.data() : null; },
    async scriviSegreto(nome, mod) { await f.collection(COL.segreti).doc(nome).set(mod, { merge: true }); },
    async cancellaSegreto(nome) { await f.collection(COL.segreti).doc(nome).delete(); },
    /* ---- backup completo e ripristino ---- */
    async backupGrezzo(conArchivio) {
      const [c, a, t, at, m] = await Promise.all([cfgRef.get(), f.collection(COL.alunni).get(), f.collection(COL.termini).get(), f.collection(COL.attivita).get(), leggiMain()]);
      const cfg = c.exists ? conDocenti(c.data(), m) : null;
      if (cfg) CAT.imposta(cfg);
      const out = { config: cfg, alunni: docs(a), termini: docs(t), attivita: docs(at) };
      if (conArchivio) {
        const [m, p] = await Promise.all([f.collection(COL.archivio).get(), f.collection(COL.parti).get()]);
        out.archivio = docs(m); out.archivio_parti = docs(p);
      }
      return out;
    },
    /* sostituisce config, alunni, termini e attività (e, se presenti nel backup, l'archivio): i documenti che non ci sono più vengono cancellati.
       Scritture a gruppi di 400 (limite Firestore: 500 per gruppo). I segreti (Dropbox) non si toccano. */
    async sostituisciTutto(b) {
      const ops = [];
      const insiemi = [[COL.alunni, b.alunni], [COL.termini, b.termini], [COL.attivita, b.attivita || []]];
      if (Array.isArray(b.archivio)) insiemi.push([COL.archivio, b.archivio], [COL.parti, b.archivio_parti || []]);
      for (const [col, elenco] of insiemi) {
        // l'archivio non si cancella mai: un backup vecchio non deve far sparire edizioni archiviate dopo
        if (col !== COL.archivio && col !== COL.parti) {
          const esistenti = (await f.collection(col).get()).docs.map((d) => d.id), nuovi = new Set(elenco.map((x) => String(x.id)));
          esistenti.filter((id) => !nuovi.has(id)).forEach((id) => ops.push(['del', f.collection(col).doc(id)]));
        }
        elenco.forEach((x) => { const { id, ...r } = x; ops.push(['set', f.collection(col).doc(String(id)), r]); });
      }
      ops.push(['set', cfgRef, b.config]);
      for (let i = 0; i < ops.length; i += 400) {
        const batch = f.batch();
        ops.slice(i, i + 400).forEach(([tipo, ref, d]) => (tipo === 'del' ? batch.delete(ref) : batch.set(ref, d)));
        await batch.commit();
      }
      CAT.imposta(b.config);
    },
    async ripristina(b) { return this.sostituisciTutto(b); },
    /* ---- archivio delle edizioni concluse ---- */
    async leggiArchivi() { return docs(await f.collection(COL.archivio).get()); },
    async leggiArchivioMeta(id) { const d = await f.collection(COL.archivio).doc(String(id)).get(); return d.exists ? Object.assign({ id: d.id }, d.data()) : null; },
    async scriviArchivio(meta, testo) {
      const n = Math.max(1, Math.ceil(testo.length / PARTE)), { id, ...m } = meta;
      const vecchie = (await f.collection(COL.parti).where('ed', '==', String(id)).get()).docs.map((d) => d.id);
      const batch = f.batch();
      vecchie.forEach((pid) => batch.delete(f.collection(COL.parti).doc(pid)));
      for (let k = 0; k < n; k++) batch.set(f.collection(COL.parti).doc(id + '_' + k), { ed: String(id), k, dati: testo.slice(k * PARTE, (k + 1) * PARTE) });
      batch.set(f.collection(COL.archivio).doc(String(id)), Object.assign(m, { parti: n, dimensione: testo.length }));
      await batch.commit();
    },
    async leggiArchivioDati(id) {
      const q = await f.collection(COL.parti).where('ed', '==', String(id)).get();
      if (!q.docs.length) return null;
      return JSON.parse(q.docs.map((d) => d.data()).sort((x, y) => x.k - y.k).map((x) => x.dati).join(''));
    },
    async transazione(fn) {
      return f.runTransaction(async (tx) => {
        const scritture = [];
        const ctx = {
          async leggiTutto() {
            const [c, a, t, m] = await Promise.all([tx.get(cfgRef), tx.get(f.collection(COL.alunni)), tx.get(f.collection(COL.termini)), principale ? null : tx.get(mainRef)]);
            return compone(c, a, t, m, ns);
          },
          // lettura leggera: config + alunni + un solo termine (≈18 letture invece di ≈97)
          async leggiTermine(id) {
            const [c, a, t, m] = await Promise.all([tx.get(cfgRef), tx.get(f.collection(COL.alunni)), tx.get(f.collection(COL.termini).doc(String(id))), principale ? null : tx.get(mainRef)]);
            const st = compone(c, a, { docs: [] }, m, ns);
            if (t.exists) st.termini = [Object.assign({ id: t.id }, t.data())];
            return st;
          },
          scriviTermine(id, mod) { scritture.push([f.collection(COL.termini).doc(id), mod]); },
          scriviAlunno(id, mod) { scritture.push([f.collection(COL.alunni).doc(String(id)), mod, true]); }
        };
        const r = await fn(ctx);
        scritture.forEach(([ref, mod, unisci]) => (unisci ? tx.set(ref, mod, { merge: true }) : tx.update(ref, mod)));
        return r;
      });
    }
  };
}

module.exports = { db, REGISTRO };
