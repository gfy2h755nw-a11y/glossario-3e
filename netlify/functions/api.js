/**
 * Glossario odontotecnico bilingue – Classe 3E – a.s. 2026/27
 * Funzione Netlify: unico punto di accesso ai dati (Firestore).
 * POST /api  { azione, ...parametri }
 */
const NOT = require('./lib/notifiche');
const logica = require('./lib/logica');
const { db } = require('./lib/firestore');
const SP = require('./lib/spazi');
const ATT = require('./lib/attivita');
const auto = require('./lib/automatico');
const DBX = require('./lib/dropbox');
const ED = require('./lib/edizioni');
const OR = require('./lib/orale');
const STAT = require('./lib/statistiche');
const PUBB = require('./lib/pubblicazione');
const ONL = require('./lib/online');
const SALUTE = require('./lib/salute');
const CONS = require('./lib/consensi');
const WIKI = require('./lib/wiki');
const ACC = require('./lib/accesso');
const CAC = require('./lib/caccia');
const TEM = require('./lib/tempo');

const AZIONI = {
  login: (d, p) => logica.login(d, p),
  scegli: (d, p) => logica.scegli(d, p),
  novita: (d, p) => NOT.stato(d, p),
  // studenti collegati in tempo reale, di tutte le attività del prof. Cerrato
  online: (d, p) => ONL.elenco(d, p),
  onlineimposta: (d, p) => ONL.imposta(d, p),
  novitalette: (d, p) => NOT.lette(d, p),
  pushiscrivi: (d, p) => NOT.iscrivi(d, p),
  pushtogli: (d, p) => NOT.togli(d, p),
  pushprova: (d, p) => NOT.prova(d, p),
  revisiona: (d, p) => logica.revisiona(d, p),
  approvacorrette: (d, p) => logica.approvaCorrette(d, p),
  chiusura: (d, p) => logica.impostaChiusura(d, p),
  impostazioni: (d, p) => logica.impostazioniAdmin(d, p),
  voto: (d, p) => logica.votoManuale(d, p),
  riammetti: (d, p) => logica.riammetti(d, p),
  anteprimariammissione: (d, p) => logica.anteprimaRiammissione(d, p),
  // proroga individuale, blocco della riassegnazione automatica, passaggio dei termini deciso dal docente
  proroga: (d, p) => logica.prorogaAlunno(d, p),
  bloccoriassegnazione: (d, p) => logica.bloccoRiassegnazione(d, p),
  trasferisci: (d, p) => logica.trasferisciTermini(d, p),
  // edizioni: archivio, nuova edizione, classe aggiunta, generatore di termini
  archivia: (d, p) => ED.archivia(d, p),
  chiudiedizione: (d, p) => ED.chiudiEdizione(d, p),
  // inglese per i cartelloni bilingui e colleghi docenti con le loro facoltà
  traduzioni: (d, p) => logica.traduzioni(d, p),
  salvatraduzioni: (d, p) => logica.salvaTraduzioni(d, p),
  // revisione dei cartelloni prima della stampa: termine e definizione corretti dal docente
  revisionecartelloni: (d, p) => logica.revisioneCartelloni(d, p),
  salvarevisione: (d, p) => logica.salvaRevisione(d, p),
  confermarevisione: (d, p) => logica.confermaRevisione(d, p),
  giudizio: (d, p) => logica.salvaGiudizio(d, p),
  colleghi: (d, p) => logica.colleghi(d, p),
  archivioconsulta: (d, p) => ED.consultaArchivio(d, p),
  archiviofile: (d, p) => ED.fileArchivio(d, p),
  generatermini: (d, p) => ED.generaTermini(d, p),
  verificatermini: (d, p) => ED.verificaTermini(d, p),
  nuovaedizione: (d, p) => ED.nuovaEdizione(d, p),
  aggiungiclasse: (d, p) => ED.aggiungiClasse(d, p),
  // quiz di esercitazione (pagina pubblica, con il codice personale) e interrogazione orale (docenti con la facoltà «voti»)
  quizinizio: (d, p) => OR.quizInizio(d, p),
  quizrisposta: (d, p) => OR.quizRisposta(d, p),
  quizregole: (d, p) => OR.quizRegole(d, p),
  quizproroga: (d, p) => OR.quizProroga(d, p),
  quizpersonale: (d, p) => OR.quizPersonale(d, p),
  consensocerca: (d, p) => CONS.cerca(d, p),
  consensoinvia: (d, p) => CONS.invia(d, p),
  consensoimmagine: (d, p) => CONS.immagine(d, p),
  quizdimezza: (d, p) => OR.quizDimezza(d, p),
  quizvista: (d, p) => OR.quizVista(d, p),
  quizdomanda: (d, p) => OR.quizDomanda(d, p),
  pianoorale: (d, p) => OR.pianoOrale(d, p),
  oraleprova: (d, p) => OR.oraleProva(d, p),
  oralepesca: (d, p) => OR.oralePesca(d, p),
  oralecambia: (d, p) => OR.oraleCambia(d, p),
  oralecatalogo: (d, p) => OR.oraleCatalogo(d, p),
  oraleimposta: (d, p) => OR.oraleImposta(d, p),
  oralesceglieuno: (d, p) => OR.oraleScegliUno(d, p),
  oralesalva: (d, p) => OR.oraleSalva(d, p),
  // allenamento per l'interrogazione (pagina /allena, con il codice personale) e apertura da parte del docente
  allenaentra: (d, p) => require('./lib/allenamento').allenaEntra(d, p),
  allenaesito: (d, p) => require('./lib/allenamento').allenaEsito(d, p),
  allenaping: async (d, p) => { const a = p.codice ? await d.alunnoDaCodice(p.codice) : null; if (!a) return {}; const c = await d.leggiConfig(); if (!(c && c.allenamento && c.allenamento.aperto)) logica.errore('L\'allenamento non è aperto.'); return { ok: 1 }; },
  allenamentoimposta: (d, p) => require('./lib/allenamento').allenamentoImposta(d, p),
  oraleannulla: (d, p) => OR.oraleAnnulla(d, p),
  setup: (d, p) => logica.setup(d, p, process.env.SETUP_KEY),
  // segnale di presenza (ogni minuto, app aperta in primo piano): serve solo al registro attività
  presenza: async () => ({}),
  // ripasso sulla pagina pubblica (codice dell'alunno ricordato sul dispositivo): il tempo va nel suo registro
  presenzapubblica: async (d, p) => { const a = p.codice ? await d.alunnoDaCodice(p.codice) : null; return a ? { nome: logica.nomePubblico(a.nome) } : {}; },
  // pagina pubblica /glossario: nessun codice richiesto, solo definizioni approvate
  pubblico: (d, p) => pubblicoInCache(d, p),
  // home dei glossari: i glossari pubblicati (LIVE), ognuno con docente, materia e numeri
  glossari: () => glossariInCache(),
  // il docente manda online sulla pagina pubblica termini e definizioni approvati
  pubblicaglossario: (d, p) => PUBB.pubblica(d, p),
  ritiraglossario: (d, p) => PUBB.ritira(d, p),
  // caccia all'errore: studenti (pagina /caccia, con il codice personale) e prof. Cerrato (sezione a parte)
  // Tempo in APP: tempo di utilizzo di tutte le classi (solo il prof. Cerrato)
  tempoapp: (d, p) => TEM.quadro(d, p, db('main'), db),
  cacciaentra: (d, p) => CAC.entra(d, p, db('main')),
  cacciaping: async (d, p) => { const a = p.codice ? await d.alunnoDaCodice(p.codice) : null; return a ? { ok: 1 } : {}; },
  cacciaaccessi: (d, p) => CAC.accessi(d, p, db('main'), db),
  cacciaapri: (d, p) => CAC.apri(d, p, db('main')),
  cacciaopzioni: (d, p) => CAC.opzioni(d, p, db('main')),
  cacciascegli: (d, p) => CAC.scegli(d, p, db('main')),
  cacciascheda: (d, p) => CAC.leggiScheda(d, p, db('main')),
  cacciaripasso: (d, p) => CAC.ripasso(d, p, db('main')),
  cacciarisposta: (d, p) => CAC.risposta(d, p, db('main')),
  cacciacapapri: (d, p) => CAC.capApri(d, p, db('main')),
  cacciacapsalva: (d, p) => CAC.capSalva(d, p, db('main')),
  cacciaquadro: (d, p) => CAC.quadro(d, p, db('main'), db),
  cacciaimposta: (d, p) => CAC.imposta(d, p, db('main'), db),
  cacciaesporta: (d, p) => CAC.esporta(d, p, db('main')),
  cacciaimporta: (d, p) => CAC.importa(d, p, db('main')),
  cacciaversione: (d, p) => CAC.versione(d, p, db('main')),
  cacciacontrolla: (d, p) => CAC.controlla(d, p, db('main')),
  cacciaassegna: (d, p) => CAC.assegna(d, p, db('main'), db),
  cacciascambia: (d, p) => CAC.scambia(d, p, db('main'), db),
  cacciaavvia: (d, p) => CAC.avvia(d, p, db('main'), db),
  cacciadettaglio: (d, p) => CAC.dettaglio(d, p, db('main')),
  cacciareplay: (d, p) => CAC.replay(d, p, db('main')),
  cacciariassunto: (d, p) => CAC.valutaRiassunto(d, p, db('main')),
  cacciainterroga: (d, p) => CAC.interroga(d, p, db('main')),
  cacciaazzera: (d, p) => CAC.azzera(d, p, db('main')),
  // password della pagina pubblica (glossario e wiki): la imposta, la cambia o la toglie solo il prof. Cerrato
  accessopubimposta: async (d, p) => { await logica.verificaAdmin(db('main'), p.codice); return ACC.imposta(db('main'), p.password); },
  // salute dell'app (solo il prof. Cerrato): errori degli ultimi 30 giorni e «segna come visti»
  salute: async (d, p) => { await logica.verificaAdmin(db('main'), p.codice); const m = (await db('main').leggiSalute()) || {}; return { errori: await SALUTE.elenco(db('main'), 30), letti: m.letti || '' }; },
  saluteletti: async (d, p) => { await logica.verificaAdmin(db('main'), p.codice); const letti = new Date().toISOString(); await db('main').scriviSalute({ letti }); return SALUTE.riepilogo(db('main')); },
  // statistiche della pagina pubblica, solo per il prof. Cerrato
  statistiche: async (d, p) => {
    await logica.verificaAdmin(db('main'), p.codice);
    const nomi = {}; (await glossariInCache()).forEach((g) => { nomi[g.id] = g.titolo; });
    return STAT.riepilogo(db('main'), p.periodo === 'anno' ? 'anno' : [7, 30].indexOf(Number(p.periodo)) >= 0 ? Number(p.periodo) : 30, nomi);
  },
  // attività parallele: nuova attività con classi, aree, termini e regole propri; elenco; rimozione dall'elenco (i dati restano in archivio)
  nuovaattivita: (d, p) => SP.nuovaAttivita(d, p),
  attivitaelenco: (d, p) => SP.elenco(d, p),
  rimuoviattivita: (d, p) => SP.rimuovi(d, p),
  salvaaree: (d, p) => SP.salvaAree(d, p),
  mandalive: (d, p) => SP.mandaLive(d, p),
  numericartelloni: (d, p) => SP.numeriCartelloni(d, p),
  concessione: (d, p) => SP.salvaConcessione(d, p),
  codicetitolare: (d, p) => SP.codiceTitolare(d, p),
  // glossario riservato per i docenti di sostegno (pagina /r/CODICE)
  riservataentra: (d, p) => require('./lib/riservata').entra(d, p),
  riservatatempo: (d, p) => require('./lib/riservata').tempo(d, p),
  riservatastato: (d, p) => require('./lib/riservata').stato(d, p),
  riservataimposta: (d, p) => require('./lib/riservata').imposta(d, p),
  riservatacodice: (d, p) => require('./lib/riservata').cambiaCodice(d, p),
  riservatatogli: (d, p) => require('./lib/riservata').togli(d, p),
  // wiki del glossario (solo prof. Cerrato): bozze, approvazione, voci online su /wiki
  wiki: (d, p) => WIKI.elenco(d, p, db('main')),
  wikisalva: (d, p) => WIKI.salva(d, p, db('main')),
  wikiapprova: (d, p) => WIKI.approva(d, p, db('main')),
  wikirimanda: (d, p) => WIKI.rimanda(d, p, db('main')),
  wikiritira: (d, p) => WIKI.ritira(d, p, db('main')),
  wikiimporta: (d, p) => WIKI.importa(d, p, db('main')),
  wikianteprima: (d, p) => WIKI.anteprima(d, p, db('main')),
  wikiimmagine: (d, p) => WIKI.immagine(d, p, db('main')),
  banca: (d, p) => require('./lib/banca').banca(d, p),
  bancasalva: (d, p) => require('./lib/banca').salva(d, p),
  bozzawz: (d, p) => require('./lib/bozza').leggi(d, p),
  salvabozzawz: (d, p) => require('./lib/bozza').salva(d, p),
  // solo prof. Cerrato: backup, ripristino, Dropbox
  backup: async (d, p) => { await logica.verificaAdmin(d, p.codice); return auto.backupDa(await d.backupGrezzo(true), Date.now()); },
  ripristina: async (d, p) => {
    await logica.verificaAdmin(d, p.codice);
    const b = auto.validaBackup(p.backup);
    // prima di sostituire tutto, una copia dello stato attuale va su Dropbox (se collegato)
    const copia = await auto.copiaPrima(d, 'ripristino');
    await d.sostituisciTutto(b);
    return { alunni: b.alunni.length, termini: b.termini.length, attivita: (b.attivita || []).length, creato: b.creato, copiaDropbox: copia };
  },
  // presentazione PowerPoint di riepilogo (grafici nativi)
  presentazione: async (d, p) => {
    await logica.verificaPermesso(d, p.codice, 'documenti');
    const tutto = auto.statoDa(await d.backupGrezzo());
    const stato = logica.statoClasse(tutto.stato, p.classe);
    const buf = await require('./lib/presentazione').creaPresentazione(stato, tutto.attivita, Date.now());
    return { nome: 'Glossario_' + logica.nomeClassi(stato).replace(/ e /g, '-') + '_report_attivita_' + new Date().toISOString().slice(0, 10) + '.pptx', base64: buf.toString('base64') };
  },
  // storia dell'attività delle classi: PDF (pagine da stampare) e presentazione, con gli stessi dati
  storia: async (d, p) => {
    await logica.verificaPermesso(d, p.codice, 'documenti');
    const tutto = auto.statoDa(await d.backupGrezzo()), ST = require('./lib/storia');
    const D = ST.datiStoria(logica.statoClasse(tutto.stato, p.classe), tutto.attivita, Date.now());
    return ST.htmlStoria(D);
  },
  storiapptx: async (d, p) => {
    await logica.verificaPermesso(d, p.codice, 'documenti');
    const tutto = auto.statoDa(await d.backupGrezzo()), ST = require('./lib/storia');
    const stato = logica.statoClasse(tutto.stato, p.classe), buf = await ST.pptxStoria(ST.datiStoria(stato, tutto.attivita, Date.now()));
    return { nome: 'Glossario_' + logica.nomeClassi(stato).replace(/ e /g, '-') + '_storia_attivita_' + new Date().toISOString().slice(0, 10) + '.pptx', base64: buf.toString('base64') };
  },
  // stato per studente: quadro della classe e una slide per ogni studente, con i dati del momento
  statostudenti: async (d, p) => {
    await logica.verificaPermesso(d, p.codice, 'documenti');
    const tutto = auto.statoDa(await d.backupGrezzo());
    const stato = logica.statoClasse(tutto.stato, p.classe);
    const buf = await require('./lib/stato-studenti').creaStatoStudenti(stato, tutto.attivita, Date.now());
    return { nome: 'Glossario_' + logica.nomeClassi(stato).replace(/ e /g, '-') + '_stato_studenti_' + new Date().toISOString().slice(0, 10) + '.pptx', base64: buf.toString('base64') };
  },
  // presentazione per gli studenti di una classe, con partenza e scadenza prese dalle impostazioni
  presentazionestudenti: async (d, p) => {
    await logica.verificaPermesso(d, p.codice, 'documenti');
    const { stato } = auto.statoDa(await d.backupGrezzo());
    const imp = logica.impostazioni(stato.config);
    const classe = String(p.classe || '');
    if (imp.classi.indexOf(classe) < 0) throw Object.assign(new Error('Classe non valida.'), { utente: true });
    const buf = await require('./lib/deck-studenti').creaDeckStudenti(classe, logica.impClasse(imp, classe), Date.now(), stato);
    return { nome: 'Presentazione_Studenti_Glossario_' + classe + '.pptx', base64: buf.toString('base64') };
  },
  dropboxcollega: async (d, p) => { await logica.verificaAdmin(d, p.codice); return { url: await DBX.linkCollegamento(d) }; },
  dropboxscollega: async (d, p) => { await logica.verificaAdmin(d, p.codice); await d.cancellaSegreto('dropbox'); return { scollegato: true }; },
  // Word con termini e definizioni approvate: si scarica e, se Dropbox è collegato, si salva lì sovrascrivendo
  word: async (d, p) => {
    await logica.verificaPermesso(d, p.codice, 'documenti');
    const now = Date.now();
    const { stato } = auto.statoDa(await d.backupGrezzo());
    const { creaWord, NOME_DROPBOX } = require('./lib/word');
    const buf = await creaWord(stato, now);
    let dropbox = 'non collegato';
    const segreto = await d.leggiSegreto('dropbox');
    if (DBX.configurato() && segreto && segreto.refresh) {
      try { await DBX.carica(await DBX.tokenAccesso(segreto), auto.cartella(d) + NOME_DROPBOX, buf); dropbox = 'ok'; } catch (e) { dropbox = 'errore: ' + String(e.message || e).slice(0, 200); }
    }
    return { nome: 'Glossario_definizioni_approvate.docx', base64: buf.toString('base64'), dropbox, percorso: auto.cartella(d) + NOME_DROPBOX };
  },
  dropboxinvia: async (d, p) => {
    await logica.verificaAdmin(d, p.codice);
    const r = await auto.esegui(d, 'manuale');
    if (r.saltato) throw Object.assign(new Error(r.motivo + '.'), { utente: true });
    return Object.assign(r, { stato: await DBX.statoPubblico(d) });
  }
};
const TRACCIA = { login: 'login', scegli: 'scegli', presenza: 'presenza', presenzapubblica: 'pubblica', quizinizio: 'presenza', allenaping: 'allena', allenaentra: 'allenaEntra' }; // anche il quiz conta nel tempo totale
async function traccia(d, p, event) {
  let a = null;
  const disp = ATT.dispositivo((event.headers || {})['user-agent']);
  try {
    a = await d.alunnoDaCodice(p.codice);
    if (!a) return;
    if (TRACCIA[p.azione]) await d.registraAttivita(a.id, (cur) => ATT.aggiorna(cur, Date.now(), disp, TRACCIA[p.azione]));
  } catch (e) { console.error('registro attività:', e.message); await segnala(e, 'registro attività', { livello: 'avviso' }); }
  // studenti collegati adesso (e notifica al prof. Cerrato quando uno si collega)
  if (a && ONL.doveDa(p)) { try { await ONL.segnale(d, p, a, disp); } catch (e) { console.error('collegati:', e.message); await segnala(e, 'collegati', { livello: 'avviso' }); } }
}

