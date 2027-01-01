// Prova dei controlli: rovina apposta una ROM buona e verifica che l'errore venga visto.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OW_ENTRANCES } from '../src/entrances.js';
import { ITEM } from '../src/logic.js';
import { LOCATIONS, randomize } from '../src/randomizer.js';
import { TELEPORT_YS } from '../src/whirlwind.js';
import { OW_ATTR_B, SHOPS, WHIRLWIND_TABLE, checkSeed, entranceValue, loadRom } from './check-seed.js';

const original = await loadRom();
const good = randomize(original, { seed: 1 }).rom;

// Scambia tra due offset solo i bit della maschera.
function swapBits(rom, a, b, mask) {
  const diff = (rom[a] ^ rom[b]) & mask;
  rom[a] ^= diff;
  rom[b] ^= diff;
}
const swapScreens = (rom, a, b) => swapBits(rom, OW_ATTR_B + a, OW_ATTR_B + b, 0xFC);
const screenOf = (rom, value) => OW_ENTRANCES.find((e) => entranceValue(rom, e.screen) === value).screen;

const CASES = [
  ['lunghezza del file', 'byte: lunghezza', (rom) => rom.slice(0, -1)],
  ['byte fuori zona', 'byte: modifica', (rom) => { rom[0x100] ^= 1; }],
  ['bit bassi di un ingresso', 'byte: modifica', (rom) => { rom[OW_ATTR_B + 0x0B] ^= 1; }],
  ['bit alti di un oggetto', 'byte: modifica', (rom) => { rom[LOCATIONS[0].offset] ^= 0x80; }],
  ['palazzo mancante', 'palazzi:', (rom) => { rom[OW_ATTR_B + screenOf(rom, 1)] = 31 << 2; }],
  ['ingresso duplicato', 'ingressi:', (rom) => { rom[OW_ATTR_B + screenOf(rom, 1)] = 31 << 2; }],
  ['oggetto duplicato', 'oggetti:', (rom) => {
    const [a, b] = LOCATIONS;
    rom[a.offset] = (rom[a.offset] & 0xE0) | (rom[b.offset] & 0x1F);
  }],
  ['C0 spostata', 'fisse: C0', (rom) => swapScreens(rom, 0x77, 0x75)],
  ['C4 spostata', 'fisse: C4', (rom) => swapScreens(rom, 0x1D, 0x75)],
  ['palazzo in prima colonna', 'colonna:', (rom) => swapScreens(rom, screenOf(rom, 1), 0x70)],
  ['palazzo senza atterraggio', 'atterraggio:', (rom) => swapScreens(rom, screenOf(rom, 1), 0x0E)],
  ['tabella del vortice', 'schermata vortice:', (rom) => { rom[WHIRLWIND_TABLE] ^= 1; }],
  ['altezza del vortice', 'altezza vortice:', (rom) => { rom[TELEPORT_YS + 7] ^= 0x10; }],
  ['scala dentro il palazzo 5', 'finibilità:', (rom) => {
    const ladder = LOCATIONS.find((l) => (rom[l.offset] & 0x1F) === ITEM.SCALA);
    swapBits(rom, ladder.offset, LOCATIONS.find((l) => l.level === 5).offset, 0x1F);
  }],
  ...SHOPS.map((shop) => [`negozio chiuso: ${shop.name}`, `negozi: nessun ingresso libero per ${shop.name}`, (rom) => {
    const sells = (e) => shop.caves.includes(entranceValue(rom, e.screen) - 16);
    for (const e of OW_ENTRANCES.filter((x) => x.access.length === 0 && sells(x))) {
      const closed = OW_ENTRANCES.find((x) => x.access.length > 0 && !sells(x));
      swapScreens(rom, e.screen, closed.screen);
    }
  }]),
];

test('la ROM di partenza dei casi è buona', () => {
  assert.deepEqual(checkSeed(original, good), []);
});

for (const [name, expected, corrupt] of CASES) {
  test(`errore riconosciuto: ${name}`, () => {
    const copy = good.slice();
    const rom = corrupt(copy) ?? copy;
    const errors = checkSeed(original, rom);
    assert.ok(errors.some((e) => e.startsWith(expected)), `atteso "${expected}", trovati: ${errors.join('; ') || 'nessuno'}`);
  });
}
