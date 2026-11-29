// Attività parallela (4E): nasce «in preparazione», gli studenti non entrano finché non va LIVE; poi lavorano nelle loro date.
// Nel menu il selettore mostra 3E, 3F e 4E; 4E apre la sua attività. 3E/3F non vengono toccate.
const C = require('./_comune'), { api, ck, store } = C;
const nomi = ['Ossido', 'Fresa', 'Muffola', 'Cera', 'Gesso', 'Lega', 'Perno', 'Ponte', 'Corona', 'Faccetta', 'Impronta', 'Modello', 'Zirconia', 'Ceramica', 'Resina', 'Gancio'];
(async () => {
  const { cer } = await C.avvio();
  const M1 = (await api({ azione: 'login', codice: cer })).dati.admin.impostazioni;
  const termini = {}; [1, 2].forEach((n) => { termini[n] = Array.from({ length: 8 }, (x, k) => [nomi[(n - 1) * 8 + k], 'Spiegazione ' + (k + 1) + ' dell\'area ' + n + ': testo ' + ['uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'][k] + '.']); });
  let r = await api({ azione: 'nuovaattivita', codice: cer, nome: 'Glossario 4E', as: '2026/27', classi: [{ nome: '4E', tpa: 4, modo: 'misto', alunni: ['Rossi Anna', 'Verdi Bruno', 'Neri Carla', 'Bianchi Dario'].map((n) => ({ nome: n })), partenza: C.ora(-C.GIORNO), scadenza: C.ora(10 * C.GIORNO) }], aree: [{ it: 'Chimica' }, { it: 'Fisica' }], termini });
  ck('nuova attività 4E: creata in preparazione', r.ok && r.dati.bozza === true, r.errore);
  const att = r.dati.id, st = await store(), al = Object.entries(st['alunni__' + att] || {}).map(([id, a]) => Object.assign({ id }, a));
  ck('4 studenti della 4E con il loro codice', al.length === 4 && al.every((a) => a.codice), al.length);
  r = await api({ azione: 'login', codice: al[0].codice });
  ck('in preparazione: lo studente vede «in preparazione»', r.ok && r.dati.inPreparazione === true);
  r = await api({ azione: 'mandalive', codice: cer, att });
  ck('Manda LIVE', r.ok, r.errore);
  r = await api({ azione: 'login', codice: al[0].codice });
  ck('LIVE: lo studente è dentro con i suoi termini', r.ok && !r.dati.inPreparazione && (r.dati.termini || []).some((t) => t.alunno === al[0].id), r.errore);
  const t = r.dati.termini.find((x) => x.alunno === al[0].id);
  r = await api({ azione: 'scegli', codice: al[0].codice, id: t.id, lingua: 'it', lettera: 'A' });
  ck('lo studente della 4E sceglie una definizione', r.ok, r.errore);
  const M2 = (await api({ azione: 'login', codice: cer })).dati.admin.impostazioni;
  ck('3E/3F non toccate', JSON.stringify(M1) === JSON.stringify(M2));
  // menu: selettore delle classi di tutte le attività
  const br = await C.browser(); const p = await C.entraApp(br, cer, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const bott = () => p.$$eval('.seg button', (b) => b.map((x) => x.textContent + (x.classList.contains('on') ? '[on]' : '')).join(' '));
  const menu = () => p.evaluate(() => document.body.classList.add('menu-on')).then(() => p.waitForTimeout(300));
  await menu(); ck('menu: Tutte 3E 3F 4E', (await bott()) === 'Tutte[on] 3E 3F 4E', await bott());
  await p.click('.seg button[data-classe="4E"]'); await p.waitForFunction((id) => S.d && S.d.att === id, att);
  await menu(); ck('4E apre la sua attività', (await bott()) === 'Tutte 3E 3F 4E[on]', await bott());
  await p.click('.seg button[data-classe="3F"]'); await p.waitForFunction(() => S.d && (S.d.att || 'main') === 'main');
  ck('3F torna a 3E/3F filtrata sulla 3F', await p.evaluate(() => S.filtro.classe) === '3F');
  ck('nessun errore JS', !p._err.length, p._err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