/* ---------- meno letture sul database ----------
   1) il controllo degli esclusi (manutenzione) legge tutto il glossario: dopo la scadenza si fa al massimo ogni 5 minuti
      per istanza, e di nuovo subito dopo ogni modifica fatta da un docente (proroghe, riammissioni, impostazioni…);
   2) la pagina pubblica e i giochi usano una copia dei dati che si rinnova ogni 2 minuti. */
const TEST = !!process.env.SETUP_KEY && process.env.SETUP_KEY === 'chiave-prova' && /localhost/.test(process.env.URL || '');
const MANUT_MS = 5 * 60 * 1000, PUBBLICO_MS = 2 * 60 * 1000;
const manutUltima = {}, cachePubblico = {};
let cacheGlossari = null, limiteClient = [];
/* errore imprevisto lato server: nel registro della salute dell'app (senza mai bloccare la risposta) */
async function segnala(e, azione, extra) { try { await SALUTE.registra(db('main'), Object.assign({ origine: 'server', messaggio: (e && e.message) || String(e), dettaglio: e && e.stack ? String(e.stack).split('\n').slice(0, 5).join('\n') : '', azione }, extra || {})); } catch (x) { console.error('salute:', x.message); } }
async function glossariInCache() {
  const now = Date.now();
  if (!TEST && cacheGlossari && now - cacheGlossari.t < PUBBLICO_MS) return cacheGlossari.dati;
  const sp = await SP.elencoPubblico(db('main'));
  const ids = sp.length ? sp.map((x) => x.id) : ['main'];
  const out = [];
  for (const id of ids) {
    try {
      const P = await pubblicoInCache(db(id), {});
      let termini = 0, definizioni = 0; (P.aree || []).forEach((a) => { termini += a.termini.length; definizioni += a.termini.filter((t) => t.def).length; });
      const conc = !!P.concessione;
      out.push({ id, titolo: conc ? (P.materia ? 'Glossario di ' + P.materia : 'Glossario') : 'Glossario odontotecnico', materia: P.materia || '', docente: P.docente || '', concessione: P.concessione || '',
        anno: P.anno || '', pubblicato: !!P.pubblicato || definizioni > 0, classi: Object.keys(P.classi || {}), termini, definizioni, aree: (P.aree || []).length, colori: (P.aree || []).map((a) => a.colore) });
    } catch (e) { console.error('glossari:', id, e.message); await segnala(e, 'glossari', { livello: 'avviso', att: id }); }
  }
  cacheGlossari = { t: now, dati: out };
  return out;
}
const SOLO_LETTURA = { tempoapp: 1, cacciaping: 1, cacciaaccessi: 1, cacciaentra: 1, cacciaapri: 1, cacciaopzioni: 1, cacciascegli: 1, cacciascheda: 1, cacciaripasso: 1, cacciarisposta: 1, cacciacapapri: 1, cacciacapsalva: 1, cacciaquadro: 1, cacciaimposta: 1, cacciaesporta: 1, cacciaimporta: 1, cacciaversione: 1, cacciacontrolla: 1, cacciaassegna: 1, cacciascambia: 1, cacciaavvia: 1, cacciadettaglio: 1, cacciareplay: 1, cacciariassunto: 1, cacciainterroga: 1, cacciaazzera: 1, accessopubimposta: 1, online: 1, onlineimposta: 1, wikiimmagine: 1, wikianteprima: 1, wiki: 1, wikisalva: 1, wikiapprova: 1, wikirimanda: 1, wikiritira: 1, wikiimporta: 1, storia: 1, storiapptx: 1, allenaentra: 1, allenaesito: 1, allenaping: 1, novita: 1, novitalette: 1, pushiscrivi: 1, pushtogli: 1, pushprova: 1, riservataentra: 1, riservatatempo: 1, riservatastato: 1, riservataimposta: 1, riservatacodice: 1, riservatatogli: 1, consensocerca: 1, consensoimmagine: 1, salute: 1, saluteletti: 1, glossari: 1, statistiche: 1, presenzapubblica: 1, oralecatalogo: 1, banca: 1, bozzawz: 1, salvabozzawz: 1, login: 1, presenza: 1, pubblico: 1, quizinizio: 1, quizrisposta: 1, quizregole: 1, quizdimezza: 1, quizdomanda: 1, scegli: 1, oraleprova: 1, revisionecartelloni: 1, attivitaelenco: 1, word: 1, report: 1, backup: 1, traduzioni: 1 };
async function manutenzioneSeServe(d) {
  const k = d.spazio || 'main', now = Date.now();
  if (!TEST && manutUltima[k] && now - manutUltima[k] < MANUT_MS) return;
  await logica.manutenzione(d);
  manutUltima[k] = now;
}
/* privacy (10/12/2026): la pagina pubblica è solo un luogo di approfondimento. Nessun nome di studente
   (né accanto alle definizioni né tra gli autori) e nessun riferimento alla scuola; restano classi e docente. */
