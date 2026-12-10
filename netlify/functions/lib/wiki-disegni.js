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


/* ===================== area 2: occlusione e gnatologia ===================== */
const SVG = (w, h, corpo) => '<svg viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Atkinson Hyperlegible,Arial,sans-serif">' + corpo + '</svg>';
const T = (x, y, t, on, anc) => '<text x="' + x + '" y="' + y + '" font-size="12.5"' + (anc ? ' text-anchor="' + anc + '"' : '') + (on ? ' font-weight="700" fill="' + INK + '"' : ' fill="' + MUTO + '"') + '>' + esc(t) + '</text>';
const FR = (id, col) => '<marker id="' + id + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="' + col + '"/></marker>';

/* ---------- incisivi visti di lato (vestibolare a sinistra) ---------- */
function incisivi(evid) {
  const e = String(evid || '');
  const forma = 'M-2 0 L5 0 C11 -20 16 -50 15 -75 L11 -150 L-10 -150 L-14 -75 C-16 -50 -8 -20 -2 0 Z';
  let up = [128, 158], lo = [148, 140];
  if (e === 'aperto') lo = [134, 184];
  if (e === 'profondo') lo = [154, 110];
  if (e === 'inverso') { lo = [108, 150]; up = [130, 156]; }
  if (e === 'protrusione') lo = [126, 160];
  let s = '<defs>' + FR('fi', ROSSO) + '</defs>';
  s += '<g transform="translate(' + lo[0] + ' ' + lo[1] + ') scale(1 -1) rotate(16)"><path d="' + forma + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.3"/><path d="M-14 -75 L15 -75" stroke="#C9A66B" stroke-dasharray="3 2"/></g>';
  if (e === 'protrusione') s += '<g transform="translate(148 140) scale(1 -1) rotate(16)" opacity=".35"><path d="' + forma + '" fill="none" stroke="#A88B5A" stroke-dasharray="4 3"/></g>';
  s += '<g transform="translate(' + up[0] + ' ' + up[1] + ') rotate(22)"><path d="' + forma + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.3"/><path d="M-14 -75 L15 -75" stroke="#C9A66B" stroke-dasharray="3 2"/></g>';
  if (e === 'overjet') s += '<path d="M' + (up[0] - 2) + ' ' + (up[1] + 14) + ' L' + (lo[0] - 8) + ' ' + (up[1] + 14) + '" stroke="' + ROSSO + '" stroke-width="1.8" marker-start="url(#fi)" marker-end="url(#fi)"/>' + T(up[0] - 6, up[1] + 34, 'circa 2–3 mm', true, 'middle');
  if (e === 'overbite') s += '<path d="M' + (up[0] - 22) + ' ' + up[1] + ' L' + (up[0] - 22) + ' ' + lo[1] + '" stroke="' + ROSSO + '" stroke-width="1.8" marker-start="url(#fi)" marker-end="url(#fi)"/><path d="M' + (up[0] - 28) + ' ' + up[1] + ' h28 M' + (up[0] - 28) + ' ' + lo[1] + ' h' + (lo[0] - up[0] + 28) + '" stroke="' + ROSSO + '" stroke-dasharray="2 2"/>' + T(up[0] - 30, (up[1] + lo[1]) / 2 + 4, 'circa 2–3 mm', true, 'end');
  if (e === 'aperto') s += '<path d="M128 164 L128 180" stroke="' + ROSSO + '" stroke-width="1.8" marker-start="url(#fi)" marker-end="url(#fi)"/>' + T(118, 176, 'spazio', true, 'end');
  if (e === 'guida' || e === 'protrusione') s += '<path d="M' + (lo[0] + (e === 'guida' ? 0 : 12)) + ' ' + (e === 'guida' ? lo[1] : 146) + ' C146 120 158 100 170 80" fill="none" stroke="' + ROSSO + '" stroke-width="1.8" stroke-dasharray="4 3" transform="' + (e === 'guida' ? '' : 'translate(0 0)') + '"/>' + (e === 'guida' ? '<path d="M150 140 L126 168" stroke="' + ROSSO + '" stroke-width="2" marker-end="url(#fi)"/>' : '<path d="M150 150 L128 162" stroke="' + ROSSO + '" stroke-width="2" marker-end="url(#fi)"/>');
  s += T(196, 60, 'incisivo superiore', false) + T(196, 250, 'incisivo inferiore', false) + '<line x1="194" y1="56" x2="150" y2="60" stroke="' + MUTO + '" stroke-width=".7"/><line x1="194" y1="246" x2="172" y2="236" stroke="' + MUTO + '" stroke-width=".7"/>';
  s += T(20, 290, '← vestibolare', false) + T(320, 290, 'palatale →', false, 'end');
  return SVG(330, 300, s);
}

