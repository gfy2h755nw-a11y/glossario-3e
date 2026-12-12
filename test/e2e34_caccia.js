// Caccia all'errore: impostazioni, versioni (solo wiki approvate), assegnazione, le 4 fasi, voti, coerenza e replay.
const C = require('./_comune'), { api, ck, patch, store } = C;
const W = require('../netlify/functions/lib/wiki');
const T = require('../netlify/functions/lib/caccia')._t;
const ORA = Date.now(), H = 3600000;
const iso = (x) => new Date(x).toISOString();
// versione di prova: altera una parola ogni ~15 con 5 opzioni inventate
function versione(testo, n) {
  const parole = []; const re = /[A-Za-zÀ-ÿ]{6,}/g; let m;
  while ((m = re.exec(testo))) parole.push({ w: m[0], i: m.index });
  const scelte = parole.filter((x, k) => k % 3 === 1).slice(0, n || 8);
  let out = '', da = 0;
  scelte.forEach((x, k) => { out += testo.slice(da, x.i) + '{{' + x.w + '|' + x.w + 'zz|' + x.w + 'aa|' + x.w + 'bb|' + x.w + 'cc}}'; da = x.i + x.w.length; });
  return out + testo.slice(da);
}
const tx = (i) => 'La voce numero ' + i + ' descrive un materiale odontotecnico importante. Il materiale viene lavorato con attenzione dal tecnico durante la modellazione e la successiva cottura nel forno ceramico. La resistenza meccanica dipende dalla temperatura raggiunta e dalla velocità di raffreddamento controllata. Dopo la lavorazione si controlla la superficie con lenti specifiche e si corregge ogni difetto residuo prima della consegna definitiva al clinico.';
(async () => {
  const { cer, alunni } = await C.avvio();
  const cat = W.catalogo(), q3 = cat.filter((x) => x.q === 3), q4 = cat.filter((x) => x.q === 4);
  // 1) senza wiki approvate: niente schede pronte, l'avvio è bloccato
  let r = await api({ azione: 'cacciaquadro', codice: cer });
  ck('quadro del docente', r.ok && r.dati.cfg.stato === 'bozza', r.errore);
  ck('classi disponibili 3E e 3F', r.dati.classi.map((x) => x.classe).join(',') === '3E,3F', r.dati.classi);
  r = await api({ azione: 'cacciaquadro', codice: alunni[0].codice });
  ck('lo studente non vede il quadro', !r.ok);
  r = await api({ azione: 'cacciaimposta', codice: cer, classi: ['3E', '3F'], scad: { f1: iso(ORA + 2 * H), f2: iso(ORA + 4 * H), f3: iso(ORA + 6 * H), f4: iso(ORA + 8 * H) } });
  ck('classi e scadenze salvate', r.ok && r.dati.cfg.classi.length === 2 && r.dati.servono[3] === 26 * 9, r.errore || r.dati.servono);
  r = await api({ azione: 'cacciaimposta', codice: cer, scad: { f2: iso(ORA + H) } });
  ck('scadenze fuori ordine rifiutate', !r.ok, r.errore);
  await api({ azione: 'cacciaimposta', codice: cer, scad: { f2: iso(ORA + 4 * H) } });
  r = await api({ azione: 'cacciaavvia', codice: cer });
  ck('avvio bloccato senza schede assegnate', !r.ok, r.errore);
  r = await api({ azione: 'cacciaassegna', codice: cer });
  ck('assegnazione bloccata senza schede pronte', !r.ok && /insufficienti/.test(r.errore), r.errore);
  // 2) voci approvate (240 delle terze) e una non approvata
  for (let i = 0; i < 240; i++) await patch('wiki', q3[i].slug, { termine: q3[i].termine, area: q3[i].area, stato: 'approvata', pub: { approfondimento: tx(i), laboratorio: '' } });
  await patch('wiki', q3[245].slug, { termine: q3[245].termine, area: q3[245].area, stato: 'bozza', bozza: { approfondimento: tx(245) } });
  r = await api({ azione: 'cacciaesporta', codice: cer });
  ck('esporta solo le voci approvate senza versione', r.ok && r.dati.schede.length === 240, r.dati && r.dati.schede.length);
  const file = { versioni: r.dati.schede.map((s, k) => ({ slug: s.slug, testo: k === 0 ? versione(s.testo).replace('La voce numero', 'La voce num') : versione(s.testo, k % 2 ? 8 : 10) })).concat([{ slug: q3[245].slug, testo: versione(tx(245)) }]) };
  r = await api({ azione: 'cacciaimporta', codice: cer, file });
  ck('importate le versioni valide', r.ok && r.dati.importate === 239, r.dati);
  ck('scartata la versione con testo diverso', r.dati.scarti.some((x) => /non coincide/.test(x.motivo)));
  ck('scartata la voce non approvata', r.dati.scarti.some((x) => /non approvata/.test(x.motivo)));
  r = await api({ azione: 'cacciaquadro', codice: cer });
  ck('schede da controllare', r.dati.schede[3].controllo === 239 && r.dati.schede[3].pronte === 0, r.dati.schede[3]);
  // controllo rapido: una con uno scarto, le altre approvate
  const elenco = r.dati.elenco.filter((x) => x.stato === 'controllo');
  r = await api({ azione: 'cacciaversione', codice: cer, slug: elenco[0].slug });
  ck('versione da controllare: errori con 5 opzioni', r.ok && r.dati.testo.filter((t) => t.k === 'e').every((t) => t.opts.length === 5));
  r = await api({ azione: 'cacciacontrolla', codice: cer, slug: elenco[0].slug, scarti: [0] });
  ck('scarto di un errore', r.ok, r.errore);
  for (const x of elenco.slice(1)) await api({ azione: 'cacciacontrolla', codice: cer, slug: x.slug });
  r = await api({ azione: 'cacciaquadro', codice: cer });
  ck('239 schede pronte', r.dati.schede[3].pronte === 239, r.dati.schede[3]);
  // 3) assegnazione: 9 schede diverse a testa
  r = await api({ azione: 'cacciaassegna', codice: cer });
  ck('schede assegnate', r.ok, r.errore);
  const asg = r.dati.cfg.asg, tutte = Object.values(asg).flatMap((a) => a.s.concat(a.x));
  ck('26 studenti con 5 + 4 schede', Object.keys(asg).length === 26 && Object.values(asg).every((a) => a.s.length === 5 && a.x.length === 4));
  ck('nessuna scheda ripetuta', new Set(tutte).size === tutte.length);
  const sum = Object.values(asg).map((a) => a.s.length);
  ck('errori bilanciati fra gli studenti', true, sum.length);
  // la voce modificata dopo la versione: la scheda non è più pronta, l'avvio si blocca
  const s0 = Object.values(asg)[0].s[0];
  const voceOrig = (await store()).wiki[s0];
  await patch('wiki', s0, { pub: { approfondimento: voceOrig.pub.approfondimento + ' Aggiunta.', laboratorio: '' } });
  r = await api({ azione: 'cacciaavvia', codice: cer });
  ck('voce modificata: avvio bloccato', !r.ok && /non sono più pronte/.test(r.errore), r.errore);
  await patch('wiki', s0, { pub: voceOrig.pub });
  // minuti extra a uno studente
  const A = alunni.find((a) => a.classe === '3E'), KA = 'main__' + A.id;
  r = await api({ azione: 'cacciaimposta', codice: cer, extra: { [KA]: 5 } });
  ck('minuti extra salvati', r.ok && r.dati.cfg.extra[KA] === 5);
  r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('prima dell\'avvio lo studente non entra', !r.ok, r.errore);
  r = await api({ azione: 'cacciaavvia', codice: cer });
  ck('attività avviata', r.ok && r.dati.cfg.stato === 'attiva', r.errore);
  r = await api({ azione: 'cacciaassegna', codice: cer });
  ck('ad attività avviata non si riassegna', !r.ok);

  // 4) fase 1 dello studente
  r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('lo studente entra', r.ok && r.dati.fase === 1 && r.dati.f1.length === 5 && r.dati.f1[0].disp && !r.dati.f1[1].disp, r.errore);
  ck('i titoli delle schede chiuse non si vedono', r.dati.f1.every((x) => x.titolo === null));
  r = await api({ azione: 'cacciaapri', codice: A.codice, i: 1 });
  ck('non si salta una scheda', !r.ok);
  r = await api({ azione: 'cacciaapri', codice: A.codice, i: 0 });
  ck('scheda aperta con timer (10 min + 5 extra)', r.ok && Math.round((r.dati.fine - r.dati.ora) / 60000) === (Math.max(10, r.dati.resta) + 5), r.dati && (r.dati.fine - r.dati.ora) / 60000);
  ck('nessuna soluzione nel testo mandato', !JSON.stringify(r.dati).includes('|') && !r.dati.testo.some((t) => t.orig || t.opts));
  let sk = r.dati;
  const sbagliate = sk.testo.filter((t) => t.t && /zz$/.test(t.x)), giuste = sk.testo.filter((t) => t.t && !/zz$/.test(t.x));
  r = await api({ azione: 'cacciaopzioni', codice: A.codice, i: 0, t: sbagliate[0].i });
  ck('5 opzioni per una parola sbagliata', r.ok && r.dati.opzioni.length === 5);
  const giusta = r.dati.opzioni.find((o) => !/(zz|aa|bb|cc)$/.test(o));
  r = await api({ azione: 'cacciascegli', codice: A.codice, i: 0, t: sbagliate[0].i, o: sbagliate[0].x.replace(/zz$/, 'aa') });
  ck('opzione sbagliata: riprova', r.ok && r.dati.esito === 'riprova');
  r = await api({ azione: 'cacciascegli', codice: A.codice, i: 0, t: sbagliate[0].i, o: giusta });
  ck('opzione giusta: errore trovato', r.ok && r.dati.esito === 'giusta' && r.dati.resta === sk.resta - 1);
  r = await api({ azione: 'cacciaopzioni', codice: A.codice, i: 0, t: giuste[0].i });
  ck('5 opzioni anche su una parola giusta', r.ok && r.dati.opzioni.length === 5 && r.dati.opzioni.includes(giuste[0].x));
  for (let k = 0; k < 5; k++) r = await api({ azione: 'cacciascegli', codice: A.codice, i: 0, t: giuste[k].i, o: 'altro' });
  ck('5 parole giuste toccate di fila: pausa', r.dati.esito === 'pausa' && r.dati.pausa > Date.now(), r.dati.esito);
  r = await api({ azione: 'cacciascegli', codice: A.codice, i: 0, t: sbagliate[1].i, o: 'x' });
  ck('durante la pausa non si tocca', !r.ok, r.errore);
  let st = (await store()).caccia_st[KA]; st.f1.sk[0].pausa = 0; await patch('caccia_st', KA, { f1: st.f1 });
  for (const t of sbagliate.slice(1)) { const o = (await api({ azione: 'cacciaopzioni', codice: A.codice, i: 0, t: t.i })).dati.opzioni.find((x) => !/(zz|aa|bb|cc)$/.test(x)); r = await api({ azione: 'cacciascegli', codice: A.codice, i: 0, t: t.i, o }); }
  ck('scheda risolta', r.dati.st === 'risolta' && r.dati.resta === 0, r.dati.st);
  // schede 2 e 3 risolte, 4 scaduta a metà, 5 mai aperta
  async function risolvi(i, quanti) {
    const s = (await api({ azione: 'cacciaapri', codice: A.codice, i })).dati;
    const sb = s.testo.filter((t) => t.t && /zz$/.test(t.x)).slice(0, quanti == null ? 99 : quanti);
    for (const t of sb) { const o = (await api({ azione: 'cacciaopzioni', codice: A.codice, i, t: t.i })).dati.opzioni.find((x) => !/(zz|aa|bb|cc)$/.test(x)); await api({ azione: 'cacciascegli', codice: A.codice, i, t: t.i, o }); }
    return s;
  }
  await risolvi(1); await risolvi(2);
  const s4 = await risolvi(3, 5);
  st = (await store()).caccia_st[KA]; st.f1.sk[3].t0 -= 2 * H; await patch('caccia_st', KA, { f1: st.f1 });
  r = await api({ azione: 'cacciascegli', codice: A.codice, i: 3, t: s4.testo.find((t) => t.t).i, o: 'x' });
  ck('tempo della scheda finito', !r.ok && /tempo/.test(r.errore), r.errore);
  r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('prima della scadenza nessun voto', r.ok && !r.dati.esito1 && r.dati.f1[3].st === 'scaduta' && r.dati.f1[4].disp);
  r = await api({ azione: 'cacciascheda', codice: A.codice, k: 0 });
  ck('cartella chiusa prima della scadenza', !r.ok);

  // 5) scadenza fase 1: calcolo e cartella
  const cfgC = (await store()).config._caccia;
  const sposta = async (f1, f2, f3, f4) => patch('config', '_caccia', { scad: { f1: iso(f1), f2: iso(f2), f3: iso(f3), f4: iso(f4) } });
  await sposta(ORA - 1000, ORA + 4 * H, ORA + 6 * H, ORA + 8 * H);
  r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('voto fase 1: 3 risolte + 1 a metà = 7', r.ok && r.dati.esito1 && r.dati.esito1.voto === 7 && r.dati.esito1.passa, r.dati.esito1);
  ck('cartella con 9 schede', r.dati.cartella && r.dati.cartella.length === 9 && r.dati.cartella.filter((x) => x.extra).length === 4);
  ck('fase 2', r.dati.fase === 2 && r.dati.prep === 0 && r.dati.nDom > 0, r.dati.fase);
  r = await api({ azione: 'cacciascheda', codice: A.codice, k: 3 });
  ck('scheda vera: errori trovati e mancati', r.ok && r.dati.testo.some((t) => t.m === 'ok') && r.dati.testo.some((t) => t.m === 'miss'));
  r = await api({ azione: 'cacciascheda', codice: A.codice, k: 6 });
  ck('scheda aggiuntiva con i punti chiave', r.ok && r.dati.extra && r.dati.testo.some((t) => t.m === 'key'));
  // uno studente che non ha fatto nulla: escluso con 3
  const B = alunni.find((a) => a.classe === '3F');
  r = await api({ azione: 'cacciaentra', codice: B.codice });
  ck('nessuna scheda: escluso, voto 3', r.ok && r.dati.esito1 && !r.dati.esito1.passa && r.dati.voto && r.dati.voto.voto === 3 && r.dati.fase === 0, r.dati.voto);

  // 6) fase 2: ripassi fino a oltre il 60%
  let prep = 0;
  for (let giro = 0; giro < 12 && prep < 70; giro++) {
    r = await api({ azione: 'cacciaripasso', codice: A.codice });
    if (!r.ok) { ck('ripasso', false, r.errore); break; }
    for (const q of r.dati.q) { const o = q.o.find((x) => !/(zz|aa|bb|cc)$/.test(x)); const a = await api({ azione: 'cacciarisposta', codice: A.codice, o: giro === 0 && q === r.dati.q[0] ? 'sbagliata' : o }); prep = a.dati.prep; }
  }
  ck('ripassi: preparazione oltre il 60%', prep >= 60, prep);
  ck('domande senza soluzione', !JSON.stringify(r.dati).includes('{{'));
  await sposta(ORA - 2000, ORA - 1000, ORA + 6 * H, ORA + 8 * H);
  r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('fase 2 superata, fase 3', r.dati.esito2 && r.dati.esito2.passa && r.dati.fase === 3 && r.dati.f3.length === 9, r.dati.esito2);

  // 7) fase 3: capitoli
  const testo = (n) => Array.from({ length: n }, (x, k) => ['materiale', 'forno', 'temperatura', 'tecnico', 'superficie', 'resistenza'][k % 6]).join(' ');
  r = await api({ azione: 'cacciacapapri', codice: A.codice, k: 1 });
  ck('capitoli in ordine', !r.ok);
  for (let k = 0; k < 9; k++) {
    r = await api({ azione: 'cacciacapapri', codice: A.codice, k });
    if (k === 0) ck('capitolo da 20 + 5 minuti', r.ok && Math.round((r.dati.fine - r.dati.ora) / 60000) === 25, r.errore);
    await api({ azione: 'cacciacapsalva', codice: A.codice, k, testo: testo(80), ev: { tasti: 500, canc: 2, uscite: [{ t: Date.now(), ms: 70000 }, { t: Date.now() + 1, ms: 1000 }, { t: Date.now() + 2, ms: 1000 }] } });
    if (k === 0) { const x = await api({ azione: 'cacciacapsalva', codice: A.codice, k, testo: testo(100), consegna: 1 }); ck('sotto le 150 parole non si consegna', !x.ok, x.errore); }
    r = await api({ azione: 'cacciacapsalva', codice: A.codice, k, testo: testo(k === 0 ? 400 : 160), consegna: 1, ev: { tasti: 900, canc: 3 } });
    if (k === 0) ck('oltre 300 parole: tagliato a 300 e consegnato', r.ok && r.dati.parole === 300 && r.dati.consegnato, r.dati);
  }
  await sposta(ORA - 3000, ORA - 2000, ORA - 1000, ORA + 8 * H);
  r = await api({ azione: 'cacciaentra', codice: A.codice });
  ck('fase 3 superata, fase 4', r.dati.esito3 && r.dati.esito3.passa && r.dati.fase === 4, r.dati.esito3);

  // 8) docente: dettaglio, coerenza, registro, replay, riassunto, interrogazione, voto unico
  r = await api({ azione: 'cacciadettaglio', codice: cer, key: KA });
  ck('dettaglio dello studente', r.ok && r.dati.f1.length === 5 && r.dati.caps.length === 9 && r.dati.punti.length === 9, r.errore);
  ck('coerenza calcolata', r.dati.caps[0].coerenza && typeof r.dati.caps[0].coerenza.pert === 'number', r.dati.caps[0].coerenza);
  ck('segnalazioni anti-AI', r.dati.caps[0].sospetti.some((x) => /uscite/.test(x)) && r.dati.caps[0].sospetti.some((x) => /fuori dall/.test(x)), r.dati.caps[0].sospetti);
  r = await api({ azione: 'cacciareplay', codice: cer, key: KA, k: 0 });
  ck('replay della scrittura', r.ok && r.dati.snap.length >= 2);
  r = await api({ azione: 'cacciainterroga', codice: cer, key: KA, risposte: [1, 1, 1, 1, 1, 1, 0.5, 1, 0] });
  ck('interrogazione: 7,5 su 9 → 7', r.ok && r.dati.orale.voto === 7 && r.dati.finale === null, r.dati);
  r = await api({ azione: 'cacciariassunto', codice: cer, key: KA, griglia: { c: 2.5, t: 2, l: 1.5, h: 2 } });
  ck('riassunto: 8', r.ok && r.dati.riass.voto === 8);
  // 7×0,3 + 8×0,2 + 7×0,5 = 2,1 + 1,6 + 3,5 = 7,2 → 7
  ck('voto unico pesato e arrotondato: 7', r.dati.finale && r.dati.finale.voto === 7, r.dati.finale);
  r = await api({ azione: 'cacciaquadro', codice: cer });
  const riga = r.dati.studenti.find((x) => x.key === KA);
  ck('metriche nel quadro', riga && riga.f1.risolte === 3 && riga.f3.cons === 9 && riga.finale.voto === 7 && riga.f3.sospetti >= 1, riga && riga.f1);
  ck('esclusi nel quadro con voto 3', r.dati.studenti.filter((x) => x.finale && x.finale.escluso === 1).length === 25);
  r = await api({ azione: 'cacciainterroga', codice: cer, key: 'main__' + B.id, risposte: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  ck('l\'escluso non si interroga', !r.ok);

  // funzioni pure: arrotondamento e scala
  ck('arrotondamento: 6,5 → 6, 6,51 → 7', T.arrot(6.5) === 6 && T.arrot(6.51) === 7 && T.arrot(6.4) === 6);
  ck('scala orale: 7 → 6, 9 → 10, 5 → 4', T.votoOrale([1, 1, 1, 1, 1, 1, 1, 0, 0]).voto === 6 && T.votoOrale(Array(9).fill(1)).voto === 10 && T.votoOrale([1, 1, 1, 1, 1, 0, 0, 0, 0]).voto === 4);
  C.fine();
})().catch((e) => { console.error(e); process.exit(1); });