function senzaNegati(P, cfg) {
  if (!P) return P;
  const classi = {}; Object.keys(P.classi || {}).forEach((c) => { classi[c] = []; });
  return Object.assign({}, P, { scuola: '', classi, aree: (P.aree || []).map((a) => Object.assign({}, a, { termini: (a.termini || []).map((t) => Object.assign({}, t, { autore: '' })) })) });
}
async function pubblicoInCache(d, p) {
  const k = (d.spazio || 'main') + '|' + (p.ed || ''), c = cachePubblico[k], now = Date.now();
  if (!TEST && c && now - c.t < PUBBLICO_MS) return c.dati;
  const dati = Object.assign(senzaNegati(await ED.pubblico(d, { ed: p.ed }), await d.leggiConfig()), { spazi: await SP.elencoPubblico(d), att: d.spazio });
  // voci della wiki già online: la pagina pubblica mostra «Approfondisci» accanto a quei termini
  try { dati.wiki = Object.keys(((await db('main').leggiIndiceWiki()) || {}).voci || {}); } catch (e) { dati.wiki = []; }
  cachePubblico[k] = { t: now, dati };
  return dati;
}
// limite giornaliero del database superato (piano gratuito di Firebase): messaggio chiaro invece del codice tecnico
const QUOTA = /RESOURCE_EXHAUSTED|Quota exceeded/i;

