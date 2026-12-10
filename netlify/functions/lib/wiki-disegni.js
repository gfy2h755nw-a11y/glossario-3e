/**
 * Disegni semplici per il riquadro delle voci della wiki (10/12/2026).
 * Ogni voce sceglie un modello ({ tipo, evid }): la parte «evid» è messa in risalto, il resto resta in tinta tenue.
 * Solo SVG generato qui (nessun SVG arriva dall'esterno).
 */
const INK = '#2A1F1A', MUTO = '#6E6155', ROSSO = '#B23A2B';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const op = (on, evid) => (!evid || on ? 1 : 0.38);

/* etichette a destra con linee di richiamo; si distribuiscono senza sovrapporsi */
function etichette(el, x0, ymin, ymax, evidKeys) {
  el = el.slice().sort((a, b) => a.y - b.y);
  let prev = ymin - 16;
  el.forEach((e) => { e.ly = Math.max(e.y, prev + 17); prev = e.ly; });
  const over = prev - ymax; if (over > 0) el.forEach((e, i) => { e.ly -= over * (i + 1) / el.length; });
  return el.map((e) => {
    const on = evidKeys.indexOf(e.k) >= 0;
    return '<line x1="' + e.x + '" y1="' + e.y + '" x2="' + (x0 - 3) + '" y2="' + e.ly + '" stroke="' + (on ? ROSSO : MUTO) + '" stroke-width="' + (on ? 1.1 : 0.7) + '"/>' +
      '<circle cx="' + e.x + '" cy="' + e.y + '" r="' + (on ? 2 : 1.3) + '" fill="' + (on ? ROSSO : MUTO) + '"/>' +
      '<text x="' + x0 + '" y="' + (e.ly + 3.5) + '" font-size="12.5" ' + (on ? 'font-weight="700" fill="' + INK + '"' : 'fill="' + MUTO + '"') + '>' + esc(e.t) + '</text>';
  }).join('');
}

