// Controlli su una ROM generata. Tutto viene riletto dai byte della ROM,
// senza usare i dati interni di randomize().
import { readFileSync } from 'node:fs';
import { CAVE_ITEMS, HEADER_SIZE } from '../src/data.js';
import { OW_ENTRANCES } from '../src/entrances.js';
import { ACCESS_ITEM, isBeatable } from '../src/logic.js';
import { LOCATIONS } from '../src/randomizer.js';
import { sha1Hex, verifyRom } from '../src/rom.js';
import { TELEPORT_YS, TELEPORT_YS_ORIGINAL, WHIRL_ROW, rowToY } from '../src/whirlwind.js';

// Ripetuti qui apposta (randomizer.js non li esporta): così il test è indipendente.
export const OW_ATTR_B = HEADER_SIZE + 99328 + 128;
export const WHIRLWIND_TABLE = 0x6020;
// WhirlwindPrevRoomIdList nel disassembly (Z_01.asm).
const WHIRLWIND_ORIGINAL = [0x36, 0x3B, 0x73, 0x44, 0x0A, 0x21, 0x41, 0x6C];

const FIXED_CAVES = ['C0', 'C4'];
// Oggetto obbligatorio e caverne che lo vendono: ne basta una con ingresso libero.
export const SHOPS = [
  { name: 'candela blu', item: 0x06, caves: [14] },
  { name: 'esca', item: 0x04, caves: [15, 16] },
  { name: 'bombe', item: 0x00, caves: [13] },
];

const CAVE = 16; // valore dell'attributo = 16 + numero della caverna; 1-9 = palazzo
const hex = (n) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`;
const isFixed = (e) => FIXED_CAVES.includes(e.vanilla);
const sorted = (values) => [...values].sort((a, b) => a - b).join(',');

export const entranceValue = (rom, screen) => rom[OW_ATTR_B + screen] >> 2;

// Carica la ROM indicata da ZELDA_ROM; errore se manca o non è la PRG0.
export async function loadRom() {
  const path = process.env.ZELDA_ROM;
  if (!path) throw new Error('Manca la ROM: ZELDA_ROM="/percorso/zelda.nes" npm test');
  const rom = new Uint8Array(readFileSync(path));
  const check = await verifyRom(rom);
  if (!check.ok) throw new Error(`${check.message} SHA-1 trovata: ${await sha1Hex(rom)}`);
  return rom;
}

// Dati della ROM di partenza su cui si basano gli altri controlli.
export function checkOriginal(rom) {
  const errors = [];
  for (let i = 0; i < 8; i++) {
    if (rom[WHIRLWIND_TABLE + i] !== WHIRLWIND_ORIGINAL[i]) errors.push(`vortice: schermata originale ${i + 1}`);
    if (rom[TELEPORT_YS + i] !== TELEPORT_YS_ORIGINAL[i]) errors.push(`vortice: altezza originale ${i + 1}`);
  }
  for (const e of OW_ENTRANCES) {
    const n = Number(e.vanilla.slice(1));
    const expected = e.vanilla[0] === 'L' ? n : CAVE + n;
    if (entranceValue(rom, e.screen) !== expected) errors.push(`ingressi: ${hex(e.screen)} non è ${e.vanilla}`);
  }
  for (const loc of LOCATIONS) {
    if ((rom[loc.offset] & 0x1F) !== loc.vanilla) errors.push(`oggetti: ${hex(loc.offset)}`);
  }
  for (const shop of SHOPS) {
    for (const cave of shop.caves) {
      const wares = [0, 1, 2].map((i) => rom[CAVE_ITEMS + cave * 3 + i] & 0x3F);
      if (!wares.includes(shop.item)) errors.push(`negozi: C${cave} non vende ${shop.name}`);
    }
  }
  return errors;
}

// Maschera dei bit che il randomizer può cambiare, per offset.
function allowedBits() {
  const allowed = new Map();
  for (const e of OW_ENTRANCES) if (!isFixed(e)) allowed.set(OW_ATTR_B + e.screen, 0xFC);
  for (const loc of LOCATIONS) allowed.set(loc.offset, 0x1F);
  for (let i = 0; i < 8; i++) {
    allowed.set(WHIRLWIND_TABLE + i, 0xFF);
    allowed.set(TELEPORT_YS + i, 0xFF);
  }
  return allowed;
}
const ALLOWED = allowedBits();

// Ritorna l'elenco degli errori, ognuno "controllo: dettaglio" (vuoto = tutto bene).
export function checkSeed(original, rom) {
  const errors = [];

  // Byte modificati solo nelle zone attese.
  if (rom.length !== original.length) errors.push(`byte: lunghezza ${rom.length}, attesa ${original.length}`);
  for (let i = 0; i < original.length; i++) {
    const changed = rom[i] ^ original[i];
    if (changed & ~(ALLOWED.get(i) ?? 0)) errors.push(`byte: modifica inattesa a ${hex(i)}`);
  }

  // Niente perso o duplicato.
  const values = (r) => OW_ENTRANCES.map((e) => entranceValue(r, e.screen));
  const items = (r) => LOCATIONS.map((l) => r[l.offset] & 0x1F);
  if (sorted(values(rom)) !== sorted(values(original))) errors.push('ingressi: palazzi o caverne persi o duplicati');
  if (sorted(items(rom)) !== sorted(items(original))) errors.push('oggetti: persi o duplicati');

  // Caverne fisse.
  for (const e of OW_ENTRANCES.filter(isFixed)) {
    if (entranceValue(rom, e.screen) !== entranceValue(original, e.screen)) {
      errors.push(`fisse: ${e.vanilla} non è più a ${hex(e.screen)}`);
    }
  }

  // Negozi obbligatori.
  for (const shop of SHOPS) {
    const free = OW_ENTRANCES.some(
      (e) => e.access.length === 0 && shop.caves.includes(entranceValue(rom, e.screen) - CAVE),
    );
    if (!free) errors.push(`negozi: nessun ingresso libero per ${shop.name}`);
  }

  // Palazzi e vortice.
  const levelAccess = {};
  for (let lv = 1; lv <= 9; lv++) {
    const found = OW_ENTRANCES.filter((e) => entranceValue(rom, e.screen) === lv);
    if (found.length !== 1) {
      errors.push(`palazzi: il palazzo ${lv} compare ${found.length} volte`);
      continue;
    }
    const [{ screen, access }] = found;
    levelAccess[lv] = access.map((a) => ACCESS_ITEM[a]).filter(Boolean);
    if (lv === 9) continue; // il vortice porta solo ai palazzi 1-8

    if (screen % 16 === 0) errors.push(`colonna: palazzo ${lv} in prima colonna (${hex(screen)})`);
    if (rom[WHIRLWIND_TABLE + lv - 1] !== screen - 1) errors.push(`schermata vortice: palazzo ${lv}`);
    const row = WHIRL_ROW[screen];
    if (row == null) errors.push(`atterraggio: palazzo ${lv} a ${hex(screen)}, nessuna riga valida`);
    else if (rom[TELEPORT_YS + lv - 1] !== rowToY(row)) errors.push(`altezza vortice: palazzo ${lv}`);
  }

  // Finibilità, solo se i palazzi ci sono tutti.
  if (Object.keys(levelAccess).length === 9) {
    const locations = LOCATIONS.map((l) => ({ level: l.level, item: rom[l.offset] & 0x1F }));
    if (!isBeatable(locations, levelAccess)) errors.push('finibilità: seed non finibile');
  }
  return errors;
}
