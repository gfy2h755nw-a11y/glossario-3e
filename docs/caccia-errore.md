# Caccia all'errore — progetto deciso il 12/12/2026 (da costruire)

Attività a fasi sulle schede della wiki, per 3E/3F (250 schede, 26 studenti) e 4E (240 schede, 24 studenti).

## Impostazione
- Si parte dopo la validazione delle schede wiki; le versioni con errori si generano dalle schede validate (se una scheda cambia, la versione alterata va rigenerata).
- Ogni studente: 5 schede della caccia + 4 aggiuntive (a chi supera la fase 1), tutte diverse dai compagni. L'app suggerisce, il prof conferma.
- Scadenze delle fasi fissate all'inizio. Tempo extra in minuti per singoli studenti (deciso dal prof, nessuna etichetta visibile).
- Controllo rapido del prof sulle schede alterate (originale a fianco, modifiche evidenziate, scarto con un tocco). Nessun «contesta» per gli studenti.
- Durante la fase 1 le schede assegnate non devono essere consultabili (glossario/wiki protetti da password; nasconderle comunque).

## Fase 1 · caccia all'errore (voto, peso 30%)
- Errori proporzionali alla lunghezza (≈1 ogni 15–20 parole), solo errori che cambiano il senso senza ambiguità (materiali, numeri, contrari, fasi).
- Una scheda alla volta; la successiva si sblocca a scheda risolta o a tempo scaduto.
- Timer per scheda lato server: 1 minuto per errore, minimo 10 minuti (+ minuti extra). Il tempo corre comunque.
- Il menu a 5 opzioni si apre su qualunque parola di contenuto (su una parola giusta tra le opzioni c'è la parola stessa). Tentativi liberi, senza penalità. Pausa di 30 s dopo 5 parole giuste toccate di fila. Contatore degli errori da trovare visibile. Testo non copiabile.
- Scheda risolta = tutti gli errori trovati entro il suo timer.
- Fino alla scadenza della fase lo studente non vede voti né schede corrette. Alla scadenza: calcolo del voto, cartella con le 5 schede vere (risolte / non risolte, errori mancati evidenziati) + le 4 aggiuntive per chi passa.
- Punti: 2 per scheda risolta, 1 se non risolta con almeno metà errori trovati, 0 altrimenti (0–10). Schede mai aperte = non risolte.
- Meno di 3 schede risolte → escluso, voto unico 3.

## Fase 2 · studio (nessun voto)
- Ripassi da 10 domande pescate tra quelle delle 9 schede: frase con spazio vuoto + 5 opzioni (per le 5 schede della caccia sono gli errori della fase 1; per le 4 aggiuntive domande nello stesso formato, nel controllo rapido del prof).
- Preparazione = domande sapute (ultima risposta giusta) ÷ domande totali; grafico del percorso come la Preparazione attuale, linea al 60%.
- Sotto il 60% alla scadenza → escluso, voto unico 4.

## Fase 3 · riassunto (voto, peso 20%)
- 9 capitoli, uno per scheda, nell'ordine; una sessione da 20 minuti per capitolo; 150–300 parole per capitolo (punteggiatura esclusa).
- Senza schede consultabili; incolla bloccato.
- Registro completo: ritmo di scrittura, pause, cancellazioni, uscite dall'app (orario e durata), replay visibile solo al prof; segnalazione dei casi sospetti (mai punizione automatica).
- Coerenza per capitolo calcolata dall'app senza AI esterna: pertinenza alla scheda, punti chiave ripresi, errori noti (opzioni sbagliate della fase 1) evidenziati.
- Voto del prof con griglia: contenuti 3, termini tecnici 3, collegamenti 2, chiarezza 2.
- Capitoli non consegnati tutti entro la scadenza → escluso, voto unico 4.

## Fase 4 · interrogazione (voto, peso 50%)
- Schermo dell'interrogazione attuale (cruscotto) con: voto fase 1, preparazione fase 2, riassunto e segnalazioni.
- Una domanda per scheda (9), con i punti chiave a schermo; giusta 1, parziale ½, sbagliata 0.
- Scala: 9→10, 8½→9, 8→8, 7½→7, 7→6 (sufficienza), 6½→5½, 6→5, 5½→4½, ≤5→4.

## Voto unico
- Caccia 30% + riassunto 20% + interrogazione 50%.
- Arrotondamento all'intero: sopra ,5 si sale; fino a ,5 compreso si scende.
- Esclusi: voto fisso della fase in cui si fermano (fase 1 → 3, fase 2 → 4, fase 3 → 4).

## Come è costruita (12/12/2026, non ancora pubblicata)
- Studenti: pagina /caccia con il codice personale; nell'app compare la scheda «Caccia all'errore» solo se l'attività è attiva per loro.
- Docente: sezione «Caccia all'errore» (Impostazioni, Schede, Assegnazione, Andamento, Riassunti, Interroga, Report), solo prof. Cerrato.
- Solo voci wiki approvate: il prof scarica le voci da preparare, Claude restituisce il file con le versioni ({{giusta|sbagliata|altra|altra|altra}}),
  il prof lo importa; l'app accetta una versione solo se il testo coincide con la voce approvata. Se la voce cambia, la versione va rifatta.
- Controllo rapido: voce e versione affiancate, scarto degli errori ambigui, «Approva la scheda».
- Avvio possibile solo con: classi, 4 scadenze, schede pronte sufficienti, 9 schede assegnate a ogni studente.
- Una scheda (o un capitolo) aperta prima della scadenza della fase finisce il suo tempo; l'esito si calcola subito dopo.
- Registro della scrittura: tasti, cancellazioni, pause lunghe, inserimenti lunghi, tentativi di incollare, uscite dall'app; istantanee ogni 15 s per il replay.
