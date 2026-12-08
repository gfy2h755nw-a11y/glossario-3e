/**
 * «Storia dell'attività»: tutto il percorso delle classi in un documento (PDF da stampare) e in una presentazione (.pptx).
 * Cronologia, numeri dello scritto, quiz, preparazione, orale, voti finali e termini che si presumono acquisiti.
 * Gli stessi dati per i due formati. Nessuna etichetta BES.
 *
 * Termini presunti acquisiti (per studente, senza doppioni):
 *  - i suoi termini dello scritto con la definizione approvata;
 *  - i termini indovinati nel quiz;
 *  - i termini «pronti» nella preparazione (almeno il 65% di probabilità stimata di saperli);
 *  - i termini a cui ha risposto bene all'orale.
 */
const logica = require('./logica');
const ATT = require('./attivita');
const OR = require('./orale');
const AL = require('./allenamento');
const CAT = require('./catalogo');
const INT = require('./intestazione');

const TZ = 'Europe/Rome', SCUOLA = 'IIS «E. Barsanti» · sede Salvetti · Massa (MS)';
const giorno = (iso) => iso ? new Intl.DateTimeFormat('it-IT', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)) : '—';
const giornoOra = (iso) => iso ? new Intl.DateTimeFormat('it-IT', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '—';
const num = (v, d) => v == null || isNaN(v) ? '—' : String(Math.round(v * Math.pow(10, d == null ? 1 : d)) / Math.pow(10, d == null ? 1 : d)).replace('.', ',');
const ore = (m) => !m ? '0 min' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
const media = (a) => { const v = a.filter((x) => x != null && !isNaN(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const perc = (a, b) => b ? Math.round(a / b * 100) : 0;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LIV = AL.LIVELLI;

/* ---------- i dati ---------- */
function datiStoria(stato, attivita, now) {
  now = now || Date.now(); attivita = attivita || {};
  const cfg = stato.config, imp = logica.impostazioni(cfg);
  return CAT.con(cfg, () => {
    const cat = CAT.materializza(cfg).cat, totCat = Object.keys(cat).reduce((s, a) => s + cat[a].filter((x) => x && x[0]).length, 0);
    const nome = (k) => { const [a, i] = String(k).split('-'); return ((cat[a] || [])[i] || [])[0] || k; };
    const studenti = stato.alunni.slice().sort((x, y) => String(x.nome).localeCompare(String(y.nome), 'it')).map((a) => {
      const v = logica.valuta(stato, a, now), classe = logica.classeDi(a);
      const miei = stato.termini.filter((t) => t.alunno_id === a.id);
      const chiave = (t) => t.area + '-' + logica.indiceTermine(t);
      const risp = miei.filter((t) => t.tent_it > 0);
      const primo = miei.filter((t) => t.primo_ok_it === true).length;
      const approvate = miei.filter((t) => t.stato_it === 'approvata');
      const corrette = approvate.filter((t) => t.primo_ok_it === false).length;
      const rq = OR.riepilogoQuiz(a.quiz, OR.cfgQuiz(cfg, classe, null, a));
      const r = ATT.riepilogo(attivita[a.id], now, a.quiz);
      const z = a.allena ? AL.riepilogo(a.allena, now, cfg) : null;
      // termini presunti acquisiti
      const acq = { scritto: new Set(approvate.map(chiave)), quiz: new Set(Object.keys((a.quiz && a.quiz.ok) || {})), allena: new Set(), orale: new Set() };
      if (a.allena && a.allena.f) Object.keys(a.allena.f).forEach((k) => { if (AL.pTermine(a.allena.f[k], now) >= AL.PRONTO) acq.allena.add(k); });
      ((a.orale && a.orale.termini) || []).forEach((t) => { if (t.e === 1) acq.orale.add(t.a + '-' + t.k); });
      const tutti = new Set([...acq.scritto, ...acq.quiz, ...acq.allena, ...acq.orale]);
      return {
        id: a.id, nome: a.nome, classe, escluso: !!v.escluso, riammesso: !!v.riammesso,
        scritto: { assegnati: miei.length, risposte: risp.length, primo, errori: miei.reduce((n, t) => n + ((t.storia_it || []).filter((h) => !h.ok).length || ((t.scartate_it || []).length) || 0), 0) || (v.it ? v.it.errate : 0), corrette, approvate: approvate.length, voto: v.voto, ereditati: v.ereditati || 0 },
        quiz: { stato: rq.stato, indovinati: rq.indovinati, soglia: rq.soglia, risposte: rq.risposte, corrette: rq.corrette, minuti: Math.round((rq.ms || 0) / 60000), superata: rq.superata, sessioni: rq.sessioni },
        allena: z ? { prob: z.stima.prob, livello: z.stima.livello, pronti: z.stima.pronti, pool: z.stima.pool, prove: z.prove, giuste: z.giuste, sim: z.sim.length, simMax: z.sim.length ? Math.max.apply(null, z.sim.map((x) => x.punti / (x.n || 10) * 10)) : null, difficili: z.difficili } : null,
        orale: v.orale ? { voto: v.orale.voto, punti: v.orale.punti, data: v.orale.data } : null,
        finale: v.finale,
        tempo: { totale: r.minuti || 0, quiz: r.minutiQuiz || 0, allena: r.minutiAllena || 0, pubblica: r.minutiPubblica || 0, giorni: r.giorni || 0, primo: r.primo || null, ultimo: r.ultimo || null },
        acquisiti: { scritto: acq.scritto.size, quiz: acq.quiz.size, allena: acq.allena.size, orale: acq.orale.size, totale: tutti.size, su: totCat, chiavi: tutti },
        sbagliati: miei.filter((t) => (t.storia_it || []).some((h) => !h.ok)).map((t) => t.termine_it)
      };
    });
    const classi = logica.nomeClassi(stato).split(/,\s*| e /).filter(Boolean);
    const perClasse = classi.map((c) => {
      const S = studenti.filter((x) => x.classe === c), att = S.filter((x) => !x.escluso);
      const ic = logica.impClasse(imp, c), q = (cfg.quiz || {});
      const orali = S.map((x) => x.orale && x.orale.data).filter(Boolean).sort();
      const fasce = (vals) => { const f = { 'sotto 6': 0, '6 – 6,5': 0, '7 – 7,5': 0, '8 – 8,5': 0, '9 – 10': 0 }; vals.filter((x) => x != null).forEach((x) => { f[x < 6 ? 'sotto 6' : x < 7 ? '6 – 6,5' : x < 8 ? '7 – 7,5' : x < 9 ? '8 – 8,5' : '9 – 10']++; }); return f; };
      // termini più sbagliati della classe (scritto) e più difficili nella preparazione
      const conta = (arr) => { const m = {}; arr.forEach((t) => { m[t] = (m[t] || 0) + 1; }); return Object.keys(m).sort((x, y) => m[y] - m[x] || x.localeCompare(y, 'it')).slice(0, 8).map((t) => ({ t, n: m[t] })); };
      const somma = (f) => S.reduce((s, x) => s + (f(x) || 0), 0);
      return {
        classe: c, n: S.length, esclusi: S.filter((x) => x.escluso).length, riammessi: S.filter((x) => x.riammesso).length,
        cronologia: [
          ['Partenza dello scritto', giornoOra(ic.partenza)],
          ['Scadenza dello scritto', giornoOra(ic.scadenzaIt)],
          ['Apertura del quiz', (q.partenze || {})[c] ? giornoOra(q.partenze[c]) : (q.scadenze || {})[c] ? 'subito, con la scadenza' : '—'],
          ['Chiusura del quiz', giornoOra((q.scadenze || {})[c])],
          ['Preparazione all\'interrogazione', cfg.allenamento && cfg.allenamento.dal ? 'aperto dal ' + giorno(cfg.allenamento.dal) + (cfg.allenamento.aperto ? ' (ancora aperto)' : '') : 'non aperto'],
          ['Interrogazioni', orali.length ? (orali.length === 1 ? giorno(orali[0]) : 'dal ' + giorno(orali[0]) + ' al ' + giorno(orali[orali.length - 1])) + ' · ' + orali.length + (orali.length === 1 ? ' studente' : ' studenti') : 'non ancora iniziate']
        ],
        scritto: { assegnati: somma((x) => x.scritto.assegnati), risposte: somma((x) => x.scritto.risposte), primo: somma((x) => x.scritto.primo), errori: somma((x) => x.scritto.errori), corrette: somma((x) => x.scritto.corrette), approvate: somma((x) => x.scritto.approvate), voto: media(att.map((x) => x.scritto.voto)), fasce: fasce(att.map((x) => x.scritto.voto)) },
        quiz: { superati: S.filter((x) => x.quiz.stato === 'superato').length, inCorso: S.filter((x) => x.quiz.stato === 'in corso').length, mai: S.filter((x) => x.quiz.stato === 'non iniziato' || x.quiz.stato === 'scaduto' && !x.quiz.sessioni).length, risposte: somma((x) => x.quiz.risposte), corrette: somma((x) => x.quiz.corrette), minuti: media(S.filter((x) => x.quiz.superata).map((x) => x.quiz.minuti)) },
        allena: { con: S.filter((x) => x.allena).length, minuti: somma((x) => x.tempo.allena), prob: media(S.filter((x) => x.allena).map((x) => x.allena.prob)), livelli: LIV.map((l, i) => S.filter((x) => x.allena && x.allena.livello === i).length), sim: somma((x) => x.allena && x.allena.sim) },
        orale: { fatti: S.filter((x) => x.orale).length, superati: S.filter((x) => x.orale && x.orale.punti >= 6).length, voto: media(S.filter((x) => x.orale).map((x) => x.orale.voto)), fasce: fasce(S.map((x) => x.orale && x.orale.voto)) },
        finale: { n: S.filter((x) => x.finale != null).length, voto: media(S.map((x) => x.finale)), fasce: fasce(S.map((x) => x.finale)), migliori: S.filter((x) => x.finale != null).sort((x, y) => y.finale - x.finale).slice(0, 3).map((x) => x.nome) },
        tempo: { totale: somma((x) => x.tempo.totale), medio: media(S.map((x) => x.tempo.totale)) },
        acquisiti: { medio: media(S.map((x) => x.acquisiti.totale)), su: totCat, classe: new Set(S.reduce((a, x) => a.concat([...x.acquisiti.chiavi]), [])).size },
        sbagliati: conta(S.reduce((a, x) => a.concat(x.sbagliati), [])),
        difficili: conta(S.reduce((a, x) => a.concat(x.allena ? x.allena.difficili.map((d) => d.t) : []), [])),
        studenti: S
      };
    });
    return { titolo: INT.titolo(cfg), docente: INT.docente(cfg), as: imp.edizione.as, classi, perClasse, totCat, now, nomeTermine: nome };
  });
}

/* ---------- PDF (pagine HTML A4 da stampare) ---------- */
function htmlStoria(D) {
  const logo = 'data:image/png;base64,' + require('./logo-scuola');
  const CL = D.classi.length > 1 ? 'Classi ' + D.classi.join(' e ') : 'Classe ' + D.classi[0];
  let pag = 0;
  const pagina = (titolo, corpo) => '<section class="pg"><header><img src="' + logo + '" alt=""><div><b>' + esc(SCUOLA) + '</b><span>' + esc(D.titolo) + ' · ' + esc(CL) + ' · a.s. ' + esc(D.as) + '</span></div></header><h2>' + titolo + '</h2>' + corpo + '<footer>Storia dell\'attività · dati al ' + esc(giornoOra(new Date(D.now).toISOString())) + '<span>' + (++pag) + '</span></footer></section>';
  const tab = (head, rows, cls) => '<table class="' + (cls || '') + '"><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  const kpi = (arr) => '<div class="kpi">' + arr.map((k) => '<div><b>' + k[0] + '</b><span>' + k[1] + '</span></div>').join('') + '</div>';
  const fasce = (f) => '<div class="fasce">' + Object.keys(f).map((k) => { const mx = Math.max(1, ...Object.values(f)); return '<div><i style="height:' + Math.round(f[k] / mx * 100) + '%"></i><b>' + f[k] + '</b><span>' + k + '</span></div>'; }).join('') + '</div>';
  const P = D.perClasse, tot = (f) => P.reduce((s, c) => s + (f(c) || 0), 0), studentiTot = tot((c) => c.n);
  let h = '';
  // copertina
  h += '<section class="pg cop"><img src="' + logo + '" alt="" class="cl"><div class="ct"><div class="k">' + esc(SCUOLA) + '</div><h1>Storia dell\'attività</h1><p class="st">' + esc(D.titolo) + ' · ' + esc(CL) + ' · a.s. ' + esc(D.as) + '</p><p class="dc">' + esc(D.docente) + '</p></div>' +
    kpi([[studentiTot, 'studenti'], [tot((c) => c.scritto.approvate), 'definizioni approvate'], [tot((c) => c.quiz.superati), 'quiz superati'], [tot((c) => c.orale.fatti), 'interrogati'], [tot((c) => c.finale.n), 'voti finali'], [ore(tot((c) => c.tempo.totale)), 'tempo in app in tutto']]) +
    '<p class="nota">Dati al ' + esc(giornoOra(new Date(D.now).toISOString())) + '. Termini presunti acquisiti: i propri dello scritto approvati, gli indovinati nel quiz, i «pronti» nella preparazione e quelli giusti all\'orale, contati una volta sola.</p></section>';
  // confronto tra le classi
  if (P.length > 1) h += pagina('Le classi a confronto', tab(['', ...P.map((c) => c.classe)], [
    ['Studenti', ...P.map((c) => c.n + (c.esclusi ? ' <small>(' + c.esclusi + ' esclusi)</small>' : ''))],
    ['Risposte nello scritto', ...P.map((c) => c.scritto.risposte + ' su ' + c.scritto.assegnati)],
    ['Giuste al primo colpo', ...P.map((c) => perc(c.scritto.primo, c.scritto.risposte) + '%')],
    ['Voto medio dello scritto', ...P.map((c) => num(c.scritto.voto))],
    ['Quiz superati', ...P.map((c) => c.quiz.superati + ' su ' + c.n)],
    ['Si sono preparati per l\'orale', ...P.map((c) => c.allena.con + ' · ' + ore(c.allena.minuti))],
    ['Interrogati · superato l\'orale', ...P.map((c) => c.orale.fatti + ' · ' + c.orale.superati)],
    ['Voto medio dell\'orale', ...P.map((c) => num(c.orale.voto))],
    ['Voto finale medio', ...P.map((c) => num(c.finale.voto) + ' <small>(' + c.finale.n + ' voti)</small>')],
    ['Termini acquisiti in media per studente', ...P.map((c) => num(c.acquisiti.medio, 0) + ' su ' + c.acquisiti.su)],
    ['Tempo in app in media per studente', ...P.map((c) => ore(Math.round(c.tempo.medio || 0)))]
  ], 'conf'));
  P.forEach((c) => {
    h += pagina('Classe ' + esc(c.classe) + ' · la cronologia e i numeri',
      tab(['Fase', 'Quando'], c.cronologia) +
      '<h3>Scritto</h3>' + kpi([[c.scritto.risposte + '/' + c.scritto.assegnati, 'risposte date'], [perc(c.scritto.primo, c.scritto.risposte) + '%', 'giuste al primo colpo'], [c.scritto.errori, 'risposte sbagliate'], [c.scritto.corrette, 'corrette dopo l\'errore'], [c.scritto.approvate, 'definizioni approvate'], [num(c.scritto.voto), 'voto medio']]) +
      '<h3>Quiz</h3>' + kpi([[c.quiz.superati + '/' + c.n, 'superato'], [c.quiz.inCorso, 'in corso'], [c.quiz.mai, 'mai iniziato'], [c.quiz.risposte, 'risposte'], [perc(c.quiz.corrette, c.quiz.risposte) + '%', 'risposte giuste'], [c.quiz.minuti != null ? ore(Math.round(c.quiz.minuti)) : '—', 'tempo medio per superarlo']]) +
      '<h3>Preparazione all\'interrogazione</h3>' + kpi([[c.allena.con + '/' + c.n, 'si sono preparati'], [ore(c.allena.minuti), 'minuti giocati'], [c.allena.prob != null ? Math.round(c.allena.prob) + '%' : '—', 'probabilità media'], [c.allena.sim, 'simulazioni'], ...LIV.slice(2).map((l, i) => [c.allena.livelli[i + 2], 'a livello ' + l])]));
    h += pagina('Classe ' + esc(c.classe) + ' · i traguardi',
      '<div class="g3"><div><h3>Voti dello scritto</h3>' + fasce(c.scritto.fasce) + '<p class="m">media ' + num(c.scritto.voto) + '</p></div><div><h3>Voti dell\'orale</h3>' + fasce(c.orale.fasce) + '<p class="m">' + c.orale.fatti + ' interrogati · ' + c.orale.superati + ' hanno superato · media ' + num(c.orale.voto) + '</p></div><div><h3>Voti finali</h3>' + fasce(c.finale.fasce) + '<p class="m">' + c.finale.n + ' voti · media ' + num(c.finale.voto) + '</p></div></div>' +
      '<h3>Termini acquisiti</h3>' + kpi([[num(c.acquisiti.medio, 0), 'in media per studente'], [perc(c.acquisiti.medio || 0, c.acquisiti.su) + '%', 'del glossario, in media'], [c.acquisiti.classe + '/' + c.acquisiti.su, 'termini acquisiti da almeno uno']]) +
      '<div class="g2"><div><h3>Più sbagliati nello scritto</h3><p class="tl">' + (c.sbagliati.length ? c.sbagliati.map((x) => esc(x.t) + ' <small>(' + x.n + ')</small>').join(' · ') : '—') + '</p></div><div><h3>Più difficili nella preparazione</h3><p class="tl">' + (c.difficili.length ? c.difficili.map((x) => esc(x.t) + ' <small>(' + x.n + ')</small>').join(' · ') : '—') + '</p></div></div>' +
      (c.finale.migliori.length ? '<p class="m">Voti finali più alti: ' + c.finale.migliori.map(esc).join(', ') + '.</p>' : ''));
    // tabella studenti (a pagine da 18)
    for (let i = 0; i < c.studenti.length; i += 18) {
      const righe = c.studenti.slice(i, i + 18).map((x) => [
        '<b>' + esc(x.nome) + '</b>' + (x.escluso ? ' <small class="no">escluso</small>' : ''),
        x.scritto.risposte + '/' + x.scritto.assegnati + ' · ' + x.scritto.approvate + ' appr.',
        x.escluso ? '—' : num(x.scritto.voto),
        x.quiz.stato === 'superato' ? '<span class="ok">superato</span>' : esc(x.quiz.stato) + (x.quiz.indovinati ? ' ' + x.quiz.indovinati + '/' + x.quiz.soglia : ''),
        x.allena ? LIV[x.allena.livello] + ' · ' + x.allena.prob + '% · ' + ore(x.tempo.allena) : '—',
        x.orale ? num(x.orale.voto) + ' <small>(' + num(x.orale.punti) + ' p.)</small>' : '—',
        x.finale != null ? '<b>' + num(x.finale) + '</b>' : '—',
        '<b>' + x.acquisiti.totale + '</b> <small>(' + perc(x.acquisiti.totale, x.acquisiti.su) + '%)</small>',
        ore(x.tempo.totale)]);
      h += pagina('Classe ' + esc(c.classe) + ' · studente per studente' + (c.studenti.length > 18 ? ' (' + (i / 18 + 1) + ')' : ''), tab(['Studente', 'Scritto', 'Voto scritto', 'Quiz', 'Preparazione', 'Orale', 'Finale', 'Termini acquisiti', 'Tempo'], righe, 'st'));
    }
    for (let i = 0; i < c.studenti.length; i += 18) {
      const righe = c.studenti.slice(i, i + 18).map((x) => ['<b>' + esc(x.nome) + '</b>', x.acquisiti.scritto, x.acquisiti.quiz, x.acquisiti.allena, x.acquisiti.orale, '<b>' + x.acquisiti.totale + '</b> su ' + x.acquisiti.su,
        '<div class="bar"><i style="width:' + perc(x.acquisiti.totale, x.acquisiti.su) + '%"></i></div>']);
      h += pagina('Classe ' + esc(c.classe) + ' · termini presunti acquisiti' + (c.studenti.length > 18 ? ' (' + (i / 18 + 1) + ')' : ''), tab(['Studente', 'Scritto (approvati)', 'Quiz (indovinati)', 'Preparazione (pronti)', 'Orale (giusti)', 'Totale senza doppioni', ''], righe, 'acq') +
        '<p class="m">Uno stesso termine può comparire in più colonne: il totale lo conta una volta sola. «Pronti» nella preparazione: almeno il 65% di probabilità stimata di saperlo, in base alle risposte giuste e al tempo dall\'ultimo ripasso.</p>');
    }
  });
  const css = '@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:"Atkinson Hyperlegible",Arial,sans-serif;color:#15212B;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.pg{width:210mm;min-height:297mm;padding:12mm 14mm 16mm;position:relative;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto}' +
    'header{display:flex;gap:4mm;align-items:center;border-bottom:1pt solid #15212B;padding-bottom:2.5mm;margin-bottom:5mm}header img{width:12mm;height:12mm}header b{display:block;font:700 11pt Archivo,Arial,sans-serif}header span{font-size:8.5pt;color:#5B6976}' +
    'h2{font:700 17pt Archivo,Arial,sans-serif;margin:0 0 4mm}h3{font:700 11pt Archivo,Arial,sans-serif;margin:5mm 0 2mm;color:#1F5FA8}' +
    'table{width:100%;border-collapse:collapse;font-size:9pt}th{background:#15212B;color:#fff;text-align:left;padding:1.8mm 2mm;font-weight:600}td{padding:1.6mm 2mm;border-bottom:.5pt solid #DDE4EA;vertical-align:top}tr:nth-child(even) td{background:#F7F9FA}' +
    'table.conf td:first-child{font-weight:600;width:45%}table.st{font-size:8.3pt}small{color:#5B6976}.ok{color:#2E7D32;font-weight:600}.no{color:#B0304A}' +
    '.kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5mm}.kpi div{background:#EEF2F5;border-radius:2mm;padding:2.5mm 3mm}.kpi b{display:block;font:700 15pt Archivo,Arial,sans-serif}.kpi span{font-size:8.5pt;color:#5B6976}' +
    '.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}.g2{display:grid;grid-template-columns:1fr 1fr;gap:5mm}' +
    '.fasce{display:flex;gap:1.5mm;align-items:flex-end;height:34mm}.fasce div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.fasce i{display:block;width:100%;background:#1F5FA8;border-radius:1mm 1mm 0 0;min-height:.6mm}.fasce b{font-size:9pt;margin-top:1mm}.fasce span{font-size:7pt;color:#5B6976;text-align:center}' +
    '.m{font-size:8.5pt;color:#5B6976;margin:2mm 0 0}.tl{font-size:9pt;line-height:1.55;margin:0}.bar{height:3mm;background:#E1E6EB;border-radius:1.5mm;overflow:hidden;min-width:25mm}.bar i{display:block;height:100%;background:#2E7D32}' +
    'footer{position:absolute;left:14mm;right:14mm;bottom:7mm;display:flex;justify-content:space-between;font-size:8pt;color:#5B6976;border-top:.5pt solid #DDE4EA;padding-top:2mm}' +
    '.cop{background:#15212B;color:#fff;display:flex;flex-direction:column;justify-content:center;gap:8mm}.cop .cl{width:24mm;height:24mm;background:#fff;border-radius:3mm;padding:2mm}.cop .k{font-size:10pt;letter-spacing:.6mm;text-transform:uppercase;color:#9FB0BF}.cop h1{font:700 34pt Archivo,Arial,sans-serif;margin:2mm 0}.cop .st{font-size:13pt;margin:0;color:#C9D3DB}.cop .dc{font-size:11pt;margin:2mm 0 0;color:#9FB0BF}.cop .kpi div{background:#22313E}.cop .kpi b{color:#fff}.cop .kpi span{color:#C9D3DB}.cop .nota{font-size:9pt;color:#9FB0BF;line-height:1.5}';
  return { html: '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Storia dell\'attività · ' + esc(CL) + '</title><style>' + css + '</style></head><body>' + h + '</body></html>', pagine: pag + 1 };
}

/* ---------- presentazione (.pptx) ---------- */
async function pptxStoria(D) {
  const PptxGenJS = require('pptxgenjs');
  const K = { navy: '15212B', ink: '2B3A47', grey: '5B6976', line: 'DDE4EA', light: 'EEF2F5', blu: '1F5FA8', ok: '2E7D32' }, HF = 'Cambria', BF = 'Calibri';
  const CL = D.classi.length > 1 ? 'Classi ' + D.classi.join(' e ') : 'Classe ' + D.classi[0];
  const pres = new PptxGenJS(); pres.layout = 'LAYOUT_16x9'; pres.title = 'Storia dell\'attività · ' + CL; pres.author = D.docente; pres.company = SCUOLA;
  const logo = (x, y, s) => ({ image: { x, y, w: s, h: s, data: 'image/png;base64,' + require('./logo-scuola') } });
  pres.defineSlideMaster({ title: 'C', background: { color: 'FFFFFF' }, objects: [logo(9.05, 0.3, 0.45), { text: { text: D.titolo + ' · ' + CL + ' · ' + SCUOLA + ' · dati al ' + giornoOra(new Date(D.now).toISOString()), options: { x: 0.5, y: 5.25, w: 8.2, h: 0.25, fontFace: BF, fontSize: 9, color: K.grey, margin: 0 } } }], slideNumber: { x: 9.0, y: 5.25, w: 0.5, h: 0.25, fontFace: BF, fontSize: 9, color: K.grey, align: 'right' } });
  const titolo = (s, t) => s.addText(t, { x: 0.5, y: 0.25, w: 8.3, h: 0.6, fontFace: HF, fontSize: 24, bold: true, color: K.navy, margin: 0 });
  const kpi = (s, arr, y, cols) => { cols = cols || 3; const w = (9 - (cols - 1) * 0.15) / cols; arr.forEach((k, i) => { const x = 0.5 + (i % cols) * (w + 0.15), yy = y + Math.floor(i / cols) * 0.95; s.addText([{ text: String(k[0]), options: { fontFace: HF, fontSize: 22, bold: true, color: K.navy, breakLine: true } }, { text: k[1], options: { fontFace: BF, fontSize: 11, color: K.grey } }], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.08, x, y: yy, w, h: 0.82, fill: { color: K.light }, line: { color: K.light }, margin: 8, valign: 'middle' }); }); };
  const H = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: K.navy } } });
  const tab = (s, head, rows, y, colW, fs) => s.addTable([head.map(H)].concat(rows.map((r, i) => r.map((c) => ({ text: String(c), options: { fill: { color: i % 2 ? 'F7F9FA' : 'FFFFFF' } } })))), { x: 0.5, y: y || 1.0, w: 9, colW, fontFace: BF, fontSize: fs || 10.5, color: K.ink, border: { type: 'solid', pt: 0.5, color: K.line }, margin: 0.05, autoPage: false });
  const P = D.perClasse, tot = (f) => P.reduce((x, c) => x + (f(c) || 0), 0);
  let s = pres.addSlide(); s.background = { color: K.navy }; s.addImage({ x: 0.6, y: 0.6, w: 0.8, h: 0.8, data: 'image/png;base64,' + require('./logo-scuola') });
  s.addText('Storia dell\'attività', { x: 0.6, y: 1.7, w: 8.8, h: 1.0, fontFace: HF, fontSize: 40, bold: true, color: 'FFFFFF', margin: 0 });
  s.addText([{ text: D.titolo + ' · ' + CL + ' · a.s. ' + D.as, options: { bold: true, color: 'FFFFFF', breakLine: true } }, { text: D.docente, options: { breakLine: true } }, { text: SCUOLA + ' · dati al ' + giornoOra(new Date(D.now).toISOString()), options: { fontSize: 13 } }], { x: 0.6, y: 2.8, w: 8.8, h: 1.4, fontFace: BF, fontSize: 16, color: 'C9D3DB', margin: 0, valign: 'top' });
  s = pres.addSlide({ masterName: 'C' }); titolo(s, 'In sintesi');
  kpi(s, [[tot((c) => c.n), 'studenti'], [tot((c) => c.scritto.approvate), 'definizioni approvate'], [tot((c) => c.quiz.superati), 'quiz superati'], [tot((c) => c.orale.fatti), 'interrogati'], [tot((c) => c.finale.n), 'voti finali'], [ore(tot((c) => c.tempo.totale)), 'tempo in app in tutto']], 1.1);
  s.addText('Termini presunti acquisiti: i propri dello scritto approvati, gli indovinati nel quiz, i «pronti» nella preparazione e quelli giusti all\'orale, contati una volta sola.', { x: 0.5, y: 3.15, w: 9, h: 0.5, fontFace: BF, fontSize: 11, italic: true, color: K.grey, margin: 0 });
  if (P.length > 1) { s = pres.addSlide({ masterName: 'C' }); titolo(s, 'Le classi a confronto');
    tab(s, ['', ...P.map((c) => c.classe)], [['Studenti', ...P.map((c) => c.n)], ['Risposte nello scritto', ...P.map((c) => c.scritto.risposte + ' su ' + c.scritto.assegnati)], ['Giuste al primo colpo', ...P.map((c) => perc(c.scritto.primo, c.scritto.risposte) + '%')], ['Voto medio dello scritto', ...P.map((c) => num(c.scritto.voto))], ['Quiz superati', ...P.map((c) => c.quiz.superati + ' su ' + c.n)], ['Preparati per l\'interrogazione', ...P.map((c) => c.allena.con + ' · ' + ore(c.allena.minuti))], ['Interrogati · superato', ...P.map((c) => c.orale.fatti + ' · ' + c.orale.superati)], ['Voto finale medio', ...P.map((c) => num(c.finale.voto))], ['Termini acquisiti in media', ...P.map((c) => num(c.acquisiti.medio, 0) + ' su ' + c.acquisiti.su)]], 1.0, [3.4].concat(P.map(() => 5.6 / P.length)), 11); }
  P.forEach((c) => {
    s = pres.addSlide({ masterName: 'C' }); titolo(s, 'Classe ' + c.classe + ' · la cronologia');
    tab(s, ['Fase', 'Quando'], c.cronologia, 1.0, [3, 6], 12);
    s = pres.addSlide({ masterName: 'C' }); titolo(s, 'Classe ' + c.classe + ' · scritto e quiz');
    kpi(s, [[c.scritto.risposte + '/' + c.scritto.assegnati, 'risposte date nello scritto'], [perc(c.scritto.primo, c.scritto.risposte) + '%', 'giuste al primo colpo'], [num(c.scritto.voto), 'voto medio dello scritto'], [c.quiz.superati + '/' + c.n, 'quiz superato'], [perc(c.quiz.corrette, c.quiz.risposte) + '%', 'risposte giuste nel quiz'], [c.quiz.minuti != null ? ore(Math.round(c.quiz.minuti)) : '—', 'tempo medio per superarlo']], 1.1);
    s.addText('Più sbagliati nello scritto: ' + (c.sbagliati.map((x) => x.t + ' (' + x.n + ')').join(' · ') || '—'), { x: 0.5, y: 3.15, w: 9, h: 0.8, fontFace: BF, fontSize: 11, color: K.ink, margin: 0, valign: 'top' });
    s = pres.addSlide({ masterName: 'C' }); titolo(s, 'Classe ' + c.classe + ' · preparazione, orale e voti finali');
    kpi(s, [[c.allena.con + '/' + c.n, 'si sono preparati'], [ore(c.allena.minuti), 'minuti giocati'], [c.allena.prob != null ? Math.round(c.allena.prob) + '%' : '—', 'probabilità media all\'orale'], [c.orale.fatti + ' · ' + c.orale.superati, 'interrogati · hanno superato'], [num(c.orale.voto), 'voto medio dell\'orale'], [num(c.finale.voto) + ' (' + c.finale.n + ')', 'voto finale medio']], 1.1);
    const f = c.finale.n ? c.finale.fasce : c.scritto.fasce;
    s.addChart(pres.charts.BAR, [{ name: c.finale.n ? 'Voti finali' : 'Voti dello scritto', labels: Object.keys(f), values: Object.values(f) }], { x: 0.5, y: 3.1, w: 5.2, h: 2.0, barDir: 'col', chartColors: [K.blu], showValue: true, dataLabelFontSize: 10, catAxisLabelFontSize: 10, valAxisHidden: true, valGridLine: { style: 'none' }, showTitle: true, title: c.finale.n ? 'Voti finali' : 'Voti dello scritto', titleFontSize: 12 });
    s.addText('Livelli della preparazione: ' + LIV.map((l, i) => l + ' ' + c.allena.livelli[i]).join(' · ') + '\n\nPiù difficili nella preparazione: ' + (c.difficili.map((x) => x.t).join(', ') || '—'), { x: 5.9, y: 3.15, w: 3.6, h: 1.9, fontFace: BF, fontSize: 10.5, color: K.ink, margin: 0, valign: 'top' });
    for (let i = 0; i < c.studenti.length; i += 12) {
      s = pres.addSlide({ masterName: 'C' }); titolo(s, 'Classe ' + c.classe + ' · studente per studente' + (c.studenti.length > 12 ? ' (' + (i / 12 + 1) + ')' : ''));
      tab(s, ['Studente', 'Voto scritto', 'Quiz', 'Preparazione', 'Orale', 'Finale', 'Termini acquisiti', 'Tempo'], c.studenti.slice(i, i + 12).map((x) => [x.nome + (x.escluso ? ' (escluso)' : ''), x.escluso ? '—' : num(x.scritto.voto), x.quiz.stato, x.allena ? LIV[x.allena.livello] + ' · ' + x.allena.prob + '%' : '—', x.orale ? num(x.orale.voto) : '—', x.finale != null ? num(x.finale) : '—', x.acquisiti.totale + ' (' + perc(x.acquisiti.totale, x.acquisiti.su) + '%)', ore(x.tempo.totale)]), 0.95, [2.1, 0.85, 0.95, 1.4, 0.7, 0.7, 1.3, 1.0], 10);
    }
  });
  return pres.write({ outputType: 'nodebuffer' });
}

module.exports = { datiStoria, htmlStoria, pptxStoria };
