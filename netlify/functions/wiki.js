/**
 * Pagine pubbliche della wiki del glossario: GET /wiki (indice, ?q= per cercare) e /wiki/<voce>.
 * Solo voci approvate dal prof. Cerrato; una lettura dell'indice e una della voce, con copia di 1 minuto.
 */
const { db } = require('./lib/firestore');
const W = require('./lib/wiki');

const pag = (status, body) => ({ statusCode: status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': status === 200 ? 'public, max-age=60' : 'no-store', 'X-Content-Type-Options': 'nosniff' }, body });

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD') return pag(405, 'Metodo non consentito.');
  try {
    const main = db('main');
    const percorso = String(event.path || '').replace(/^\/(\.netlify\/functions\/)?wiki\/?/, '').replace(/\/+$/, '');
    const im = /^img\/([a-f0-9]{16})\.(jpg|png)$/.exec(percorso);
    if (im) {
      const x = await W.immaginePubblica(main, im[1]);
      if (!x) return { statusCode: 404, headers: { 'Content-Type': 'text/plain' }, body: 'Immagine non trovata' };
      return { statusCode: 200, isBase64Encoded: true, headers: { 'Content-Type': 'image/' + x.tipo, 'Cache-Control': 'public, max-age=31536000, immutable' }, body: x.dati };
    }
    const ind = await W.indice(main);
    if (!percorso) return pag(200, W.htmlIndice(ind, ((event.queryStringParameters || {}).q || '').slice(0, 80)));
    const s = W.slug(decodeURIComponent(percorso));
    if (s !== percorso) return { statusCode: 301, headers: { Location: '/wiki/' + s }, body: '' };
    const v = ind[s] ? await W.vocePubblica(main, s) : null;
    if (!v) return pag(404, W.html404());
    return pag(200, W.htmlVoce(v, ind, s));
  } catch (e) {
    console.error('wiki:', e);
    return pag(500, W.html404().replace('Voce non trovata</h1>', 'Pagina non disponibile</h1>').replace('Questa voce non esiste o non è ancora online.', 'Riprova tra qualche minuto.'));
  }
};
