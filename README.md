# Zelda 1 Randomizer

Randomizer web per *The Legend of Zelda* (NES). Funziona nel browser, su qualsiasi sistema operativo, Mac compreso.

## Come si usa

1. Apri la pagina e carica la tua ROM di *Legend of Zelda, The (USA)* PRG0 (SHA-1 `dab79c84934f9aa5db4e7dad390e5d0c12443fa2`).
2. Scegli un seed oppure lascia quello casuale.
3. Premi **Genera** e gioca il file `.nes` con qualsiasi emulatore.

La ROM non lascia mai il tuo computer e questo repository non contiene nessun file di Nintendo.

## Stato

Versione 0.2, prima quest:

- mescola i 10 oggetti principali dei palazzi 1-8 (arco, boomerang, boomerang magico, zattera, scala, flauto, bacchetta, candela rossa, libro, chiave magica);
- ogni seed è garantito finibile da una logica di completabilità (zattera per il palazzo 4, flauto per il 5 e il 7, arco per il 6, scala per i palazzi 5-9);
- restano fissi: le spade nelle caverne, le frecce d'argento e l'anello rosso nel palazzo 9.

I requisiti sono stati ricavati dai dati della ROM e verificati con la guida di Nintendo Player n.5 (1992).

## Riconoscimenti

Offset e struttura dei dati ricavati dal disassembly di [aldonunez/zelda1-disassembly](https://github.com/aldonunez/zelda1-disassembly).