const risposta = (status, body, extra) => ({
  statusCode: status,
  headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {}),
  body: JSON.stringify(body)
});
// glossario pubblico protetto da password: queste letture chiedono il cookie della password
const CON_PASSWORD = { pubblico: 1, glossari: 1 };

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return risposta(405, { errore: 'Metodo non consentito.' });
  let p;
  try { p = JSON.parse(event.body || '{}'); } catch (e) { return risposta(400, { errore: 'Richiesta non valida.' }); }
  // statistiche anonime della pagina pubblica: una scrittura sola, senza leggere il glossario
  if (p.azione === 'visita') {
    try { await STAT.registra(db('main'), p, event.headers || {}); } catch (e) { console.error('statistiche:', e.message); await segnala(e, 'visita', { livello: 'avviso' }); }
    return risposta(200, { ok: true });
  }
  if (p.azione === 'erroreclient') {
    const now = Date.now(); limiteClient = limiteClient.filter((t) => now - t < 60000);
    if (limiteClient.length < 30) { limiteClient.push(now); try { await SALUTE.registra(db('main'), { origine: p.origine, messaggio: p.messaggio, dettaglio: p.dettaglio, azione: p.azione2, ruolo: p.ruolo, pagina: p.pagina, disp: p.disp }); } catch (e) { console.error('salute:', e.message); } }
    return risposta(200, { ok: true });
  }
  // password della pagina pubblica: inserita sulla pagina → cookie firmato
  if (p.azione === 'accessopub') {
    try {
      const h = event.headers || {}, ip = String(h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim();
      const r = await ACC.entra(db('main'), p.password, ip);
      if (r.errore) return risposta(400, { errore: r.errore });
      return risposta(200, { ok: true }, r.cookie ? { 'Set-Cookie': r.cookie } : null);
    } catch (e) { console.error('accesso:', e.message); await segnala(e, 'accessopub', { livello: 'avviso' }); return risposta(500, { errore: 'Riprova tra poco.' }); }
  }
  const fn = AZIONI[p.azione];
  if (!fn) return risposta(400, { errore: 'Azione sconosciuta.' });
  if (CON_PASSWORD[p.azione]) {
    let si = true;
    try { si = await ACC.consentito(db('main'), event.headers); } catch (e) { console.error('accesso:', e.message); }
    if (!si) return risposta(401, { errore: 'Serve la password.', password: 1 });
  }
  try {
    // attività: quella scelta dal docente (att) oppure, per gli alunni, quella del loro codice
    const d = await SP.risolvi(db, p);
    if (p.azione !== 'setup' && d.spazio === 'main') await logica.migra(d);
    if (p.azione === 'login' || p.azione === 'scegli') await manutenzioneSeServe(d);
    const dati = await fn(d, p);
    // dopo una modifica del docente il prossimo accesso rifà subito il controllo degli esclusi
    if (!SOLO_LETTURA[p.azione]) delete manutUltima[d.spazio || 'main'];
    // attività create, mandate LIVE o tolte: la pagina pubblica le mostra subito
    if (p.azione === 'mandalive' || p.azione === 'nuovaattivita' || p.azione === 'rimuoviattivita' || p.azione === 'concessione' || p.azione === 'pubblicaglossario' || p.azione === 'ritiraglossario' || p.azione === 'consensoinvia' || p.azione === 'wikiapprova' || p.azione === 'wikiritira') { Object.keys(cachePubblico).forEach((k) => delete cachePubblico[k]); cacheGlossari = null; }
    if (p.azione === 'login' && dati && dati.utente && dati.utente.admin && d.spazio === 'main') { try { await SP.pulisciResidui(d); } catch (e) { console.error('pulizia:', e.message); await segnala(e, 'pulizia', { livello: 'avviso' }); } }
    if (p.azione === 'login' && dati && dati.utente && dati.utente.admin) { try { dati.salute = await SALUTE.riepilogo(db('main')); } catch (e) { console.error('salute:', e.message); } }
    if (p.azione === 'login' && dati && dati.utente && dati.utente.ruolo === 'alunno') dati.att = d.spazio; // link alla pagina pubblica della sua attività
    if (p.azione === 'login' && dati && dati.utente && dati.utente.ruolo === 'alunno') { try { const cc = await CAC.perLogin(db('main'), d, p.codice); if (cc) dati.caccia = cc; } catch (e) { console.error('caccia:', e.message); } }
    if (p.azione === 'login' && dati && dati.utente && dati.utente.ruolo === 'docente') Object.assign(dati, { att: d.spazio, spazi: dati.utente.gestore ? (await SP.elencoDocente(d)).filter((x) => x.id === d.spazio) : await SP.elencoDocente(d) });
    if (p.azione === 'login' && dati && dati.utente && dati.utente.admin) { try { const N = await db('main').leggiNovita(); dati.novita = { nonLetti: (N && N.nonLetti) || 0 }; } catch (e) { console.error('novità:', e.message); } }
    // definizione inviata, modulo privacy, quiz superato: nelle novità del prof. Cerrato e in notifica sul suo telefono
    if (p.azione === 'scegli' || p.azione === 'consensoinvia' || p.azione === 'quizrisposta') { try { await NOT.dopo(d, p, dati); } catch (e) { console.error('novità:', e.message); } }
    if ((TRACCIA[p.azione] || ONL.doveDa(p)) && p.codice) await traccia(d, p, event);
    // docenti: entrano nella pagina pubblica dall'app senza scrivere la password
    let extra = null;
    if ((p.azione === 'login' && dati && dati.utente && dati.utente.ruolo === 'docente') || p.azione === 'accessopubimposta') {
      try { const ck = await ACC.cookieDocente(db('main')); if (ck) extra = { 'Set-Cookie': ck }; } catch (e) { console.error('accesso:', e.message); }
    }
    if (p.azione === 'login' && dati && dati.utente && dati.utente.admin) { try { dati.accessoPub = { attiva: await ACC.attiva(db('main')) }; } catch (e) { console.error('accesso:', e.message); } }
    return risposta(200, { ok: true, dati }, extra);
  } catch (e) {
    if (e instanceof logica.ErroreUtente || e.utente) {
      if (/Codice non riconosciuto|Chiave di configurazione/.test(e.message)) await new Promise((r) => setTimeout(r, 800));
      return risposta(400, { errore: e.message });
    }
    console.error(e);
    await segnala(e, p.azione, { att: p.att, livello: QUOTA.test(e.message || '') ? 'avviso' : 'errore' });
    if (QUOTA.test(e.message || '')) return risposta(503, { errore: 'In questo momento il glossario non è raggiungibile per troppi accessi. Riprova più tardi: i tuoi dati sono al sicuro.' });
    return risposta(500, { errore: 'Errore del server: ' + (e.message || 'riprova tra poco.') + ' (l\'errore è stato registrato)' });
  }
};
