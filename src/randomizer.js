// Mescolamento degli oggetti, prima quest, con logica di completabilità.
import { UW_ITEMS, ITEM_NAMES } from './data.js';
import { createRng } from './rng.js';
import { isBeatable } from './logic.js';

// Posti mescolati: gli oggetti principali dei palazzi 1-8.
// Le stanze sono state ricavate dai dati della ROM (maschera della mappa + cantine)
// e confrontate con la guida Nintendo Player n.5.
// Restano fissi: spade nelle caverne, frecce d'argento e anello rosso nel palazzo 9.
const UW16 = UW_ITEMS[0].offset; // blocco palazzi 1-6
const UW79 = UW_ITEMS[1].offset; // blocco palazzi 7-9

export const LOCATIONS = [
  { level: 1, offset: UW16 + 0x7F, vanilla: 0x0A }, // arco
  { level: 1, offset: UW16 + 0x44, vanilla: 0x1D }, // boomerang
  { level: 2, offset: UW16 + 0x4F, vanilla: 0x1E }, // boomerang magico
  { level: 3, offset: UW16 + 0x0F, vanilla: 0x0C }, // zattera
  { level: 4, offset: UW16 + 0x60, vanilla: 0x0D }, // scala
  { level: 5, offset: UW16 + 0x04, vanilla: 0x05 }, // flauto
  { level: 6, offset: UW16 + 0x75, vanilla: 0x10 }, // bacchetta
  { level: 7, offset: UW79 + 0x4A, vanilla: 0x07 }, // candela rossa
  { level: 8, offset: UW79 + 0x0F, vanilla: 0x0B }, // chiave magica
  { level: 8, offset: UW79 + 0x6F, vanilla: 0x11 }, // libro
];

const MASK = 0x1F; // nei dungeon l'oggetto occupa i 5 bit bassi
const MAX_TRIES = 10000;

// Ritorna { rom, spoiler }: una copia modificata della ROM e lo spoiler log.
export function randomize(original, { seed }) {
  const rom = new Uint8Array(original);

  for (const loc of LOCATIONS) {
    if ((rom[loc.offset] & MASK) !== loc.vanilla) {
      throw new Error('ROM inattesa: i dati degli oggetti non corrispondono alla PRG0.');
    }
  }

  const rng = createRng(seed);
  let items;
  let tries = 0;
  do {
    items = rng.shuffle(LOCATIONS.map((l) => l.vanilla));
    tries++;
    if (tries > MAX_TRIES) throw new Error('Nessun piazzamento valido trovato.');
  } while (!isBeatable(LOCATIONS.map((l, i) => ({ level: l.level, item: items[i] }))));

  const spoiler = [`Seed: ${seed}`, ''];
  LOCATIONS.forEach((loc, i) => {
    rom[loc.offset] = (rom[loc.offset] & ~MASK) | items[i];
    spoiler.push(`Palazzo ${loc.level}: ${ITEM_NAMES[items[i]]} (originale: ${ITEM_NAMES[loc.vanilla]})`);
  });

  return { rom, spoiler: spoiler.join('\n') };
}
