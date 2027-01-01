# Zelda 1 Randomizer

Randomizer web per *The Legend of Zelda* (NES). Funziona nel browser, su qualsiasi sistema operativo, Mac compreso.

## Come si usa

1. Apri la pagina e carica la tua ROM di *Legend of Zelda, The (USA)* PRG0 (SHA-1 `dab79c84934f9aa5db4e7dad390e5d0c12443fa2`).
2. Scegli un seed oppure lascia quello casuale.
3. Premi **Genera** e gioca il file `.nes` con qualsiasi emulatore.

La ROM non lascia mai il tuo computer e questo repository non contiene nessun file di Nintendo.

## Stato

Versione 0.3.2, prima quest. Corregge un errore di logica: in circa un seed su nove la partita non si poteva finire, perché l'arco era nel palazzo 8 dietro una Gohma, che si batte solo con le frecce, oppure lì c'era un oggetto necessario per arrivare all'arco. Questi seed ora danno una ROM diversa dalla 0.3.1; gli altri restano uguali.

Cosa fa:

- mescola i 10 oggetti principali dei palazzi 1-8 (arco, boomerang, boomerang magico, zattera, scala, flauto, bacchetta, candela rossa, libro, chiave magica);
- mescola palazzi e caverne tra tutti gli ingressi dell'overworld;
- il vortice del flauto porta alle nuove posizioni dei palazzi, con l'altezza d'arrivo ricalcolata per ogni schermata;
- ogni seed è generato con una logica di completabilità, che tiene conto sia degli oggetti sia degli ingressi (zattera, scala, flauto);
- i negozi che vendono candela blu, esca e bombe hanno sempre almeno un ingresso libero;
- restano fissi: la caverna iniziale con la spada di legno, le scale-scorciatoia, le frecce d'argento e l'anello rosso nel palazzo 9.

I requisiti sono stati ricavati dai dati della ROM e verificati con la guida di Nintendo Player n.5 (1992).

## Test

Servono Node.js 22 e la tua ROM PRG0; non c'è niente da installare.

```
ZELDA_ROM="/percorso/zelda.nes" SEEDS=1000 npm test
```

I test generano molti seed e controllano finibilità, posizione di palazzi e caverne, negozi, tabelle del vortice e byte modificati. La ROM viene solo letta.

## Riconoscimenti

Offset e struttura dei dati ricavati dal disassembly di [aldonunez/zelda1-disassembly](https://github.com/aldonunez/zelda1-disassembly).
