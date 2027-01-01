// Palazzo 8: la chiave magica sta nella cantina 0x0F. Ci si arriva solo dalla stanza 0x1F,
// e in 0x1F solo dalla serranda est di 0x1E, che si apre battendo la Gohma: servono le frecce.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBeatable, ITEM } from '../src/logic.js';
import { LOCATIONS, randomize } from '../src/randomizer.js';
import { loadRom } from './check-seed.js';

const original = await loadRom();
const KEY = LOCATIONS.findIndex((l) => l.level === 8 && l.vanilla === ITEM.CHIAVE_MAGICA);
const BOW = LOCATIONS.findIndex((l) => l.vanilla === ITEM.ARCO);

// Oggetti originali, con quello della chiave magica scambiato con quello del posto i.
function swapWithKey(i) {
  const items = LOCATIONS.map((l) => l.vanilla);
  [items[KEY], items[i]] = [items[i], items[KEY]];
  return LOCATIONS.map((l, n) => ({ ...l, item: items[n] }));
}

test('i dati della ROM: nel palazzo 8 la chiave magica sta dietro la Gohma', () => {
  const attr = (table, room) => original[LOCATIONS[KEY].offset - 0x0F - 4 * 128 + table * 128 + room];
  const door = { N: (r) => attr(0, r) >> 5, S: (r) => (attr(0, r) >> 2) & 7, W: (r) => attr(1, r) >> 5, E: (r) => (attr(1, r) >> 2) & 7 };
  assert.deepEqual([attr(0, 0x0F), attr(1, 0x0F)], [0x1F, 0x1F], 'la cantina porta solo a 0x1F');
  assert.deepEqual([door.N(0x1F), door.S(0x1F), door.E(0x1F)], [1, 1, 1], '0x1F ha muri a nord, sud ed est');
  assert.equal(door.E(0x1E), 7, 'serranda a est di 0x1E');
  assert.equal(attr(5, 0x1E) & 7, 1, 'si apre quando i nemici sono morti');
  assert.equal(attr(2, 0x1E) & 0x3F, 0x33, 'il nemico è la Gohma');
  assert.equal(attr(3, 0x1E) & 0x80, 0, 'numero del nemico senza bit alto');
});

test("l'arco al posto della chiave magica del palazzo 8 rende il seed non finibile", () => {
  assert.equal(isBeatable(swapWithKey(KEY)), true, 'oggetti originali');
  assert.equal(isBeatable(swapWithKey(BOW)), false);
});

test("nemmeno un oggetto che serve per arrivare all'arco può stare lì", () => {
  const locations = swapWithKey(LOCATIONS.findIndex((l) => l.vanilla === ITEM.ZATTERA));
  assert.equal(isBeatable(locations), true, 'arco raggiungibile senza zattera');
  assert.equal(isBeatable(locations, { 1: [ITEM.ZATTERA] }), false, 'arco nel palazzo 1, dietro la zattera');
});

test("il seed 2 e gli altri non mettono l'arco dietro la Gohma", () => {
  const bad = [];
  for (let seed = 0; seed < 1000; seed++) {
    const { rom } = randomize(original, { seed });
    if ((rom[LOCATIONS[KEY].offset] & 0x1F) === ITEM.ARCO) bad.push(seed);
  }
  assert.deepEqual(bad, []);
});
