// Dati della ROM di The Legend of Zelda (USA) PRG0.
// Fonte: disassembly di aldonunez (github.com/aldonunez/zelda1-disassembly).
// Gli offset sono nel file .nes, quindi includono i 16 byte di header.

export const HEADER_SIZE = 16;

// SHA-1 del dump PRG0 verificato (No-Intro / TASVideos).
export const PRG0_SHA1 = 'dab79c84934f9aa5db4e7dad390e5d0c12443fa2';

// Ogni "level block" è lungo 768 byte: 6 tabelle (A-F) da 128 byte.
// Gli oggetti stanno nella tabella E (offset +512).
const LEVEL_BLOCK_OW = 99328;     // overworld (caverne)
const LEVEL_BLOCK_UW1Q1 = 100096; // dungeon 1-6, prima quest
const LEVEL_BLOCK_UW2Q1 = 100864; // dungeon 7-9, prima quest
const TABLE_E = 512;

// Caverne: 3 slot oggetto per caverna. Low 6 bit = ID oggetto, high 2 bit = flag.
export const CAVE_ITEMS = HEADER_SIZE + LEVEL_BLOCK_OW + TABLE_E;

// Dungeon: 1 byte per stanza. Low 5 bit = ID oggetto (3 = nessun oggetto).
export const UW_ITEMS = [
  { name: 'Dungeon 1-6', offset: HEADER_SIZE + LEVEL_BLOCK_UW1Q1 + TABLE_E },
  { name: 'Dungeon 7-9', offset: HEADER_SIZE + LEVEL_BLOCK_UW2Q1 + TABLE_E },
];
export const ROOMS_PER_BLOCK = 128;
export const UW_NO_ITEM = 0x03;

// Nomi degli oggetti per ID. Quelli con "?" sono dedotti dallo slot
// di inventario e vanno confermati coi test.
export const ITEM_NAMES = {
  0x00: 'Bombe',
  0x01: 'Spada di legno',
  0x02: 'Spada bianca',
  0x03: 'Spada magica',
  0x04: 'Esca',
  0x05: 'Flauto',
  0x06: 'Candela blu',
  0x07: 'Candela rossa',
  0x08: 'Frecce di legno',
  0x09: "Frecce d'argento",
  0x0A: 'Arco',
  0x0B: 'Chiave magica',
  0x0C: 'Zattera',
  0x0D: 'Scala',
  0x0E: 'Triforce del Potere?',
  0x0F: '5 rupie',
  0x10: 'Bacchetta magica',
  0x11: 'Libro',
  0x12: 'Anello blu',
  0x13: 'Anello rosso',
  0x14: 'Bracciale',
  0x15: 'Lettera',
  0x16: 'Bussola',
  0x17: 'Mappa',
  0x18: 'Rupia',
  0x19: 'Chiave',
  0x1A: 'Contenitore di cuore',
  0x1B: 'Frammento di Triforce',
  0x1C: 'Scudo magico',
  0x1D: 'Boomerang',
  0x1E: 'Boomerang magico',
  0x1F: 'Pozione blu',
  0x20: 'Pozione rossa',
  0x21: 'Orologio',
  0x22: 'Cuore',
  0x23: 'Fata?',
  0x3F: '(nessuno)',
};

// Oggetti "importanti" da mescolare nella prima versione.
// Tutti hanno ID <= 0x1F, quindi entrano anche negli slot dei dungeon (5 bit).
export const MAJOR_ITEMS = new Set([
  0x01, 0x02, 0x03, // spade
  0x05,             // flauto
  0x07,             // candela rossa
  0x09, 0x0A,       // frecce d'argento, arco
  0x0B,             // chiave magica
  0x0C, 0x0D,       // zattera, scala
  0x10, 0x11,       // bacchetta, libro
  0x13,             // anello rosso
  0x1D, 0x1E,       // boomerang
]);