/* ---------- sezione longitudinale di un dente monoradicolato nel suo alveolo ---------- */
const SEZ = {
  osso: 'M28 300 L28 150 C42 136 58 129 76 131 L124 131 C142 129 158 136 172 150 L172 300 Z',
  radiceBordo: 'M73 128 C73 172 88 240 101 273 C114 240 127 172 127 128',
  gengivaSx: 'M24 156 L24 118 C38 110 54 102 67 97 L71 108 L73 134 C60 136 40 142 24 156 Z',
  gengivaDx: 'M176 156 L176 118 C162 110 146 102 133 97 L129 108 L127 134 C140 136 160 142 176 156 Z',
  dente: 'M72 110 C64 96 58 72 62 54 C66 40 82 30 100 28 C118 30 134 40 138 54 C142 72 136 96 128 110 C127 172 114 240 101 273 C88 240 73 172 72 110 Z',
  smalto: 'M72 110 C64 96 58 72 62 54 C66 40 82 30 100 28 C118 30 134 40 138 54 C142 72 136 96 128 110 C125 100 125 90 126 80 C127 64 122 50 100 44 C78 50 73 64 74 80 C75 90 75 100 72 110 Z',
  gad: 'M72 110 C75 100 75 90 74 80 C73 64 78 50 100 44 C122 50 127 64 126 80 C125 90 125 100 128 110',
  polpa: 'M88 66 C84 58 88 52 92 57 C95 61 105 61 108 57 C112 52 116 58 112 66 C109 82 107 100 106 116 C105 170 104 220 101.5 264 L99 264 C96 220 95 170 94 116 C93 100 91 82 88 66 Z',
  camera: 'M88 66 C84 58 88 52 92 57 C95 61 105 61 108 57 C112 52 116 58 112 66 C109 82 107 100 106 116 L94 116 C93 100 91 82 88 66 Z',
  canale: 'M94 116 L106 116 C105 170 104 220 101.5 264 L99 264 C96 220 95 170 94 116 Z'
};
function sezione(evid) {
  const e = String(evid || '');
  const gruppi = { parodonto: ['gengiva', 'legamento', 'cemento', 'osso'], polpa: ['polpa', 'camera', 'canale', 'forame'] };
  const ev = gruppi[e] || [e];
  const on = (k) => ev.indexOf(k) >= 0;
  const any = !!e;
  const C = { osso: '#E8DCC2', leg: '#E3A08F', gen: '#E8A3A0', den: '#F2E2BE', sma: '#FBF7EE', pol: '#D9806F', cem: '#C9A66B' };
  let s = '';
  s += '<path d="' + SEZ.osso + '" fill="' + C.osso + '" stroke="#BFAE8A" stroke-width="1" opacity="' + op(on('osso'), any) + '"/>';
  // trabecole dell'osso
  s += '<g opacity="' + (any && !on('osso') ? 0.25 : 0.6) + '" stroke="#CDBB93" stroke-width=".8" fill="none">' +
    [[40, 180], [52, 214], [38, 250], [56, 280], [150, 176], [158, 212], [142, 248], [160, 280], [46, 158], [154, 160]].map((p) => '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="7" ry="4.5"/>').join('') + '</g>';
  s += '<path d="' + SEZ.radiceBordo + '" fill="none" stroke="' + C.leg + '" stroke-width="7" opacity="' + op(on('legamento'), any) + '"/>';
  s += '<g opacity="' + op(on('gengiva') || on('solco'), any) + '"><path d="' + SEZ.gengivaSx + '" fill="' + C.gen + '" stroke="#C97C78" stroke-width="1"/><path d="' + SEZ.gengivaDx + '" fill="' + C.gen + '" stroke="#C97C78" stroke-width="1"/></g>';
  s += '<path d="' + SEZ.dente + '" fill="' + C.den + '" stroke="#A88B5A" stroke-width="1.2" opacity="' + op(on('dentina') || on('corona') || on('radice') || on('tubuli'), any) + '"/>';
  if (on('tubuli') || on('dentina')) s += '<g stroke="#C8AE7C" stroke-width=".7" fill="none">' + [[-1, 70], [-1, 90], [-1, 140], [1, 70], [1, 90], [1, 140]].map((p) => { const x = 100 + p[0] * 14, y = p[1]; return '<path d="M' + x + ' ' + y + ' q' + (p[0] * 6) + ' -3 ' + (p[0] * 13) + ' -2"/>'; }).join('') + '</g>';
  s += '<path d="' + SEZ.radiceBordo + '" fill="none" stroke="' + C.cem + '" stroke-width="2.6" opacity="' + op(on('cemento'), any) + '"/>';
  s += '<path d="' + SEZ.smalto + '" fill="' + C.sma + '" stroke="#A88B5A" stroke-width="1" opacity="' + op(on('smalto') || on('corona'), any) + '"/>';
  if (on('prismi')) s += '<g stroke="#C9B48A" stroke-width=".8">' + [[66, 60, 74, 62], [70, 44, 78, 50], [84, 34, 88, 42], [100, 30, 100, 40], [116, 34, 112, 42], [130, 44, 122, 50], [134, 60, 126, 62]].map((l) => '<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '"/>').join('') + '</g>';
  if (on('dentinasec')) s += '<path d="' + SEZ.polpa + '" fill="none" stroke="#D6B97C" stroke-width="7"/>';
  s += '<path d="' + SEZ.polpa + '" fill="' + C.pol + '" opacity="' + op(on('polpa') || on('camera') || on('canale') || on('forame') || on('odontoblasti'), any) + '"/>';
  if (on('camera')) s += '<path d="' + SEZ.camera + '" fill="#C2503E"/>';
  if (on('canale')) s += '<path d="' + SEZ.canale + '" fill="#C2503E"/>';
  if (on('odontoblasti')) s += '<path d="' + SEZ.polpa + '" fill="none" stroke="' + ROSSO + '" stroke-width="1.6" stroke-dasharray="1.5 2"/>';
  if (on('gad')) s += '<path d="' + SEZ.gad + '" fill="none" stroke="' + ROSSO + '" stroke-width="2"/>';
  if (on('colletto') || on('gac')) s += '<line x1="66" y1="110" x2="134" y2="110" stroke="' + ROSSO + '" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="72" cy="110" r="2.6" fill="' + ROSSO + '"/><circle cx="128" cy="110" r="2.6" fill="' + ROSSO + '"/>';
  if (on('apice') || on('forame')) s += '<circle cx="100.5" cy="270" r="' + (on('forame') ? 3 : 6) + '" fill="none" stroke="' + ROSSO + '" stroke-width="1.6"/>';
  if (on('solco')) s += '<path d="M66 97 L71 108" stroke="' + ROSSO + '" stroke-width="2.4"/><path d="M134 97 L129 108" stroke="' + ROSSO + '" stroke-width="2.4"/>';
  // parentesi a sinistra per corona e radice
  const graffa = (y1, y2, t) => '<path d="M17 ' + y1 + ' h-5 v' + (y2 - y1) + ' h5" fill="none" stroke="' + ROSSO + '" stroke-width="1.4"/><text transform="translate(8 ' + ((y1 + y2) / 2) + ') rotate(-90)" text-anchor="middle" font-size="10" font-weight="700" fill="' + INK + '">' + t + '</text>';
  if (on('corona')) s += graffa(28, 110, 'corona anatomica');
  if (on('coronaclinica')) s += graffa(28, 97, 'corona clinica');
  if (on('radice')) s += graffa(110, 273, 'radice');
  // etichette
  const el = [{ k: 'smalto', t: 'smalto', x: 122, y: 40 }, { k: 'dentina', t: 'dentina', x: 120, y: 84 }, { k: 'polpa', t: 'polpa', x: 104, y: 150 },
    { k: 'gengiva', t: 'gengiva', x: 150, y: 116 }, { k: 'cemento', t: 'cemento', x: 124, y: 170 }, { k: 'legamento', t: 'legamento parodontale', x: 122, y: 206 }, { k: 'osso', t: 'osso alveolare', x: 150, y: 250 }];
  const extra = { camera: ['camera pulpare', 104, 70], canale: ['canale radicolare', 101, 200], forame: ['forame apicale', 101, 266], apice: ['apice', 104, 272], colletto: ['colletto', 128, 110], gac: ['giunzione amelo-cementizia', 128, 110],
    gad: ['giunzione amelo-dentinale', 125, 70], solco: ['solco gengivale', 131, 102], odontoblasti: ['odontoblasti', 110, 90], dentinasec: ['dentina secondaria', 111, 100], prismi: ['prismi dello smalto', 128, 50], tubuli: ['tubuli dentinali', 113, 88] };
  if (extra[e]) el.push({ k: e, t: extra[e][0], x: extra[e][1], y: extra[e][2] });
  const evk = gruppi[e] ? ev : [e];
  return '<svg viewBox="0 0 360 300" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif">' + s + etichette(el, 186, 30, 292, evk) + '</svg>';
}

/* ---------- arcate e numerazione FDI ---------- */
function fdi(evid) {
  const e = String(evid || 'fdi');
  const dec = e === 'deciduo' || e === 'mista';
  const tipo = (k) => (dec ? ['incisivo', 'incisivo', 'canino', 'molare', 'molare'][k] : ['incisivo', 'incisivo', 'canino', 'premolare', 'premolare', 'molare', 'molare', 'molare'][k]);
  const n = dec ? 5 : 8, step = dec ? 15.5 : 10.4;
  let s = '<text x="135" y="14" text-anchor="middle" font-size="10" fill="' + MUTO + '">arcata superiore</text><text x="135" y="290" text-anchor="middle" font-size="10" fill="' + MUTO + '">arcata inferiore</text>' +
    '<line x1="135" y1="22" x2="135" y2="278" stroke="#D9CDB8" stroke-dasharray="3 3"/><line x1="18" y1="150" x2="252" y2="150" stroke="#D9CDB8" stroke-dasharray="3 3"/>' +
    '<text x="14" y="154" font-size="9" fill="' + MUTO + '">destra</text><text x="256" y="154" text-anchor="end" font-size="9" fill="' + MUTO + '">sinistra</text>';
  const quad = [[1, -1, -1], [2, 1, -1], [3, 1, 1], [4, -1, 1]]; // [quadrante, verso x, verso y] visto di fronte al paziente
  const COLQ = { 1: '#1F5FA8', 2: '#2E7D32', 3: '#B4511A', 4: '#6B4FA0' };
  quad.forEach(([q, sx, sy]) => {
    const qq = dec ? q + 4 : q;
    const cy = sy < 0 ? 138 : 162;
    for (let k = 0; k < n; k++) {
      const a = (4 + k * step) * Math.PI / 180;
      const x = 135 + sx * 104 * Math.sin(a), y = cy + sy * 108 * Math.cos(a);
      const r = dec ? 8 + k * 0.8 : 7 + k * 0.75;
      const t = tipo(k);
      const hl = e === t || (e === 'terzo' && k === 7) || e === 'arcata' && sy < 0 || e === 'quadrante' || e === 'fdi' || e === 'formula' || dec || e === 'permanente';
      const col = e === 'quadrante' ? COLQ[q] : (hl ? '#1F5FA8' : '#C9BBA2');
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + (hl ? '#fff' : '#F7F3EC') + '" stroke="' + col + '" stroke-width="' + (hl ? 1.6 : 1) + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="middle" font-size="' + (r > 10 ? 8.5 : 7.6) + '" font-weight="700" fill="' + (hl ? INK : '#B5A88F') + '">' + qq + (k + 1) + '</text>';
    }
    if (e === 'quadrante' || e === 'fdi') s += '<text x="' + (135 + sx * 40) + '" y="' + (sy < 0 ? 128 : 182) + '" text-anchor="middle" font-size="22" font-weight="700" fill="' + COLQ[q] + '" opacity=".85">' + (dec ? q + 4 : q) + '</text>';
  });
  if (e === 'formula') s += '<text x="135" y="146" text-anchor="middle" font-size="12" font-weight="700" fill="' + INK + '">I 2/2 · C 1/1 · P 2/2 · M 3/3</text>';
  if (dec) s += '<text x="135" y="146" text-anchor="middle" font-size="11" font-weight="700" fill="' + INK + '">20 denti decidui</text>';
  return '<svg viewBox="0 0 270 300" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif">' + s + '</svg>';
}

/* ---------- facce del dente (molare visto dall'alto) ---------- */
function facce(evid) {
  const e = String(evid || '');
  const B = { vestibolare: 'M60 70 L210 70 L180 100 L90 100 Z', palatale: 'M60 230 L210 230 L180 200 L90 200 Z', mesiale: 'M60 70 L90 100 L90 200 L60 230 Z', distale: 'M210 70 L180 100 L180 200 L210 230 Z', occlusale: 'M90 100 L180 100 L180 200 L90 200 Z' };
  let s = '<rect x="60" y="70" width="150" height="160" rx="26" fill="#F7F3EC"/>';
  Object.keys(B).forEach((k) => { const on = k === e; s += '<path d="' + B[k] + '" fill="' + (on ? '#F3C9BF' : '#FBF8F2') + '" stroke="' + (on ? ROSSO : '#C9BBA2') + '" stroke-width="' + (on ? 1.6 : 1) + '"/>'; });
  s += '<rect x="60" y="70" width="150" height="160" rx="26" fill="none" stroke="#A88B5A" stroke-width="1.4"/>';
  const T = [['vestibolare', 'vestibolare', 135, 60], ['palatale', 'palatale / linguale', 135, 250], ['mesiale', 'mesiale', 30, 154], ['distale', 'distale', 240, 154], ['occlusale', 'occlusale', 135, 154]];
  T.forEach(([k, t, x, y]) => { const on = k === e; s += '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + (on ? 12.5 : 11) + '" ' + (on ? 'font-weight="700" fill="' + INK + '"' : 'fill="' + MUTO + '"') + '>' + t + '</text>'; });
  s += '<text x="135" y="24" text-anchor="middle" font-size="9.5" fill="' + MUTO + '">verso labbra e guance</text><path d="M135 30 v14" stroke="' + MUTO + '" marker-end="url(#fr)"/>' +
    '<text x="135" y="286" text-anchor="middle" font-size="9.5" fill="' + MUTO + '">verso palato e lingua</text>' +
    '<text x="30" y="170" text-anchor="middle" font-size="8.5" fill="' + MUTO + '">verso la</text><text x="30" y="180" text-anchor="middle" font-size="8.5" fill="' + MUTO + '">linea mediana</text>';
  return '<svg viewBox="0 0 270 300" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif"><defs><marker id="fr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="' + MUTO + '"/></marker></defs>' + s + '</svg>';
}

/* ---------- molare superiore visto dalla faccia occlusale ---------- */
function molare(evid) {
  const e = String(evid || '');
  const on = (k) => k === e;
  let s = '';
  // contorno della corona
  s += '<path d="M62 92 C58 60 90 42 130 44 C170 42 206 56 210 90 C214 128 212 176 196 206 C180 232 140 240 112 234 C82 230 58 204 56 170 C54 140 64 120 62 92 Z" fill="' + (on('occlusale') ? '#F3C9BF' : '#FBF7EE') + '" stroke="#A88B5A" stroke-width="1.5"/>';
  // cuspidi (rilievi)
  const cus = [[98, 92, 'MV'], [168, 86, 'DV'], [104, 182, 'MP'], [172, 176, 'DP']];
  cus.forEach((c) => { s += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="' + (c[2] === 'MP' ? 34 : 27) + '" ry="' + (c[2] === 'MP' ? 34 : 26) + '" fill="' + (on('cuspide') ? '#F3C9BF' : '#F4EBD8') + '" stroke="' + (on('cuspide') ? ROSSO : '#D8C6A2') + '" stroke-width="1"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="2.2" fill="#A88B5A"/>'; });
  // tubercolo di Carabelli (palatale della MP)
  s += '<ellipse cx="74" cy="214" rx="14" ry="11" fill="' + (on('carabelli') ? '#F3C9BF' : '#F4EBD8') + '" stroke="' + (on('carabelli') ? ROSSO : '#D8C6A2') + '"/>';
  // creste marginali
  s += '<path d="M66 110 C62 140 62 160 68 186" fill="none" stroke="' + (on('marginale') ? ROSSO : '#CDB98F') + '" stroke-width="' + (on('marginale') ? 5 : 4) + '" stroke-linecap="round"/><path d="M204 102 C210 136 208 170 198 196" fill="none" stroke="' + (on('marginale') ? ROSSO : '#CDB98F') + '" stroke-width="' + (on('marginale') ? 5 : 4) + '" stroke-linecap="round"/>';
  // cresta obliqua MP → DV
  s += '<path d="M110 172 C128 150 148 118 162 96" fill="none" stroke="' + (on('obliqua') ? ROSSO : '#CDB98F') + '" stroke-width="' + (on('obliqua') ? 6 : 4.5) + '" stroke-linecap="round" opacity=".9"/>';
  // creste triangolari (dall'apice della cuspide verso il centro)
  if (on('triangolare')) [[98, 92, 120, 118], [168, 86, 150, 112], [104, 182, 124, 156], [172, 176, 156, 156]].forEach((l) => { s += '<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '" stroke="' + ROSSO + '" stroke-width="4" stroke-linecap="round"/>'; });
  if (on('trasversale')) s += '<path d="M98 92 C120 104 146 98 168 86" fill="none" stroke="' + ROSSO + '" stroke-width="4" stroke-linecap="round"/>';
  // solchi
  s += '<path d="M132 52 C132 80 128 104 134 126 C140 146 150 160 160 168 M134 126 C120 134 96 138 70 136 M160 168 C176 192 190 210 196 220 M160 168 C150 178 136 196 122 230" fill="none" stroke="' + (on('solco') ? ROSSO : '#9C8459') + '" stroke-width="' + (on('solco') ? 2.2 : 1.2) + '"/>';
  // fosse
  [[134, 126, 'centrale'], [164, 170, 'distale']].forEach((f) => { s += '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="' + (on('fossa') ? 9 : 6) + '" fill="' + (on('fossa') ? '#E8A08F' : '#E9DCC0') + '" stroke="' + (on('fossa') ? ROSSO : '#B49B6C') + '"/>'; });
  const el = [{ k: 'cuspide', t: 'cuspidi', x: 168, y: 72 }, { k: 'solco', t: 'solchi', x: 133, y: 66 }, { k: 'fossa', t: 'fossa centrale', x: 140, y: 126 }, { k: 'obliqua', t: 'cresta obliqua', x: 146, y: 122 },
    { k: 'marginale', t: 'creste marginali', x: 206, y: 150 }, { k: 'carabelli', t: 'tubercolo di Carabelli', x: 74, y: 220 }];
  if (e === 'triangolare') el.push({ k: e, t: 'creste triangolari', x: 154, y: 158 });
  if (e === 'trasversale') el.push({ k: e, t: 'cresta trasversale', x: 134, y: 96 });
  const lab = el.filter((x) => x.k === e || ['cuspide', 'solco', 'fossa', 'marginale', 'carabelli', 'obliqua'].indexOf(x.k) >= 0);
  return '<svg viewBox="0 0 372 270" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif">' + s +
    '<text x="132" y="30" text-anchor="middle" font-size="9" fill="' + MUTO + '">vestibolare</text><text x="132" y="258" text-anchor="middle" font-size="9" fill="' + MUTO + '">palatale</text>' +
    '<text x="34" y="128" text-anchor="middle" font-size="9" fill="' + MUTO + '">M</text><text x="226" y="128" text-anchor="middle" font-size="9" fill="' + MUTO + '">D</text>' +
    etichette(lab, 236, 50, 250, [e]) + '</svg>';
}

/* ---------- incisivo centrale superiore visto dalla faccia palatale ---------- */
function incisivo(evid) {
  const e = String(evid || '');
  const on = (k) => k === e;
  let s = '';
  s += '<path d="M60 40 C90 30 150 30 180 40 C186 80 172 130 156 170 C146 196 132 210 120 212 C108 210 94 196 84 170 C68 130 54 80 60 40 Z" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.5"/>';
  // margine incisale con mammelloni
  s += on('mammelloni') ? '<path d="M60 40 C70 30 78 30 86 38 C94 28 104 28 112 36 C120 26 132 28 140 36 C150 28 168 28 180 40" fill="#F3C9BF" stroke="' + ROSSO + '" stroke-width="1.8"/>'
    : '<path d="M60 40 C90 30 150 30 180 40" fill="none" stroke="' + (on('incisale') ? ROSSO : '#A88B5A') + '" stroke-width="' + (on('incisale') ? 5 : 1.5) + '" stroke-linecap="round"/>';
  // creste marginali
  s += '<path d="M70 52 C74 96 86 140 104 172" fill="none" stroke="' + (on('marginale') ? ROSSO : '#D8C6A2') + '" stroke-width="' + (on('marginale') ? 6 : 5) + '" stroke-linecap="round"/><path d="M170 52 C166 96 154 140 136 172" fill="none" stroke="' + (on('marginale') ? ROSSO : '#D8C6A2') + '" stroke-width="' + (on('marginale') ? 6 : 5) + '" stroke-linecap="round"/>';
  // fossa palatale
  s += '<path d="M88 60 C100 56 140 56 152 60 C150 100 138 140 120 160 C102 140 90 100 88 60 Z" fill="' + (on('fossa') ? '#F3C9BF' : '#F6EEDD') + '" stroke="' + (on('fossa') ? ROSSO : 'none') + '"/>';
  // cingolo
  s += '<ellipse cx="120" cy="182" rx="26" ry="18" fill="' + (on('cingolo') ? '#F3C9BF' : '#F1E6CF') + '" stroke="' + (on('cingolo') ? ROSSO : '#D8C6A2') + '" stroke-width="' + (on('cingolo') ? 1.8 : 1) + '"/>';
  // colletto e radice accennata
  s += '<path d="M90 196 C100 214 140 214 150 196" fill="none" stroke="#C9A66B" stroke-width="1.4" stroke-dasharray="3 2"/><path d="M96 206 C100 240 112 262 120 266 C128 262 140 240 144 206" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.2" opacity=".6"/>';
  const el = [{ k: 'incisale', t: 'margine incisale', x: 150, y: 36 }, { k: 'marginale', t: 'creste marginali', x: 160, y: 96 }, { k: 'fossa', t: 'fossa palatale', x: 128, y: 110 }, { k: 'cingolo', t: 'cingolo', x: 138, y: 186 }];
  if (e === 'mammelloni') el.push({ k: e, t: 'mammelloni', x: 128, y: 34 });
  return '<svg viewBox="0 0 345 280" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif">' + s + etichette(el.filter((x) => x.k !== 'incisale' || e !== 'mammelloni'), 212, 30, 260, [e]) + '</svg>';
}

/* ---------- due incisivi inferiori visti dalla faccia vestibolare, con la gengiva (papilla, contatto, diastema, recessione) ---------- */
function contatto(evid) {
  const e = String(evid || '');
  const on = (k) => k === e;
  const dx = on('diastema') ? 8 : 0;
  const dente = (sx) => { const X = (v) => (sx > 0 ? v - dx : 240 - v + dx); return 'M' + X(28) + ' 44 C' + X(30) + ' 34 ' + X(108) + ' 34 ' + X(110) + ' 44 C' + X(112) + ' 90 ' + X(104) + ' 140 ' + X(96) + ' 172 L' + X(90) + ' 290 L' + X(48) + ' 290 L' + X(42) + ' 172 C' + X(34) + ' 140 ' + X(26) + ' 90 ' + X(28) + ' 44 Z'; };
  const radice = (sx) => { const X = (v) => (sx > 0 ? v - dx : 240 - v + dx); return 'M' + X(42) + ' 172 L' + X(96) + ' 172 L' + X(90) + ' 290 L' + X(48) + ' 290 Z'; };
  let s = '';
  [1, -1].forEach((sx) => { s += '<path d="' + dente(sx) + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.4"/><path d="' + radice(sx) + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1"/>'; });
  const mL = on('recessione') ? 204 : 174, pap = on('diastema') ? 140 : on('papilla') ? 122 : 126;
  s += '<path d="M0 300 L0 140 C20 140 40 ' + mL + ' ' + (69 - dx) + ' ' + mL + ' C' + (98 - dx) + ' ' + mL + ' 108 ' + pap + ' 120 ' + pap + ' C132 ' + pap + ' ' + (142 + dx) + ' 174 ' + (171 + dx) + ' 174 C200 174 220 140 240 140 L240 300 Z" fill="' + (!e || on('gengiva') || on('papilla') || on('recessione') ? '#E8A3A0' : '#F3D2CF') + '" stroke="#C97C78"/>';
  if (on('papilla')) s += '<path d="M' + (96 - dx) + ' 168 C106 150 112 ' + pap + ' 120 ' + pap + ' C128 ' + pap + ' 134 150 ' + (144 + dx) + ' 168 Z" fill="#D9706B"/>';
  if (on('recessione')) s += '<path d="M44 174 L94 174" stroke="' + ROSSO + '" stroke-width="1.4" stroke-dasharray="3 2"/>';
  if (on('contatto')) s += '<ellipse cx="120" cy="54" rx="5" ry="13" fill="none" stroke="' + ROSSO + '" stroke-width="2"/>';
  if (on('diastema')) s += '<path d="M112 90 L128 90" stroke="' + ROSSO + '" stroke-width="1.6" marker-start="url(#fs)" marker-end="url(#fs)"/>';
  const el = [{ k: 'gengiva', t: 'gengiva', x: 200, y: 230 }, { k: 'papilla', t: 'papilla interdentale', x: 120, y: pap + 14 }];
  if (on('contatto')) el.push({ k: e, t: 'area di contatto', x: 125, y: 54 });
  if (on('diastema')) el.push({ k: e, t: 'diastema', x: 128, y: 90 });
  if (on('recessione')) el.push({ k: e, t: 'radice scoperta', x: 80, y: 188 });
  return '<svg viewBox="0 0 392 300" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif"><defs><marker id="fs" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="' + ROSSO + '"/></marker></defs>' + s + etichette(el, 250, 40, 280, [e]) + '</svg>';
}

/* ---------- molare inferiore con due radici (furcazione) ---------- */
function biradicolato(evid) {
  const e = String(evid || '');
  const on = (k) => k === e;
  let s = '<path d="M20 300 L20 140 C60 126 200 126 240 140 L240 300 Z" fill="#E8DCC2" stroke="#BFAE8A" opacity="' + op(on('osso'), e) + '"/>';
  s += '<path d="M52 36 C70 22 92 32 102 28 C114 22 130 22 140 28 C150 32 176 22 192 36 C204 60 202 96 194 112 C192 170 184 240 172 268 C164 272 160 262 158 240 C154 200 146 170 130 160 C114 170 106 200 102 240 C100 262 96 272 88 268 C76 240 68 170 66 112 C58 96 50 60 52 36 Z" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.4"/>';
  s += '<path d="M52 36 C70 22 92 32 102 28 C114 22 130 22 140 28 C150 32 176 22 192 36 C204 60 202 96 194 112 L66 112 C58 96 50 60 52 36 Z" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.2"/>';
  if (on('furcazione')) s += '<circle cx="130" cy="166" r="11" fill="none" stroke="' + ROSSO + '" stroke-width="2"/>';
  const el = [{ k: 'corona', t: 'corona', x: 170, y: 70 }, { k: 'furcazione', t: 'furcazione', x: 130, y: 160 }, { k: 'radici', t: 'radice mesiale e distale', x: 176, y: 220 }, { k: 'osso', t: 'osso alveolare', x: 214, y: 270 }];
  return '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif">' + s + etichette(el, 250, 50, 290, [e]) + '</svg>';
}

const TIPI = { sezione, fdi, facce, molare, incisivo, contatto, biradicolato };
function disegno(d) {
  if (!d || !TIPI[d.tipo]) return '';
  try { return TIPI[d.tipo](d.evid); } catch (e) { return ''; }
}
/* parti che ogni modello sa mettere in risalto (per il menu della sezione Wiki) */
const EVID = {
  sezione: ['smalto', 'dentina', 'polpa', 'camera', 'canale', 'forame', 'apice', 'cemento', 'legamento', 'gengiva', 'osso', 'parodonto', 'corona', 'coronaclinica', 'radice', 'colletto', 'gac', 'gad', 'solco', 'odontoblasti', 'dentinasec', 'prismi', 'tubuli'],
  fdi: ['fdi', 'quadrante', 'arcata', 'formula', 'deciduo', 'permanente', 'incisivo', 'canino', 'premolare', 'molare', 'terzo'],
  facce: ['mesiale', 'distale', 'vestibolare', 'palatale', 'occlusale'],
  molare: ['cuspide', 'solco', 'fossa', 'marginale', 'obliqua', 'triangolare', 'trasversale', 'carabelli', 'occlusale'],
  incisivo: ['incisale', 'mammelloni', 'marginale', 'fossa', 'cingolo'],
  contatto: ['papilla', 'contatto', 'diastema', 'recessione', 'gengiva'],
  biradicolato: ['furcazione', 'corona', 'radici', 'osso']
};
module.exports = { disegno, TIPI: Object.keys(TIPI), EVID };
