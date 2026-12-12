/* ---------- studenti collegati in tempo reale (11/12/2026) ----------
   Solo il prof. Cerrato, tutte le sue attività insieme (3E, 3F, 4E e future), mai quelle date ai colleghi né le prove del docente.
   Ogni segnale di uno studente (app, quiz, preparazione all'interrogazione, pagina pubblica) aggiorna online/<attività>~<id>
   nell'attività principale: ultimo segnale (t), inizio del collegamento (dal) e dove si trova.
   Un collegamento nuovo (nessun segnale da più di PAUSA) manda una notifica ai telefoni del prof. Cerrato, se l'ha lasciata attiva. */
const L = require('./logica');
const { soloCerrato } = require('./banca');
const { db: apri } = require('./firestore');
const NOT = require('./notifiche');

const PAUSA = 10 * 60 * 1000;          // oltre 10 minuti senza segnali: il collegamento successivo è un nuovo accesso
const FINESTRA = 3 * 60 * 60 * 1000;   // la sezione mostra anche chi è uscito nelle ultime 3 ore
const DOVE = { app: 'App', quiz: 'Quiz', allena: 'Preparazione all\'interrogazione', pubblica: 'Pagina pubblica', caccia: 'Caccia all\'errore' };
const base = () => apri('main');

/* da quale azione arriva il segnale e dove si trova lo studente */
function doveDa(p) {
  switch (p.azione) {
    case 'login': case 'scegli': return 'app';
    case 'presenza': return p.dove === 'quiz' ? 'quiz' : 'app';
    case 'quizinizio': return 'quiz';
    case 'allenaentra': case 'allenaping': return 'allena';
    case 'presenzapubblica': return 'pubblica';
    case 'cacciaentra': case 'cacciaping': return 'caccia';
    default: return null;
  }
}

/* configurazione delle attività: letta al massimo ogni 5 minuti per istanza */
const cfgCache = {};
async function configDi(d) {
  const k = d.spazio || 'main', c = cfgCache[k], now = Date.now();
  if (c && now - c.t < 5 * 60 * 1000) return c.v;
  const v = await d.leggiConfig(); cfgCache[k] = { t: now, v }; return v;
}
const classeDi = (a) => { try { return L.classeDi(a); } catch (e) { return a.classe || ''; } };
let impCache = null;
async function avvisiAttivi() {
  const now = Date.now();
  if (impCache && now - impCache.t < 60 * 1000) return impCache.v;
  const P = (await base().leggiSegreto('push')) || {};
  const v = P.avvisiAccessi !== false; impCache = { t: now, v }; return v;
}

/* un segnale andato a buon fine (da api.js); a = lo studente del codice (già letto) */
async function segnale(d, p, a, disp) {
  if (!a || p.prova) return null;
  const dove = doveDa(p); if (!dove) return null;
  const config = await configDi(d);
  if (!config || config.concessione) return null; // attività dei colleghi
  const att = d.spazio || 'main', attNome = (L.edizioneDi(config) || {}).nome || '', now = Date.now();
  const r = await base().aggiornaOnline(att + '~' + a.id, (prima) => {
    const nuovo = !prima || now - Number(prima.t || 0) > PAUSA;
    return { att, attNome, alunno: String(a.id), nome: a.nome || '', classe: classeDi(a), dove, disp: disp || (prima && prima.disp) || '',
      t: now, dal: nuovo ? now : Number(prima.dal || now), accessiOggi: nuovo ? ((prima && giorno(prima.dal) === giorno(now) ? prima.accessiOggi || 0 : 0) + 1) : (prima.accessiOggi || 1) };
  });
  const nuovo = !r.prima || now - Number(r.prima.t || 0) > PAUSA;
  if (nuovo && await avvisiAttivi()) {
    try {
      const N = (await base().leggiNovita()) || {};
      const cl = r.dopo.classe;
      await NOT.invia({ titolo: 'Studente collegato', testo: a.nome + (cl ? ' (' + cl + ')' : '') + ' · ' + DOVE[dove], n: N.nonLetti || 0, tag: 'accesso-' + att + '-' + a.id, url: '/?online=1' });
    } catch (e) { console.error('notifica accesso:', e.message); }
  }
  return { nuovo };
}
const giorno = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date(Number(ms) || 0));

/* ---- azioni del prof. Cerrato ---- */
async function elenco(_d, { codice }) {
  await soloCerrato(base(), codice);
  const now = Date.now(), P = (await base().leggiSegreto('push')) || {};
  const righe = (await base().leggiOnline(now - FINESTRA)).map((x) => ({ att: x.att, attNome: x.attNome || '', nome: x.nome, classe: x.classe || '', dove: x.dove, disp: x.disp || '', t: x.t, dal: x.dal, accessiOggi: x.accessiOggi || 1 }));
  return { ora: now, righe, avvisi: P.avvisiAccessi !== false, telefoni: (P.iscrizioni || []).length };
}
async function imposta(_d, { codice, avvisi }) {
  await soloCerrato(base(), codice);
  await base().scriviSegreto('push', { avvisiAccessi: !!avvisi });
  impCache = null;
  return { avvisi: !!avvisi };
}
module.exports = { segnale, elenco, imposta, doveDa, PAUSA };
