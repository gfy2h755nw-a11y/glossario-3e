// Quiz: niente trucchi (11/12/2026). La domanda successiva resta sul server finché lo studente non preme «Prossimo termine»;
// consegnata, è «vista» per il server (modalità aereo + ricarica non evita più la penalità). Posizione della risposta giusta casuale.
const C = require('./_comune'), { api, ck, store } = C;
(async () => {
  // ogni azione che le pagine degli studenti (quiz, preparazione) mandano col codice deve andare all'attività dello studente (4E compresa)
  const fs = require('fs'), DA = require('../netlify/functions/lib/spazi.js');
  const src = fs.readFileSync(__dirname + '/../src/quiz.html', 'utf8') + fs.readFileSync(__dirname + '/../public/allena.html', 'utf8');
  const usate = [...new Set([...src.matchAll(/azione: '([a-z]+)'/g)].map((m) => m[1]))];
  const testo = fs.readFileSync(__dirname + '/../netlify/functions/lib/spazi.js', 'utf8'), riga = testo.slice(testo.indexOf('const DA_CODICE'), testo.indexOf('};', testo.indexOf('const DA_CODICE')));
  const mancano = usate.filter((x) => x !== 'erroreclient' && riga.indexOf(' ' + x + ':') < 0 && riga.indexOf('{ ' + x + ':') < 0);
  ck('azioni del quiz e della preparazione: tutte instradate all\'attività dello studente', !mancano.length, mancano.join(', '));
  const { cer, alunni } = await C.avvio();
  await C.apriQuiz(cer, { soglia: 200 });
  const A = alunni.find((a) => a.classe === '3E');
  let q = (await api({ azione: 'quizinizio', codice: A.codice, disp: 'tel1' })).dati, tok = q.tok;
  ck('avvio: domanda consegnata e già «vista» dal server', !!q.domanda && !!(await store()).alunni[A.id].quiz.corrente.v);
  // costruisce 5 termini indovinati
  for (let i = 0; i < 5; i++) {
    const g = (await store()).alunni[A.id].quiz.corrente.g;
    const r = await api({ azione: 'quizrisposta', codice: A.codice, scelta: g, tok, v2: 1 });
    ck('risposta ' + (i + 1) + ': nessuna domanda successiva nella risposta', r.ok && r.dati.esito.corretta && r.dati.domanda === null, r.errore);
    const d = await api({ azione: 'quizdomanda', codice: A.codice, tok });
    if (i === 0) ck('«Prossimo termine»: il server consegna la domanda', d.ok && d.dati.domanda && d.dati.domanda.termine, d.errore);
  }
  let st = (await store()).alunni[A.id].quiz;
  ck('5 indovinati', Object.keys(st.ok).length === 5);
  // il trucco: domanda consegnata, lo studente (offline) cerca la risposta e ricarica la pagina
  const termine = st.corrente.k;
  q = (await api({ azione: 'quizinizio', codice: A.codice, disp: 'tel1' })).dati; tok = q.tok;
  st = (await store()).alunni[A.id].quiz;
  ck('ricarica dopo una domanda consegnata: conta come non data (−5), anche senza segnale dal telefono', q.abbandono && q.abbandono.persi === 5 && Object.keys(st.ok).length === 0, JSON.stringify(q.abbandono));
  // chi esce durante l'esito (domanda mai consegnata) non perde nulla e ritrova lo stesso termine
  let g = st.corrente.g; await api({ azione: 'quizrisposta', codice: A.codice, scelta: g, tok, v2: 1 });
  const k2 = (await store()).alunni[A.id].quiz.corrente.k;
  q = (await api({ azione: 'quizinizio', codice: A.codice, disp: 'tel1' })).dati; tok = q.tok;
  st = (await store()).alunni[A.id].quiz;
  ck('uscita durante l\'esito (domanda mai vista): nessuna penalità', !q.abbandono && Object.keys(st.ok).length === 1, JSON.stringify(q.abbandono));
  // rispondere alla cieca a una domanda non consegnata: rifiutato
  g = st.corrente.g; await api({ azione: 'quizrisposta', codice: A.codice, scelta: g, tok, v2: 1 });
  const r = await api({ azione: 'quizrisposta', codice: A.codice, scelta: 'A', tok, v2: 1 });
  ck('risposta a una domanda mai consegnata: rifiutata', !r.ok, r.errore);
  // la stessa domanda chiesta due volte: il tempo non riparte
  const d1 = (await api({ azione: 'quizdomanda', codice: A.codice, tok })).dati.domanda; await new Promise((x) => setTimeout(x, 1200));
  const d2 = (await api({ azione: 'quizdomanda', codice: A.codice, tok })).dati.domanda;
  ck('richiesta ripetuta: stessa domanda, il tempo continua a scorrere', d1.termine === d2.termine && d2.restano <= d1.restano - 1000, d1.restano + ' → ' + d2.restano);
  // posizione della risposta giusta: può ripetersi (prima era esclusa la stessa della domanda precedente)
  let rip = 0, prec = null;
  for (let i = 0; i < 60; i++) {
    const c = (await store()).alunni[A.id].quiz.corrente; if (c.g === prec) rip++; prec = c.g;
    await api({ azione: 'quizrisposta', codice: A.codice, scelta: c.g, tok, v2: 1 }); await api({ azione: 'quizdomanda', codice: A.codice, tok });
  }
  ck('posizione della risposta giusta: a volte uguale alla precedente (casuale)', rip >= 4, rip + ' su 60');
  // pagina vecchia (senza v2): continua a funzionare
  const vecchia = await api({ azione: 'quizrisposta', codice: A.codice, scelta: 'A', tok, pausa: 3000 });
  ck('pagina vecchia ancora aperta: riceve la domanda come prima', vecchia.ok && !!vecchia.dati.domanda, vecchia.errore);
  // nel browser: giro completo con «Prossimo termine»
  const br = await C.browser(), ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  const B2 = alunni.filter((a) => a.classe === '3E')[1];
  await p.goto(C.B + '/quiz?c=' + B2.codice);
  await p.waitForSelector('.qz-op', { timeout: 15000 });
  for (let i = 0; i < 3; i++) {
    const g2 = (await store()).alunni[B2.id].quiz.corrente.g;
    await p.click('.qz-op[data-l="' + g2 + '"]'); await p.waitForSelector('#qzAvanti'); await p.click('#qzAvanti');
    await p.waitForFunction(() => document.querySelector('.qz-op:not([disabled])'), null, { timeout: 10000 });
  }
  const sB = (await store()).alunni[B2.id].quiz;
  ck('nel browser: 3 risposte giuste di fila, domande consegnate al tocco', Object.keys(sB.ok).length === 3 && !!sB.corrente.v, Object.keys(sB.ok).length);
  ck('nessun errore JS', !err.length, err.join(' | '));
  await br.close();
  C.fine();
})().catch(C.errore);
