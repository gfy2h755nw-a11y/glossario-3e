/**
 * Presentazione «Stato per studente»: un quadro della classe e poi una slide per ogni studente
 * (risposte date, mancanti, da correggere, in attesa, approvate, voto, quiz, privacy, accessi).
 * Generata sul server con pptxgenjs, con i dati del momento. Nessuna etichetta BES.
 */
const PptxGenJS = require('pptxgenjs');
const logica = require('./logica');
const ATT = require('./attivita');
const INT = require('./intestazione');

const TZ = 'Europe/Rome';
const K = { navy: '15212B', ink: '2B3A47', grey: '5B6976', line: 'DDE4EA', light: 'EEF2F5', red: 'EA3628', ok: '2E7D32', okbg: 'E3F1E4',
  warn: '9A4A00', warnbg: 'FCEBD9', info: '1F5FA8', infobg: 'E2ECF7', bad: 'B0304A', badbg: 'F8E1E6' };
const HF = 'Cambria', BF = 'Calibri';
const campo = (t, l, n) => t[n + '_' + l];
const num = (v) => v == null || isNaN(v) ? '–' : String(Math.round(v * 100) / 100).replace('.', ',');
const dataLunga = (ms) => new Intl.DateTimeFormat('it-IT', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
const dataBreve = (iso) => new Intl.DateTimeFormat('it-IT', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const ore = (min) => !min ? '0 min' : min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + (min % 60 ? (min % 60) + ' min' : '');
const elenco = (arr, max) => arr.length <= max ? arr.join(', ') : arr.slice(0, max).join(', ') + ' e altri ' + (arr.length - max);

/* conteggi per studente e lingua */
function datiStudente(stato, a, attivita, imp, now) {
  const v = logica.valuta(stato, a, now);
  const miei = stato.termini.filter((t) => t.alunno_id === a.id).sort((x, y) => String(x.termine_it).localeCompare(String(y.termine_it), 'it'));
  const lingua = (l) => {
    const st = (t) => campo(t, l, 'stato') || '';
    const risp = miei.filter((t) => campo(t, l, 'tent') > 0);
    const nome = (t) => (l === 'en' ? t.termine_en : t.termine_it) || t.termine_it;
    return {
      assegnati: miei.length,
      risposte: risp.length,
      mancano: miei.filter((t) => !(campo(t, l, 'tent') > 0)).map(nome),
      correggere: miei.filter((t) => st(t) === 'correggere').map(nome),
      attesa: miei.filter((t) => st(t) === 'inviata').length,
      approvate: miei.filter((t) => st(t) === 'approvata').length,
      errori: v[l] ? v[l].errate : 0
    };
  };
  const r = ATT.riepilogo(attivita[a.id], now, a.quiz);
  let statoTxt = 'In corso', col = K.info, bg = K.infobg;
  if (v.escluso) { statoTxt = 'Escluso'; col = K.bad; bg = K.badbg; }
  else if (v.riammesso) { statoTxt = 'Riammesso'; col = K.warn; bg = K.warnbg; }
  else if (miei.length && v.mancaIt === 0 && v.mancaEn === 0) { statoTxt = 'Ha risposto a tutto'; col = K.ok; bg = K.okbg; }
  const c = a.consenso;
  const privacy = c ? (c.si ? { t: 'Firmata', col: K.ok } : { t: 'Firmata: nega il consenso', col: K.warn }) : { t: 'Non firmata', col: K.bad };
  return { a, v, r, it: lingua('it'), en: lingua('en'), statoTxt, col, bg, privacy, scad: logica.scadenzaAlunno(imp, a) };
}

async function creaStatoStudenti(stato, attivita, now) {
  now = now || Date.now();
  attivita = attivita || {};
  const imp = logica.impostazioni(stato.config);
  const EN = imp.lingue.indexOf('en') >= 0;
  const CL = logica.nomeClassi(stato), CLS = CL.indexOf(' e ') > 0 ? 'Classi ' + CL : 'Classe ' + CL;
  const CFG = stato.config, TITOLO = INT.titolo(CFG);
  const righe = stato.alunni.slice().sort((x, y) => String(x.nome).localeCompare(String(y.nome), 'it')).map((a) => datiStudente(stato, a, attivita, imp, now));

  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_16x9';
  pres.theme = { headFontFace: HF, bodyFontFace: BF };
  pres.title = TITOLO + ' · ' + CLS + ' · stato per studente';
  pres.author = INT.docente(CFG);
  pres.company = 'IIS «E. Barsanti» · sede Salvetti · Massa (MS)';
  const logo = (x, y, s) => ({ image: { x, y, w: s, h: s, data: 'image/png;base64,' + require('./logo-scuola') } });
  const FOOT = TITOLO + ' · ' + CLS + ' · IIS «E. Barsanti» · sede Salvetti · Massa (MS) · dati al ' + dataLunga(now);
  pres.defineSlideMaster({
    title: 'Copertina', background: { color: K.navy },
    objects: [logo(0.6, 0.6, 0.75),
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 1.75, w: 8.8, h: 1.5, fontFace: HF, fontSize: 38, bold: true, color: 'FFFFFF', valign: 'bottom', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.6, y: 3.4, w: 8.8, h: 1.6, fontFace: BF, fontSize: 16, color: 'C9D3DB', valign: 'top', margin: 0 }, text: '' } }]
  });
  pres.defineSlideMaster({
    title: 'Contenuto', background: { color: 'FFFFFF' },
    objects: [logo(9.05, 0.3, 0.45),
      { text: { text: FOOT, options: { x: 0.5, y: 5.25, w: 8.2, h: 0.25, fontFace: BF, fontSize: 9, color: K.grey, margin: 0 } } }],
    slideNumber: { x: 9.0, y: 5.25, w: 0.5, h: 0.25, fontFace: BF, fontSize: 9, color: K.grey, align: 'right' }
  });
  const card = (s, x, y, w, h, fill, nome) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill || K.light }, line: { color: fill || K.light }, objectName: nome });

  /* 1. copertina */
  let s = pres.addSlide({ masterName: 'Copertina' });
  s.addText('A che punto siamo', { placeholder: 'title' });
  s.addText([
    { text: TITOLO + (EN ? ' bilingue' : '') + ' · ' + CLS + ' · a.s. ' + imp.edizione.as, options: { bold: true, color: 'FFFFFF', breakLine: true } },
    { text: 'Una slide per studente: risposte date, mancanti, da correggere, voto, quiz e privacy', options: { breakLine: true } },
    { text: 'IIS «E. Barsanti» · sede Salvetti · Massa (MS) · dati al ' + dataLunga(now), options: { fontSize: 13 } }
  ], { placeholder: 'body' });

  /* 2. quadro della classe (a pagine da 12 righe) */
  const H = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: K.navy }, align: 'center', valign: 'middle' } });
  const C = (t, o) => ({ text: String(t), options: Object.assign({ align: 'center', valign: 'middle' }, o || {}) });
  const intest = [H('Studente'), H('Risposte'), H('Mancano'), H('Da correggere'), H('In attesa'), H('Approvate'), H('Voto scritto'), H('Quiz'), H('Privacy')];
  const larg = [2.2, 0.85, 0.8, 0.95, 0.8, 0.9, 0.85, 0.85, 0.8];
  const PAG = 12, pagine = Math.max(1, Math.ceil(righe.length / PAG));
  for (let p = 0; p < pagine; p++) {
    s = pres.addSlide({ masterName: 'Contenuto' });
    s.addText('Il quadro della classe' + (pagine > 1 ? ' (' + (p + 1) + '/' + pagine + ')' : ''), { x: 0.5, y: 0.25, w: 8.3, h: 0.6, fontFace: HF, fontSize: 24, bold: true, color: K.navy, margin: 0 });
    const rows = [intest].concat(righe.slice(p * PAG, (p + 1) * PAG).map((x, i) => {
      const fill = { color: i % 2 ? 'F7F9FA' : 'FFFFFF' };
      const L = (n, ok) => C(n, { fill, bold: n > 0 && !ok, color: n > 0 ? (ok ? K.ok : K.bad) : K.grey });
      const risp = EN ? x.it.risposte + '+' + x.en.risposte : x.it.risposte;
      const tot = EN ? x.it.assegnati * 2 : x.it.assegnati;
      return [C(x.a.nome, { fill, align: 'left', bold: true, color: x.v.escluso ? K.bad : K.navy }),
        C(risp + '/' + tot, { fill }),
        L(x.it.mancano.length + (EN ? x.en.mancano.length : 0)),
        L(x.it.correggere.length + (EN ? x.en.correggere.length : 0)),
        C(x.it.attesa + (EN ? x.en.attesa : 0), { fill, color: K.ink }),
        L(x.it.approvate + (EN ? x.en.approvate : 0), true),
        C(x.v.escluso ? 'escluso' : num(x.v.voto), { fill, bold: true, color: x.v.escluso ? K.bad : K.navy }),
        C(x.v.quizStato === 'chiuso' ? 'da aprire' : x.v.quizStato || '–', { fill, color: x.v.quizStato === 'superato' ? K.ok : K.ink }),
        C(x.a.consenso ? (x.a.consenso.si ? 'sì' : 'nega') : 'no', { fill, bold: !x.a.consenso, color: x.privacy.col })];
    }));
    s.addTable(rows, { x: 0.5, y: 1.0, w: 9, colW: larg, fontFace: BF, fontSize: 10.5, color: K.ink, rowH: 0.3, border: { type: 'solid', pt: 0.5, color: K.line }, margin: 0.04, autoPage: false });
    if (EN) s.addText('Con l\'inglese i numeri sommano italiano e inglese (es. «12+8/40»: 12 risposte in italiano e 8 in inglese su 40).', { x: 0.5, y: 4.95, w: 8.3, h: 0.25, fontSize: 9, italic: true, color: K.grey, margin: 0 });
  }

  /* 3. una slide per studente */
  righe.forEach((x) => {
    s = pres.addSlide({ masterName: 'Contenuto' });
    s.addText(x.a.nome, { x: 0.5, y: 0.22, w: 6.0, h: 0.55, fontFace: HF, fontSize: 26, bold: true, color: K.navy, margin: 0, fit: 'shrink' });
    s.addText(logica.classeDi(x.a) + ' · ' + x.it.assegnati + ' termini assegnati' + (x.v.ereditati ? ' (di cui ' + x.v.ereditati + ' ricevuti da un compagno)' : '') + ' · scadenza ' + dataBreve(new Date(x.scad).toISOString()),
      { x: 0.5, y: 0.75, w: 8.3, h: 0.3, fontSize: 12, color: K.grey, margin: 0 });
    card(s, 6.6, 0.3, 2.25, 0.42, x.bg, 'Stato');
    s.addText(x.statoTxt, { x: 6.6, y: 0.3, w: 2.25, h: 0.42, fontSize: 13, bold: true, color: x.col, align: 'center', valign: 'middle', margin: 0 });

    // riquadri dei numeri, una riga per lingua
    const voci = (L) => [
      [L.risposte + '/' + L.assegnati, 'risposte date', K.navy, K.light],
      [String(L.mancano.length), 'mancano', L.mancano.length ? K.bad : K.ok, L.mancano.length ? K.badbg : K.okbg],
      [String(L.correggere.length), 'da correggere', L.correggere.length ? K.warn : K.ok, L.correggere.length ? K.warnbg : K.okbg],
      [String(L.attesa), 'in attesa di approvazione', K.info, K.infobg],
      [String(L.approvate), 'approvate', K.ok, K.okbg],
      [String(L.errori), 'errori (penalità)', L.errori ? K.bad : K.grey, K.light]
    ];
    const linee = EN ? [['Italiano', x.it], ['Inglese', x.en]] : [['', x.it]];
    const hC = EN ? 0.78 : 1.15, w6 = (9 - (EN ? 0.9 : 0) - 5 * 0.12) / 6;
    linee.forEach(([nomeL, L], j) => {
      const y = 1.2 + j * (hC + 0.12), x0 = 0.5 + (EN ? 0.9 : 0);
      if (EN) s.addText(nomeL, { x: 0.5, y, w: 0.85, h: hC, fontSize: 12, bold: true, color: K.navy, valign: 'middle', margin: 0 });
      voci(L).forEach((vv, i) => {
        const cx = x0 + i * (w6 + 0.12);
        card(s, cx, y, w6, hC, vv[3], nomeL + ' ' + vv[1]);
        s.addText(vv[0], { x: cx + 0.08, y: y + 0.06, w: w6 - 0.16, h: hC * 0.55, fontFace: HF, fontSize: EN ? 22 : 28, bold: true, color: vv[2], margin: 0, valign: 'middle', fit: 'shrink' });
        s.addText(vv[1], { x: cx + 0.08, y: y + hC * 0.58, w: w6 - 0.16, h: hC * 0.4, fontSize: 10, color: K.ink, margin: 0, valign: 'top' });
      });
    });

    // in basso: elenchi dei termini da sistemare | voto, quiz, privacy, accessi
    const y2 = EN ? 3.1 : 2.55, h2 = 5.1 - y2;
    card(s, 0.5, y2, 4.9, h2, 'FFFFFF', 'Termini da sistemare');
    s.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: y2, w: 4.9, h: h2, fill: { type: 'none' }, line: { color: K.line, width: 0.75 } });
    const testi = [];
    const lista = (tit, arr, col) => { if (!arr.length) return; testi.push({ text: tit, options: { bold: true, color: col, breakLine: true, fontSize: 11 } }); testi.push({ text: elenco(arr, 8), options: { breakLine: true, fontSize: 11, color: K.ink, paraSpaceAfter: 6 } }); };
    lista('Da correggere' + (EN ? ' (italiano)' : ''), x.it.correggere, K.warn);
    if (EN) lista('Da correggere (inglese)', x.en.correggere, K.warn);
    lista('Senza risposta' + (EN ? ' (italiano)' : ''), x.it.mancano, K.bad);
    if (EN) lista('Senza risposta (inglese)', x.en.mancano, K.bad);
    if (!testi.length) testi.push({ text: x.it.assegnati ? 'Nessun termine da correggere o senza risposta.' : 'Nessun termine assegnato.', options: { color: K.ok, bold: true, fontSize: 12 } });
    s.addText(testi, { x: 0.62, y: y2 + 0.08, w: 4.66, h: h2 - 0.16, valign: 'top', margin: 0, fit: 'shrink' });

    const r = x.r || {};
    const qz = x.v.quizStato;
    const info = [
      ['Voto scritto', x.v.escluso ? 'escluso (' + x.v.motivo + ')' : x.v.voto != null ? num(x.v.voto) + (x.v.manuale != null ? ' (inserito a mano)' : x.v.tetto ? ' (tetto ' + imp.tetto + ')' : '') : 'non ancora', x.v.escluso ? K.bad : K.navy],
      ['Quiz', qz === 'chiuso' ? 'non ancora aperto' : qz || '–', qz === 'superato' ? K.ok : qz === 'scaduto' ? K.bad : K.ink],
      ['Orale · finale', x.v.orale ? num(x.v.orale.voto) + ' · ' + (x.v.finale != null ? num(x.v.finale) : '–') : 'non ancora interrogato', x.v.orale ? K.navy : K.grey],
      ['Privacy', x.privacy.t, x.privacy.col],
      ['Ultimo accesso', r.ultimo ? dataBreve(r.ultimo) + (r.giorniDaUltimo >= 1 ? ' (' + r.giorniDaUltimo + ' g fa)' : '') : 'mai entrato', r.ultimo ? K.ink : K.bad],
      ['Tempo in app', ore(r.minuti || 0) + (r.accessi ? ' · ' + r.accessi + (r.accessi === 1 ? ' accesso' : ' accessi') : ''), K.ink]
    ];
    const xi = 5.55, wi = 3.95, hi = h2 / info.length;
    info.forEach((it, i) => {
      const yy = y2 + i * hi;
      if (i) s.addShape(pres.shapes.LINE, { x: xi, y: yy, w: wi, h: 0, line: { color: K.line, width: 0.5 } });
      s.addText(it[0], { x: xi, y: yy, w: 1.45, h: hi, fontSize: 11, color: K.grey, valign: 'middle', margin: 0 });
      s.addText(it[1], { x: xi + 1.45, y: yy, w: wi - 1.45, h: hi, fontSize: 12, bold: true, color: it[2], valign: 'middle', margin: 0, fit: 'shrink' });
    });
    s.addNotes(x.a.nome + ': ' + x.it.risposte + ' risposte su ' + x.it.assegnati + ', ' + x.it.mancano.length + ' mancanti, ' + x.it.correggere.length + ' da correggere, ' + x.it.attesa + ' in attesa, ' + x.it.approvate + ' approvate.');
  });

  const buf = await pres.write({ outputType: 'nodebuffer' });
  // niente voci-cartella nello zip (danno problemi con OneDrive/SharePoint)
  const JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] }));
  const zip = await JSZip.loadAsync(buf);
  Object.keys(zip.files).forEach((k) => { if (zip.files[k].dir) delete zip.files[k]; });
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

module.exports = { creaStatoStudenti };
