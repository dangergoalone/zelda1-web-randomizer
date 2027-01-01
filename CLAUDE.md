# Zelda 1 Web Randomizer — regole del progetto

Randomizer web per The Legend of Zelda (NES), in JavaScript puro (moduli ES), gira nel browser. Autore: Tommaso Venza (dangergoalone). Rispondi sempre in italiano.

## Regole di lavoro
- ROM base: Legend of Zelda, The (USA) PRG0, SHA-1 dab79c84934f9aa5db4e7dad390e5d0c12443fa2. Gli offset nel file includono i 16 byte di header.
- Fonte dei dati: disassembly di aldonunez (github.com/aldonunez/zelda1-disassembly), da clonare in ext/ (cartella ignorata da git).
- Prima di proporre una patch alla ROM, segui nel disassembly TUTTO il flusso del codice coinvolto, dall'inizio alla fine, non solo il pezzo che sembra giusto.
- Con ogni ROM di test, dì chiaramente cosa è VERIFICATO nel codice e cosa è solo un'IPOTESI da provare in gioco.
- Niente dettagli di gioco detti a memoria: verifica nel disassembly o dì che non lo sai.
- Prima di consegnare una ROM, fai girare i test automatici su molti seed (finibilità, ingressi, vortice su caselle libere).
- Mai ROM (.nes) nel repo, mai link a ROM.
- Proponi prima le modifiche e aspetta l'ok di Tommaso; non cambiare le sue scelte.
- Niente push: commit e push li decide Tommaso.

## Stato
- v0.3.2: prima quest; oggetti dei palazzi 1-8 mescolati con logica di completabilità; palazzi e caverne mescolati tra tutti gli ingressi; tabella del vortice (0x6020) e altezze d'arrivo TeleportYs (0x6129) riscritte; frecce d'argento e anello rosso fissi nel palazzo 9. Il posto della chiave magica nel palazzo 8 richiede l'arco (Gohma nella stanza 0x1E): prima della 0.3.2 circa l'11,7% dei seed non si poteva finire.

## Casi speciali della mappa
Passaggi che sembrano ostacoli ma non lo sono, o che chiedono un oggetto. VERIFICATI nel disassembly e sulla ROM (`test/overworld-map.js`), salvo dove indicato.
- 0x0F (P-1): libero, ma ci si arriva solo da 0x1F passando in una roccia attraversabile. Il passaggio invisibile sta in 0x1F (Z_07, `GetCollidableTile`): con X = $80 e Y < $56, muovendosi in verticale, il gioco considera libera qualsiasi tessera. In 0x0F la scala e l'ingresso sono visibili.
- 0x1A (K-2): libero. L'ingresso è sotto la cascata: il fondo della cascata è la tessera $88, calpestabile (la soglia è $89) e trattata come ingresso da `HandleWarpOW`.
- 0x42 (C-5): il laghetto si svuota col flauto (`UpdateFluteSecret`): la soglia sale a $99, l'acqua diventa calpestabile e appare la scala. Nella prima quest qui il flauto non chiama il vortice.
- 0x2F e 0x45: raggiungibili solo con la zattera, dai moli di 0x3F e 0x55 (`UpdateDock`).
- 0x1D, 0x4B, 0x75: un ostacolo separa la colonna centrale dall'ingresso, quindi niente palazzi 1-8 (`null` in `WHIRL_ROW`).
- Seconda quest (non ancora supportata): ci sono muri invisibili attraversabili. Lo dice Tommaso; nei dati dei palazzi le porte "false wall" sono molte di più che nella prima. Da studiare prima di supportarla.

### Vortice del flauto
- Il bug (v0.2): suonando il flauto Tommaso è atterrato in mezzo agli alberi, perché i palazzi erano stati spostati ma l'altezza d'arrivo era rimasta quella originale.
- Prima correzione, sbagliata: un hook che scriveva ObjY nel momento in cui si suona il flauto. Non ha funzionato.
- Correzione giusta (testata in gioco, atterraggio sul sentiero): all'arrivo il gioco legge `TeleportYs` (0x6129, un byte per palazzo) in `CheckInitWhirlwindAndBeginUpdate` → `InitWhirlwind`, e Link scende a X = $80. `randomizer.js` scrive lì `rowToY(WHIRL_ROW[schermata])`.
- `WHIRL_ROW` deve essere una riga calpestabile nella colonna centrale (X = $80) e da cui si arriva a piedi all'ingresso. Lo controlla `test/whirlwind.test.js`.
- Lezione: prima di ogni patch seguire tutto il flusso nel disassembly e dire cosa è verificato e cosa è ipotesi.

## Specifica fissata: modalità dangerGoAlone (non cambiarla senza il suo ok)
- Si attiva registrando il file come DANGER o ALONE (stesso punto del controllo del nome ZELDA in Z_02).
- DANGER: partita normale con la spada, e alla fine l'Ombra di Link.
- ALONE: senza spada, la bacchetta come arma, e alla fine l'Ombra di Link.
- Nella selezione file accanto a Link: bacchetta (DANGER), bacchetta di un altro colore, es. rossa (ALONE), al posto della spada che il gioco disegna per la 2ª quest.
- L'Ombra di Link: si muove a specchio del giocatore, spara palline di energia (ShootFireball) una alla volta, nella sua stanza nessun altro nemico, muore con la freccia d'argento.
- Il gioco NON deve sfarfallare: è un requisito.
- Per i test: ROM di prova con l'Ombra vicino all'inizio e arco/frecce d'argento iniziali.
