/* ---------- novità e notifiche sul telefono del prof. Cerrato (28/11/2026) ----------
   Eventi: definizione inviata (ogni invio), modulo privacy inviato, quiz superato. Solo le attività del prof. Cerrato
   (mai quelle date ai colleghi), mai le prove del docente. Ogni evento:
   - si aggiunge alle «novità» (config/_novita nell'attività principale: ultimi 300 eventi + quanti non ancora visti);
   - parte una notifica a ogni telefono su cui ha attivato le notifiche (Web Push, servizio gratuito di Apple/Google),
     con il numero delle novità non viste sull'icona dell'app.
   Chiavi VAPID e telefoni iscritti: segreti/push (mai inviati al browser, tranne la chiave pubblica). */
const L = require('./logica');
const { soloCerrato } = require('./banca');
const { db: apri } = require('./firestore');

const MAX_EVENTI = 300, MAX_TELEFONI = 6, SITO = 'https://glossario-3e.netlify.app';
const base = () => apri('main');
let webpush = null;
function wp() { if (!webpush) webpush = require('web-push'); return webpush; }

async function chiavi() {
  const b = base(); let P = (await b.leggiSegreto('push')) || {};
  if (!P.pub || !P.priv) { const k = wp().generateVAPIDKeys(); P = Object.assign({}, P, { pub: k.publicKey, priv: k.privateKey, creato: new Date().toISOString() }); await b.scriviSegreto('push', P); }
  return P;
}
const classeDi = (a) => { try { return L.classeDi(a); } catch (e) { return a.classe || ''; } };

/* invio a tutti i telefoni iscritti (al massimo 4 secondi: lo studente non deve aspettare) */
async function invia(messaggio) {
  const P = await chiavi(), tel = P.iscrizioni || [];
  if (!tel.length) return { inviate: 0 };
  wp().setVapidDetails(SITO, P.pub, P.priv);
  const morte = [];
  const esiti = await Promise.all(tel.map((t) => Promise.race([
    wp().sendNotification({ endpoint: t.endpoint, keys: t.keys }, JSON.stringify(messaggio), { TTL: 86400, urgency: 'high' }).then(() => true)
      .catch((e) => { if (e && (e.statusCode === 404 || e.statusCode === 410)) morte.push(t.endpoint); return false; }),
    new Promise((r) => setTimeout(() => r(false), 4000))
  ])));
  if (morte.length) await base().scriviSegreto('push', { iscrizioni: tel.filter((t) => morte.indexOf(t.endpoint) < 0) }); // telefoni che non esistono più
  return { inviate: esiti.filter(Boolean).length };
}

/* un evento: nelle novità e in notifica */
async function registra(ev) {
  const N = await base().aggiornaNovita((x) => {
    x = x || {};
    return { eventi: [ev].concat(x.eventi || []).slice(0, MAX_EVENTI), nonLetti: (x.nonLetti || 0) + 1, letto: x.letto || null };
  });
  try { await invia({ titolo: ev.titolo, testo: ev.testo, n: N.nonLetti, tag: ev.tipo + '-' + ev.t, url: '/?novita=1' }); } catch (e) { console.error('notifica:', e.message); }
  return N;
}

/* dopo un'azione andata a buon fine (da api.js): se è un evento da segnalare, lo registra */
const AZIONI = { scegli: 1, consensoinvia: 1, quizrisposta: 1 };
async function dopo(d, p, dati) {
  if (!AZIONI[p.azione] || p.prova) return;
  if (p.azione === 'quizrisposta' && !(dati && dati.esito && dati.esito.superataOra)) return;
  const config = await d.leggiConfig();
  if (!config || config.concessione) return; // attività dei colleghi: non sono del prof. Cerrato
  const a = await d.alunnoDaCodice(p.codice); if (!a) return;
  const att = d.spazio || 'main', attNome = (L.edizioneDi(config) || {}).nome || '', cl = classeDi(a);
  const chi = a.nome + (cl ? ' (' + cl + ')' : '') + (att !== 'main' && attNome ? ' · ' + attNome : '');
  const ev = { t: new Date().toISOString(), att, attNome, alunno: a.id, nome: a.nome, classe: cl };
  if (p.azione === 'scegli') {
    const term = (dati && (p.lingua === 'en' ? dati.en : dati.it)) || '';
    Object.assign(ev, { tipo: 'definizione', lingua: p.lingua === 'en' ? 'en' : 'it', termine: term, id: dati && dati.id,
      titolo: 'Definizione da approvare', testo: chi + ' · «' + term + '»' + (p.lingua === 'en' ? ' (inglese)' : '') });
  } else if (p.azione === 'consensoinvia') {
    const si = !!(dati && dati.si);
    Object.assign(ev, { tipo: 'consenso', si, titolo: 'Modulo privacy ' + (si ? 'firmato: consenso dato' : 'firmato: consenso negato'), testo: chi });
  } else {
    Object.assign(ev, { tipo: 'quiz', titolo: 'Quiz superato', testo: chi + ' ha superato il quiz' });
  }
  await registra(ev);
}

/* ---- azioni del prof. Cerrato ---- */
async function stato(_d, { codice }) {
  await soloCerrato(base(), codice);
  const N = (await base().leggiNovita()) || {}, P = await chiavi();
  return { eventi: N.eventi || [], nonLetti: N.nonLetti || 0, letto: N.letto || null, chiave: P.pub, telefoni: (P.iscrizioni || []).map((t) => ({ endpoint: t.endpoint, il: t.il, disp: t.disp })) };
}
async function lette(_d, { codice }) {
  await soloCerrato(base(), codice);
  const N = await base().aggiornaNovita((x) => Object.assign({ eventi: [] }, x || {}, { nonLetti: 0, letto: new Date().toISOString() }));
  return { nonLetti: 0, letto: N.letto };
}
async function iscrivi(_d, { codice, sub, disp }) {
  await soloCerrato(base(), codice);
  if (!sub || !/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) L.errore('Iscrizione non valida: riprova.');
  const P = await chiavi();
  const tel = (P.iscrizioni || []).filter((t) => t.endpoint !== sub.endpoint)
    .concat([{ endpoint: String(sub.endpoint), keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) }, il: new Date().toISOString(), disp: String(disp || '').slice(0, 80) }]).slice(-MAX_TELEFONI);
  await base().scriviSegreto('push', { iscrizioni: tel });
  return { telefoni: tel.length };
}
async function togli(_d, { codice, endpoint }) {
  await soloCerrato(base(), codice);
  const P = await chiavi(), tel = (P.iscrizioni || []).filter((t) => t.endpoint !== endpoint);
  await base().scriviSegreto('push', { iscrizioni: tel });
  return { telefoni: tel.length };
}
async function prova(_d, { codice }) {
  await soloCerrato(base(), codice);
  const N = (await base().leggiNovita()) || {};
  return invia({ titolo: 'Notifiche attive', testo: 'Da ora ti avviso a ogni definizione inviata, modulo privacy e quiz superato.', n: N.nonLetti || 0, tag: 'prova', url: '/?novita=1' });
}
module.exports = { dopo, stato, lette, iscrivi, togli, prova, registra, invia };