/* ---------- classi di Angle: denti visti da vestibolare, mesiale a sinistra ---------- */
function angle(evid) {
  const e = String(evid || 'classe1');
  const L0 = e === 'classe2' ? 162 : e === 'classe3' ? 122 : 142;
  const pol = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
  let s = '<defs>' + FR('fa', ROSSO) + '</defs>';
  // superiori: canino, premolari, primo molare
  s += '<path d="' + pol([[56, 60], [88, 60], [88, 128], [72, 158], [56, 128]]) + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.2"/>';
  [104, 132].forEach((x) => { s += '<path d="' + pol([[x - 13, 66], [x + 13, 66], [x + 14, 130], [x, 154], [x - 14, 130]]) + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.2"/>'; });
  s += '<path d="' + pol([[150, 70], [232, 70], [232, 138], [210, 156], [191, 144], [172, 156], [150, 138]]) + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.3"/>';
  // inferiori (spostati secondo la classe)
  const x = (v) => L0 + v;
  s += '<g>' + '<path d="' + pol([[x(-104), 240], [x(-76), 240], [x(-76), 166], [x(-90), 144], [x(-104), 166]]) + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.2"/>' +
    [-50, -20].map((v) => '<path d="' + pol([[x(v) - 12, 236], [x(v) + 12, 236], [x(v) + 13, 166], [x(v), 148], [x(v) - 13, 166]]) + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.2"/>').join('') +
    '<path d="' + pol([[x(0), 230], [x(92), 230], [x(92), 166], [x(76), 150], [x(60), 162], [x(45), 150], [x(30), 163], [x(15), 150], [x(0), 166]]) + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.3"/></g>';
  s += '<line x1="172" y1="150" x2="172" y2="186" stroke="' + ROSSO + '" stroke-width="1.8" stroke-dasharray="4 3"/><circle cx="172" cy="156" r="3" fill="' + ROSSO + '"/><circle cx="' + x(30) + '" cy="163" r="3" fill="none" stroke="' + ROSSO + '" stroke-width="1.6"/>';
  const tit = { classe1: 'I classe', classe2: 'II classe', classe3: 'III classe' }[e] || 'I classe';
  const sotto = { classe1: 'la cuspide mesio-vestibolare del 6 superiore cade nel solco vestibolare del 6 inferiore', classe2: 'il molare inferiore è arretrato', classe3: 'il molare inferiore è avanzato' }[e] || '';
  s += T(160, 28, tit, true, 'middle').replace('font-size="12.5"', 'font-size="16"') + '<text x="160" y="276" text-anchor="middle" font-size="11" fill="' + MUTO + '">' + esc(sotto.length > 60 ? 'cuspide mesio-vestibolare del 6 superiore' : sotto) + '</text>' + (sotto.length > 60 ? '<text x="160" y="290" text-anchor="middle" font-size="11" fill="' + MUTO + '">nel solco vestibolare del 6 inferiore</text>' : '');
  s += T(72, 52, 'canino', false, 'middle') + T(191, 62, 'primo molare', false, 'middle') + T(20, 152, '← mesiale', false);
  return SVG(320, 300, s);
}

/* ---------- curva di Spee e piano occlusale: arcata inferiore vista di lato ---------- */
function spee(evid) {
  const e = String(evid || 'spee');
  const yT = (x) => 112 + 26 * (1 - Math.pow((x - 185) / 150, 2));
  const denti = [[42, 14, 'i'], [66, 14, 'i'], [92, 18, 'c'], [122, 20, 'p'], [152, 20, 'p'], [194, 36, 'm'], [250, 34, 'm']];
  let s = '';
  denti.forEach(([x, w, t]) => {
    const y = yT(x);
    s += t === 'm' ? '<path d="M' + (x - w) + ' ' + (y + 6) + ' L' + (x - w / 2) + ' ' + y + ' L' + x + ' ' + (y + 7) + ' L' + (x + w / 2) + ' ' + y + ' L' + (x + w) + ' ' + (y + 6) + ' L' + (x + w) + ' ' + (y + 44) + ' L' + (x - w) + ' ' + (y + 44) + ' Z" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.2"/><path d="M' + (x - w + 6) + ' ' + (y + 44) + ' L' + (x - w + 10) + ' ' + (y + 110) + ' M' + (x + w - 6) + ' ' + (y + 44) + ' L' + (x + w - 10) + ' ' + (y + 110) + '" stroke="#C9A66B" stroke-width="7" stroke-linecap="round" opacity=".55"/>'
      : '<path d="M' + (x - w) + ' ' + (y + 8) + ' L' + x + ' ' + y + ' L' + (x + w) + ' ' + (y + 8) + ' L' + (x + w - 2) + ' ' + (y + 44) + ' L' + (x - w + 2) + ' ' + (y + 44) + ' Z" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.2"/><path d="M' + x + ' ' + (y + 44) + ' L' + x + ' ' + (y + 118) + '" stroke="#C9A66B" stroke-width="8" stroke-linecap="round" opacity=".55"/>';
  });
  s += '<path d="M30 ' + (yT(30) + 120) + ' Q185 ' + (yT(185) + 150) + ' 300 ' + (yT(300) + 110) + '" fill="none" stroke="#D8C6A2" stroke-width="2"/>';
  const pts = []; for (let x = 36; x <= 268; x += 8) pts.push(x + ' ' + yT(x).toFixed(1));
  s += '<path d="M' + pts.join(' L') + '" fill="none" stroke="' + (e === 'spee' ? ROSSO : '#C9BBA2') + '" stroke-width="' + (e === 'spee' ? 2.4 : 1.2) + '"' + (e === 'spee' ? '' : ' stroke-dasharray="4 3"') + '/>';
  s += '<line x1="20" y1="' + (yT(42) - 3) + '" x2="300" y2="' + (yT(260) - 4) + '" stroke="' + (e === 'piano' ? ROSSO : '#C9BBA2') + '" stroke-width="' + (e === 'piano' ? 2.2 : 1.2) + '"' + (e === 'piano' ? '' : ' stroke-dasharray="4 3"') + '/>';
  s += T(160, 40, e === 'piano' ? 'piano occlusale' : 'curva di Spee', true, 'middle') + T(42, 92, 'incisivi', false, 'middle') + T(250, 92, 'molari', false, 'middle') + T(20, 286, '← davanti', false);
  return SVG(320, 300, s);
}

/* ---------- denti visti di fronte: curva di Wilson, morso crociato, linea mediana, lateralità ---------- */
function frontale(evid) {
  const e = String(evid || '');
  const lat = ['lavorante', 'bilanciante', 'canina', 'gruppo', 'bilanciata'].indexOf(e) >= 0;
  const wil = e === 'wilson';
  const dx = lat ? 12 : 0, dy = e === 'canina' || e === 'lavorante' ? 5 : e === 'gruppo' || e === 'bilanciante' ? 3 : 0;
  const pol = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
  const molS = (c) => pol([[c - 26, 92], [c + 26, 92], [c + 27, 128], [c + 14, 146], [c, 137], [c - 14, 146], [c - 27, 128]]);
  const molI = (c) => pol([[c - 24, 198], [c + 24, 198], [c + 25, 154], [c + 12, 141], [c, 149], [c - 12, 141], [c - 25, 154]]);
  const crS = e === 'crociato';
  const uS = [70, crS ? 242 : 270], lI = [84, 256];
  let s = '<defs>' + FR('ff', ROSSO) + '</defs>';
  // inferiori (dietro), eventualmente spostati
  let inf = '';
  lI.forEach((c, i) => { inf += '<path d="' + molI(c) + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.2"' + (wil ? ' transform="rotate(' + (i ? -9 : 9) + ' ' + c + ' 175)"' : '') + '/>'; });
  if (!wil) {
    [136, 204].forEach((c) => { inf += '<path d="' + pol([[c - 10, 200], [c + 10, 200], [c + 10, 160], [c, 140], [c - 10, 160]]) + '" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.1"/>'; });
    [160, 180].forEach((c) => { inf += '<rect x="' + (c - 9) + '" y="138" width="18" height="62" rx="4" fill="#F2E2BE" stroke="#A88B5A" stroke-width="1.1"/>'; });
  }
  s += '<g transform="translate(' + dx + ' ' + dy + ')">' + inf + '</g>';
  // superiori
  uS.forEach((c, i) => { s += '<path d="' + molS(c) + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.3"' + (wil ? ' transform="rotate(' + (i ? -6 : 6) + ' ' + c + ' 110)"' : '') + '/>'; });
  if (!wil) {
    [128, 212].forEach((c) => { s += '<path d="' + pol([[c - 12, 92], [c + 12, 92], [c + 12, 126], [c, 148], [c - 12, 126]]) + '" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.2"/>'; });
    [158, 182].forEach((c) => { s += '<rect x="' + (c - 12) + '" y="90" width="24" height="62" rx="5" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.2"/>'; });
  }
  const punto = (x, y, ok) => '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + (ok ? '#2E7D32' : ROSSO) + '" stroke="#fff" stroke-width="1.2"/>';
  if (wil) s += '<path d="M56 150 Q170 196 284 150" fill="none" stroke="' + ROSSO + '" stroke-width="2.4"/>' + T(170, 222, 'curva di Wilson', true, 'middle');
  if (crS) s += '<circle cx="256" cy="146" r="16" fill="none" stroke="' + ROSSO + '" stroke-width="1.8"/>' + T(256, 230, 'morso crociato', true, 'middle') + T(84, 230, 'normale', false, 'middle');
  if (e === 'mediana') s += '<line x1="170" y1="72" x2="170" y2="214" stroke="' + ROSSO + '" stroke-width="2.2"/>' + T(170, 232, 'linea mediana', true, 'middle');
  if (e === 'supporto' || e === 'guida') {
    const p = e === 'supporto' ? [[84, 146], [256, 146], [72, 141 + 0], [268, 141]] : [[56, 146], [284, 146], [96, 141], [244, 141]];
    s += '<circle cx="' + p[0][0] + '" cy="' + p[0][1] + '" r="6" fill="none" stroke="' + ROSSO + '" stroke-width="2"/><circle cx="' + p[1][0] + '" cy="' + p[1][1] + '" r="6" fill="none" stroke="' + ROSSO + '" stroke-width="2"/><circle cx="' + p[2][0] + '" cy="' + p[2][1] + '" r="6" fill="none" stroke="' + ROSSO + '" stroke-width="2"/><circle cx="' + p[3][0] + '" cy="' + p[3][1] + '" r="6" fill="none" stroke="' + ROSSO + '" stroke-width="2"/>';
    s += T(170, 232, e === 'supporto' ? 'cuspidi di supporto: palatali sup. · vestibolari inf.' : 'cuspidi di guida: vestibolari sup. · linguali inf.', true, 'middle');
  }
  if (lat) {
    s += '<path d="M150 214 L196 214" stroke="' + INK + '" stroke-width="1.6" marker-end="url(#ff)"/>';
    s += T(84, 236, 'lato bilanciante', e === 'bilanciante', 'middle') + T(256, 236, 'lato lavorante', e === 'lavorante' || e === 'canina' || e === 'gruppo', 'middle');
    if (e === 'canina' || e === 'lavorante') s += punto(214, 146, true) + T(170, 262, 'si toccano solo i canini', true, 'middle');
    if (e === 'gruppo') s += punto(214, 146, true) + punto(260, 144, true) + T(170, 262, 'canino e denti posteriori insieme', true, 'middle');
    if (e === 'bilanciante') s += punto(72, 142, false) + T(170, 262, 'contatto sul lato bilanciante: interferenza', true, 'middle');
    if (e === 'bilanciata') s += punto(214, 146, true) + punto(260, 144, true) + punto(72, 142, true) + T(170, 262, 'contatti su entrambi i lati (protesi totale)', true, 'middle');
  }
  s += T(56, 60, 'destra', false, 'middle') + T(284, 60, 'sinistra', false, 'middle');
  return SVG(340, 280, s);
}

/* ---------- articolazione temporo-mandibolare vista di lato (davanti a sinistra) ---------- */
function atm(evid) {
  const e = String(evid || 'atm');
  let s = '<defs>' + FR('fm', ROSSO) + '</defs>';
  s += '<path d="M14 36 L306 36 L306 124 C276 124 250 100 202 98 C170 98 152 140 128 142 C104 144 80 112 14 110 Z" fill="' + (e === 'fossa' ? '#F3D9CF' : '#E8DCC2') + '" stroke="' + (e === 'fossa' ? ROSSO : '#BFAE8A') + '" stroke-width="' + (e === 'fossa' ? 1.8 : 1.2) + '"/>';
  s += '<ellipse cx="276" cy="150" rx="14" ry="12" fill="#fff" stroke="#BFAE8A"/>';
  const ap = e === 'apertura', mv = ap ? 'translate(-72 34)' : '';
  const cond = (tr, ghost) => '<g transform="' + tr + '"' + (ghost ? ' opacity=".35"' : '') + '><path d="M180 132 L170 300 L240 300 L224 132 Z" fill="' + (ghost ? 'none' : '#F2E2BE') + '" stroke="#A88B5A"' + (ghost ? ' stroke-dasharray="4 3"' : '') + '/><ellipse cx="202" cy="128" rx="27" ry="17" fill="' + (ghost ? 'none' : e === 'condilo' ? '#F3C9BF' : '#F2E2BE') + '" stroke="' + (e === 'condilo' && !ghost ? ROSSO : '#A88B5A') + '" stroke-width="' + (e === 'condilo' && !ghost ? 1.8 : 1.2) + '"' + (ghost ? ' stroke-dasharray="4 3"' : '') + '/></g>';
  if (ap) s += cond('', true);
  s += cond(mv, false);
  const discoTr = e === 'click' ? 'translate(-38 12)' : ap ? 'translate(-72 34)' : '';
  s += '<path transform="' + discoTr + '" d="M172 118 C176 104 190 100 202 104 C214 100 228 104 232 116 C222 112 212 110 202 112 C192 110 182 112 172 118 Z" fill="' + (e === 'disco' || e === 'click' ? '#C77B6B' : '#D9A28F') + '" stroke="' + (e === 'disco' || e === 'click' ? ROSSO : '#B5806E') + '" stroke-width="1.2"/>';
  if (ap) s += '<path d="M190 150 C170 170 150 172 134 168" fill="none" stroke="' + ROSSO + '" stroke-width="1.8" marker-end="url(#fm)"/>';
  if (e === 'asse' || e === 'centrica') s += '<circle cx="202" cy="128" r="4" fill="' + ROSSO + '"/><path d="M190 128 h24 M202 116 v24" stroke="' + ROSSO + '" stroke-width="1.4"/>';
  if (e === 'centrica') s += '<path d="M232 150 L212 136" stroke="' + ROSSO + '" stroke-width="1.8" marker-end="url(#fm)"/>';
  const lab = [[60, 64, 'osso temporale', ''], [128, 162, 'eminenza articolare', 'fossa'], [234, 86, 'fossa glenoidea', 'fossa'], [ap ? 120 : 150, ap ? 208 : 200, 'condilo', 'condilo'], [262, 112, 'disco', 'disco'], [282, 182, 'orecchio', '']];
  lab.forEach(([x, y, t, k]) => { s += T(x, y, t, k && (k === e || (k === 'disco' && e === 'click')), 'middle'); });
  if (e === 'asse') s += T(110, 250, 'asse cerniera', true, 'middle') + '<line x1="140" y1="244" x2="198" y2="132" stroke="' + ROSSO + '" stroke-width=".8"/>';
  if (e === 'click') s += T(70, 250, 'disco spostato in avanti', true, 'middle');
  s += T(16, 296, '← davanti', false);
  return SVG(320, 305, s);
}

/* ---------- piani di riferimento sul profilo del viso ---------- */
function piani(evid) {
  const e = String(evid || 'francoforte');
  let s = '<path d="M268 26 C206 6 132 18 112 58 C106 74 108 90 102 102 C98 114 88 138 72 160 C82 166 92 168 98 170 C100 178 98 184 94 190 C102 196 102 204 98 210 C102 218 106 228 102 238 C112 258 142 264 172 264 C202 264 222 252 238 240 L252 300" fill="none" stroke="#A88B5A" stroke-width="2"/>';
  s += '<ellipse cx="238" cy="150" rx="12" ry="22" fill="#FBF7EE" stroke="#A88B5A" stroke-width="1.5"/><path d="M118 112 q12 -8 24 0 q-12 6 -24 0" fill="none" stroke="#A88B5A" stroke-width="1.4"/>';
  const linea = (x1, y1, x2, y2, on) => { const dx = x2 - x1, dy = y2 - y1; return '<line x1="' + (x1 - dx * 0.35) + '" y1="' + (y1 - dy * 0.35) + '" x2="' + (x2 + dx * 0.25) + '" y2="' + (y2 + dy * 0.25) + '" stroke="' + (on ? ROSSO : '#B5A88F') + '" stroke-width="' + (on ? 2.2 : 1.2) + '"' + (on ? '' : ' stroke-dasharray="5 4"') + '/>'; };
  s += linea(130, 128, 236, 132, e === 'francoforte') + linea(92, 168, 232, 160, e === 'camper');
  s += '<circle cx="130" cy="128" r="3.5" fill="' + INK + '"/><circle cx="236" cy="132" r="3.5" fill="' + INK + '"/><circle cx="92" cy="168" r="3.5" fill="' + INK + '"/><circle cx="232" cy="160" r="3.5" fill="' + INK + '"/>';
  s += T(130, 118, 'orbitale', e === 'francoforte', 'middle') + T(270, 126, 'porion', e === 'francoforte') + T(70, 186, 'ala del naso', e === 'camper', 'middle') + T(266, 168, 'trago', e === 'camper');
  s += T(170, 296, e === 'camper' ? 'piano di Camper' : 'piano di Francoforte', true, 'middle');
  return SVG(330, 305, s);
}

/* ---------- mandibola vista dall'alto: triangolo di Bonwill, movimento e angolo di Bennett ---------- */
function bonwill(evid) {
  const e = String(evid || 'bonwill');
  let s = '<defs>' + FR('fb', ROSSO) + '</defs>';
  const mand = (tr, ghost) => '<g transform="' + tr + '"' + (ghost ? ' opacity=".35"' : '') + '><path d="M60 62 C34 150 90 268 160 274 C230 268 286 150 260 62 L242 66 C262 146 218 246 160 252 C102 246 58 146 78 66 Z" fill="' + (ghost ? 'none' : '#F2E2BE') + '" stroke="#A88B5A" stroke-width="1.3"' + (ghost ? ' stroke-dasharray="4 3"' : '') + '/><ellipse cx="68" cy="66" rx="14" ry="8" fill="' + (ghost ? 'none' : '#E9D2A6') + '" stroke="#A88B5A"/><ellipse cx="252" cy="66" rx="14" ry="8" fill="' + (ghost ? 'none' : '#E9D2A6') + '" stroke="#A88B5A"/></g>';
  if (e === 'bennettmov') { s += mand('', true) + mand('translate(10 0)', false) + '<path d="M252 44 L274 44" stroke="' + ROSSO + '" stroke-width="2" marker-end="url(#fb)"/>' + T(170, 30, 'spostamento laterale verso il lato lavorante', true, 'middle'); }
  else s += mand('', false);
  if (e === 'bonwill' || !e) {
    s += '<path d="M68 66 L252 66 L160 264 Z" fill="none" stroke="' + ROSSO + '" stroke-width="2"/>' + T(160, 56, 'circa 10 cm', true, 'middle') + T(94, 176, '10 cm', true, 'end') + T(226, 176, '10 cm', true);
  }
  if (e === 'bennett') {
    s += '<line x1="68" y1="66" x2="68" y2="170" stroke="' + MUTO + '" stroke-dasharray="4 3"/><path d="M68 66 L94 162" stroke="' + ROSSO + '" stroke-width="2.2" marker-end="url(#fb)"/><path d="M68 118 A52 52 0 0 0 82 116" fill="none" stroke="' + ROSSO + '" stroke-width="1.4"/>';
    s += T(108, 132, 'angolo di Bennett', true) + T(30, 190, 'lato bilanciante', false) + T(220, 104, 'lato lavorante', false);
  }
  s += T(160, 298, 'mandibola vista dall\'alto', false, 'middle');
  return SVG(320, 305, s);
}

const TIPI = { sezione, fdi, facce, molare, incisivo, contatto, biradicolato, incisivi, angle, spee, frontale, atm, piani, bonwill };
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
  biradicolato: ['furcazione', 'corona', 'radici', 'osso'],
  incisivi: ['overjet', 'overbite', 'aperto', 'profondo', 'inverso', 'guida', 'protrusione'],
  angle: ['classe1', 'classe2', 'classe3'],
  spee: ['spee', 'piano'],
  frontale: ['wilson', 'crociato', 'mediana', 'lavorante', 'bilanciante', 'canina', 'gruppo', 'bilanciata', 'supporto', 'guida'],
  atm: ['atm', 'condilo', 'disco', 'fossa', 'click', 'apertura', 'asse', 'centrica'],
  piani: ['francoforte', 'camper'],
  bonwill: ['bonwill', 'bennett', 'bennettmov']
};
module.exports = { disegno, TIPI: Object.keys(TIPI), EVID };
