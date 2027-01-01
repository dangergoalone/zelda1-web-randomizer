// Mescolamento, prima quest: posizione di palazzi e caverne + oggetti dei palazzi,
// con logica di completabilità.
import { UW_ITEMS, ITEM_NAMES, HEADER_SIZE } from './data.js';
import { OW_ENTRANCES } from './entrances.js';
import { createRng } from './rng.js';
import { isBeatable, ACCESS_ITEM } from './logic.js';
import { WHIRL_ROW, rowToY, TELEPORT_YS, TELEPORT_YS_ORIGINAL } from './whirlwind.js';

// --- Oggetti dei palazzi ---------------------------------------------------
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
const ITEM_MASK = 0x1F;

// --- Ingressi dell'overworld -----------------------------------------------
// Attributo B delle schermate: i 6 bit alti dicono cosa c'è dietro l'ingresso
// (1-9 = palazzo, 16+N = caverna N).
const OW_ATTR_B = HEADER_SIZE + 99328 + 128;
// Tabella del vortice del flauto: per i palazzi 1-8, la schermata a sinistra dell'ingresso.
const WHIRLWIND_TABLE = 0x6020;

// Restano al loro posto: la caverna iniziale (spada di legno) e le scale-scorciatoia (caverna 4),
// che sono collegate tra loro.
const FIXED = (code) => code === 'C0' || code === 'C4';

// Negozi che devono avere un ingresso libero: candela blu (C14), esca (C15 o C16), bombe (C13).
const SHOP_RULES = [['C14'], ['C15', 'C16'], ['C13']];

const codeValue = (code) => (code[0] === 'L' ? Number(code.slice(1)) : 16 + Number(code.slice(1)));
const isFree = (e) => e.access.length === 0;

function shuffleEntrances(rng) {
  const movable = OW_ENTRANCES.filter((e) => !FIXED(e.vanilla));
  const codes = rng.shuffle(movable.map((e) => e.vanilla));
  const placement = new Map(OW_ENTRANCES.filter((e) => FIXED(e.vanilla)).map((e) => [e.screen, e.vanilla]));
  movable.forEach((e, i) => placement.set(e.screen, codes[i]));
  return placement;
}

function entrancesOk(placement) {
  for (const [screen, code] of placement) {
    // I palazzi 1-8 non nella prima colonna (serve la schermata a sinistra per il vortice).
    if (code[0] === 'L' && code !== 'L9' && screen % 16 === 0) return false;
    // I palazzi 1-8 solo dove il vortice può atterrare su una casella libera.
    if (code[0] === 'L' && code !== 'L9' && WHIRL_ROW[screen] == null) return false;
  }
  for (const rule of SHOP_RULES) {
    const ok = OW_ENTRANCES.some((e) => isFree(e) && rule.includes(placement.get(e.screen)));
    if (!ok) return false;
  }
  return true;
}

function levelAccess(placement) {
  const access = {};
  for (const e of OW_ENTRANCES) {
    const code = placement.get(e.screen);
    if (code[0] === 'L') {
      access[Number(code.slice(1))] = e.access.map((a) => ACCESS_ITEM[a]).filter(Boolean);
    }
  }
  return access;
}

const MAX_TRIES = 20000;

export function randomize(original, { seed }) {
  const rom = new Uint8Array(original);

  for (const loc of LOCATIONS) {
    if ((rom[loc.offset] & ITEM_MASK) !== loc.vanilla) {
      throw new Error('ROM inattesa: i dati degli oggetti non corrispondono alla PRG0.');
    }
  }
  for (const e of OW_ENTRANCES) {
    if (rom[OW_ATTR_B + e.screen] >> 2 !== codeValue(e.vanilla)) {
      throw new Error('ROM inattesa: i dati degli ingressi non corrispondono alla PRG0.');
    }
  }

  if (TELEPORT_YS_ORIGINAL.some((b, i) => rom[TELEPORT_YS + i] !== b)) {
    throw new Error('ROM inattesa: il codice del vortice non corrisponde alla PRG0.');
  }

  const rng = createRng(seed);
  let placement;
  let items;
  for (let tries = 0; ; tries++) {
    if (tries > MAX_TRIES) throw new Error('Nessun piazzamento valido trovato.');
    placement = shuffleEntrances(rng);
    if (!entrancesOk(placement)) continue;
    items = rng.shuffle(LOCATIONS.map((l) => l.vanilla));
    const locs = LOCATIONS.map((l, i) => ({ level: l.level, item: items[i] }));
    if (isBeatable(locs, levelAccess(placement))) break;
  }

  // Scrittura: ingressi.
  const levelScreens = {};
  for (const [screen, code] of placement) {
    const off = OW_ATTR_B + screen;
    rom[off] = (codeValue(code) << 2) | (rom[off] & 0x03);
    if (code[0] === 'L') levelScreens[Number(code.slice(1))] = screen;
  }
  // Scrittura: vortice del flauto.
  for (let lv = 1; lv <= 8; lv++) {
    rom[WHIRLWIND_TABLE + lv - 1] = levelScreens[lv] - 1;
    rom[TELEPORT_YS + lv - 1] = rowToY(WHIRL_ROW[levelScreens[lv]]);
  }
  // Scrittura: oggetti.
  LOCATIONS.forEach((loc, i) => {
    rom[loc.offset] = (rom[loc.offset] & ~ITEM_MASK) | items[i];
  });

  // Spoiler log.
  const coord = (s) => `${String.fromCharCode(65 + (s % 16))}-${Math.floor(s / 16) + 1}`;
  const spoiler = [`Seed: ${seed}`, '', 'PALAZZI'];
  for (let lv = 1; lv <= 9; lv++) {
    const e = OW_ENTRANCES.find((x) => x.screen === levelScreens[lv]);
    const IT = { bombs: 'bombe', candle: 'candela', bracelet: 'bracciale', raft: 'zattera', ladder: 'scala', recorder: 'flauto' };
    const how = e.access.length ? ` (serve: ${e.access.map((a) => IT[a]).join(', ')})` : '';
    spoiler.push(`Palazzo ${lv}: ${coord(levelScreens[lv])}${how}`);
  }
  spoiler.push('', 'OGGETTI');
  LOCATIONS.forEach((loc, i) => {
    spoiler.push(`Palazzo ${loc.level}: ${ITEM_NAMES[items[i]]} (originale: ${ITEM_NAMES[loc.vanilla]})`);
  });
  spoiler.push('', 'CAVERNE SPECIALI');
  const names = { C2: 'spada bianca', C3: 'spada magica', C8: 'lettera', C10: 'pozioni', C13: 'negozio bombe', C14: 'negozio candela', C15: 'negozio esca', C16: 'negozio anello blu/esca' };
  for (const [screen, code] of placement) if (names[code]) spoiler.push(`${names[code]}: ${coord(screen)}`);

  return { rom, spoiler: spoiler.join('\n') };
}
