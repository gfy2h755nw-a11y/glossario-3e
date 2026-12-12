/**
 * Password della pagina pubblica (glossario e wiki), decisa dal prof. Cerrato dall'app.
 * Nel database c'è solo l'impronta della password (scrypt con sale), mai la password.
 * Chi la inserisce riceve un cookie firmato valido 180 giorni; cambiando la password
 * tutti i cookie precedenti smettono di valere. I docenti la ricevono all'accesso all'app.
 */
const crypto = require('crypto');
const NOME = 'gpub', DURATA = 180 * 86400;
let cache = null, cacheT = 0, tentativi = {};

async function leggi(main) {
  if (cache && Date.now() - cacheT < 30000) return cache;
  cache = (await main.leggiAccessoPub()) || {}; cacheT = Date.now();
  return cache;
}
const impronta = (pw, sale) => crypto.scryptSync(String(pw), sale, 32).toString('hex');
const firma = (c, exp) => crypto.createHmac('sha256', c.segreto).update(c.ver + '.' + exp).digest('hex').slice(0, 32);
const pari = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function cookie(c) {
  const exp = Math.floor(Date.now() / 1000) + DURATA;
  return NOME + '=' + c.ver + '.' + exp + '.' + firma(c, exp) + '; Path=/; Max-Age=' + DURATA + '; HttpOnly; Secure; SameSite=Lax';
}
function dalCookie(headers) {
  const h = headers || {}, s = h.cookie || h.Cookie || '';
  const m = new RegExp('(?:^|;\\s*)' + NOME + '=([^;]+)').exec(s);
  return m ? m[1] : '';
}
/* la richiesta può vedere glossario e wiki? (senza password impostata: sì, come prima) */
async function consentito(main, headers) {
  const c = await leggi(main);
  if (!c.impronta) return true;
  const t = dalCookie(headers).split('.');
  if (t.length !== 3 || t[0] !== String(c.ver) || !(Number(t[1]) > Date.now() / 1000)) return false;
  return pari(t[2], firma(c, t[1]));
}
/* password inserita sulla pagina: cookie se è giusta (massimo 10 tentativi ogni 10 minuti per indirizzo) */
async function entra(main, password, ip) {
  const now = Date.now(), k = String(ip || '?');
  tentativi[k] = (tentativi[k] || []).filter((t) => now - t < 600000);
  if (tentativi[k].length >= 10) return { errore: 'Troppi tentativi. Riprova tra qualche minuto.' };
  const c = await leggi(main);
  if (!c.impronta) return { ok: true };
  if (!pari(impronta(password || '', c.sale), c.impronta)) {
    tentativi[k].push(now);
    await new Promise((r) => setTimeout(r, 800));
    return { errore: 'Password non corretta.' };
  }
  return { ok: true, cookie: cookie(c) };
}
/* il prof. Cerrato imposta, cambia o toglie la password */
async function imposta(main, password) {
  const vecchia = (await main.leggiAccessoPub()) || {};
  const ver = (Number(vecchia.ver) || 0) + 1;
  let nuova;
  if (password == null || password === '') nuova = { impronta: null, sale: null, segreto: null, ver, data: new Date().toISOString() };
  else {
    const pw = String(password);
    if (pw.length < 6) { const e = new Error('La password deve avere almeno 6 caratteri.'); e.utente = true; throw e; }
    if (pw.length > 64) { const e = new Error('La password è troppo lunga (massimo 64 caratteri).'); e.utente = true; throw e; }
    const sale = crypto.randomBytes(16).toString('hex');
    nuova = { impronta: impronta(pw, sale), sale, segreto: crypto.randomBytes(32).toString('hex'), ver, data: new Date().toISOString() };
  }
  await main.scriviAccessoPub(nuova);
  cache = nuova; cacheT = Date.now();
  return { attiva: !!nuova.impronta };
}
async function attiva(main) { return !!(await leggi(main)).impronta; }
/* cookie per i docenti all'accesso all'app (null se la password non c'è) */
async function cookieDocente(main) { const c = await leggi(main); return c.impronta ? cookie(c) : null; }
function azzera() { cache = null; tentativi = {}; }

module.exports = { consentito, entra, imposta, attiva, cookieDocente, azzera, NOME };
