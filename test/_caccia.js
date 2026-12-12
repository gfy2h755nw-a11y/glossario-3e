/* Caccia all'errore: preparazione comune alle prove (voci approvate, versioni, assegnazione, avvio). */
const C = require('./_comune'), { api, patch } = C;
const W = require('../netlify/functions/lib/wiki');
const H = 3600000, iso = (x) => new Date(x).toISOString();
function versione(testo, n) {
  const parole = []; const re = /[A-Za-zÀ-ÿ]{6,}/g; let m;
  while ((m = re.exec(testo))) parole.push({ w: m[0], i: m.index });
  const scelte = parole.filter((x, k) => k % 3 === 1).slice(0, n || 8);
  let out = '', da = 0;
  scelte.forEach((x) => { out += testo.slice(da, x.i) + '{{' + x.w + '|' + x.w + 'zz|' + x.w + 'aa|' + x.w + 'bb|' + x.w + 'cc}}'; da = x.i + x.w.length; });
  return out + testo.slice(da);
}
const tx = (i) => 'La voce numero ' + i + ' descrive un materiale odontotecnico importante. Il materiale viene lavorato con attenzione dal tecnico durante la modellazione e la successiva cottura nel forno ceramico. La resistenza meccanica dipende dalla temperatura raggiunta e dalla velocità di raffreddamento controllata.\n\nDopo la lavorazione si controlla la superficie con lenti specifiche e si corregge ogni difetto residuo prima della consegna definitiva al clinico.';
async function prepara(opz) {
  opz = opz || {};
  const { cer, alunni } = await C.avvio(), q3 = W.catalogo().filter((x) => x.q === 3), ORA = Date.now();
  for (let i = 0; i < 240; i++) await patch('wiki', q3[i].slug, { termine: q3[i].termine, area: q3[i].area, stato: 'approvata', pub: { approfondimento: tx(i), laboratorio: '' } });
  const ex = await api({ azione: 'cacciaesporta', codice: cer });
  await api({ azione: 'cacciaimporta', codice: cer, file: { versioni: ex.dati.schede.map((s, k) => ({ slug: s.slug, testo: versione(s.testo, k % 2 ? 8 : 10) })) } });
  for (const s of ex.dati.schede) await api({ azione: 'cacciacontrolla', codice: cer, slug: s.slug });
  await api({ azione: 'cacciaimposta', codice: cer, classi: ['3E', '3F'], scad: { f1: iso(ORA + 2 * H), f2: iso(ORA + 4 * H), f3: iso(ORA + 6 * H), f4: iso(ORA + 8 * H) } });
  const r = await api({ azione: 'cacciaassegna', codice: cer });
  if (opz.avvia !== false) await api({ azione: 'cacciaavvia', codice: cer });
  const sposta = (f1, f2, f3, f4) => patch('config', '_caccia', { scad: { f1: iso(f1), f2: iso(f2), f3: iso(f3), f4: iso(f4) } });
  return { cer, alunni, asg: r.dati.cfg.asg, ORA, sposta, H };
}
const giusta = (opzioni) => opzioni.find((x) => !/(zz|aa|bb|cc)$/.test(x));
module.exports = { prepara, versione, tx, giusta, H };
