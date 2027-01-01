// Arrivo del vortice: WHIRL_ROW confrontata con la mappa decodificata dalla ROM.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OW_ENTRANCES } from '../src/entrances.js';
import { randomize } from '../src/randomizer.js';
import { TELEPORT_YS, WHIRL_ROW, rowToY } from '../src/whirlwind.js';
import { WHIRLWIND_TABLE, loadRom } from './check-seed.js';
import { ROWS, findEntrance, firstUnwalkableTile, reachableEntrances } from './overworld-map.js';

const LANDING_X = 0x80;
const SEEDS = Number(process.env.SEEDS ?? 1000);
const rom = await loadRom();
const hex = (n) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`;
const screens = OW_ENTRANCES.map((e) => e.screen);
const entrances = new Map(screens.map((s) => [s, findEntrance(rom, s)]));

// Problema dell'arrivo a una certa altezza, o null se va bene.
function landingProblem(screen, y) {
  const { world, reach } = entrances.get(screen);
  if (!world.canStand(LANDING_X, y)) return 'casella non calpestabile';
  if (world.isWarp(LANDING_X, y)) return 'sopra un ingresso';
  if (!reach(LANDING_X, y)) return "ingresso non raggiungibile dal punto d'arrivo";
  return null;
}

test('prima tessera non calpestabile: $89 (ObjectRoomBoundsOW)', () => {
  assert.equal(firstUnwalkableTile(rom), 0x89);
});

test('ogni ingresso si trova nella mappa e si apre come dice entrances.js', () => {
  const kinds = {
    bombs: ['roccia'], candle: ['albero'], bracelet: ['masso'], recorder: ['laghetto'], raft: ['aperto'],
    '': ['aperto', 'armos', 'lapide'],
  };
  for (const e of OW_ENTRANCES) {
    const kind = entrances.get(e.screen)?.kind;
    assert.ok(kinds[e.access.join()]?.includes(kind), `${hex(e.screen)}: ${kind}, access [${e.access}]`);
  }
});

test('a piedi dalla partenza si arriva a tutti gli ingressi tranne quelli con la zattera', () => {
  const needRaft = OW_ENTRANCES.filter((e) => e.access.includes('raft')).map((e) => e.screen);
  assert.deepEqual(needRaft, [0x2F, 0x45]);
  const onFoot = reachableEntrances(rom, screens);
  assert.deepEqual(screens.filter((s) => !onFoot.includes(s)), needRaft);
  assert.deepEqual(reachableEntrances(rom, screens, { raft: true }), screens);
});

test('P-1 (0x0F) si raggiunge solo dal muro finto di 0x1F', () => {
  const noWall = reachableEntrances(rom, screens, { raft: true, falseWall: false });
  assert.deepEqual(screens.filter((s) => !noWall.includes(s)), [0x0F]);
});

test('K-2 (0x1A): ingresso sotto la cascata', () => {
  assert.ok(entrances.get(0x1A).world.isWarp(0x60, rowToY(4)));
});

test('C-5 (0x42): ingresso chiuso finché il laghetto è pieno', () => {
  const { kind, world, reach } = entrances.get(0x42);
  assert.equal(kind, 'laghetto');
  assert.ok(!world.canStand(0x60, rowToY(5)));
  assert.ok(reach(LANDING_X, rowToY(8)));
});

// Controprova del modello: le altezze originali del gioco devono risultare buone.
test('gli arrivi originali del gioco sono validi', () => {
  for (let lv = 1; lv <= 8; lv++) {
    const screen = rom[WHIRLWIND_TABLE + lv - 1] + 1;
    assert.equal(landingProblem(screen, rom[TELEPORT_YS + lv - 1]), null, `palazzo ${lv} a ${hex(screen)}`);
  }
});

test('ogni riga di WHIRL_ROW è calpestabile e porta all\'ingresso', () => {
  const wrong = screens.filter((s) => WHIRL_ROW[s] != null)
    .map((s) => [s, landingProblem(s, rowToY(WHIRL_ROW[s]))])
    .filter(([, problem]) => problem)
    .map(([s, problem]) => `${hex(s)} riga ${WHIRL_ROW[s]}: ${problem}`);
  assert.deepEqual(wrong, []);
});

test('dove WHIRL_ROW è null non c\'è davvero nessuna riga sicura', () => {
  const nulls = screens.filter((s) => WHIRL_ROW[s] == null);
  assert.deepEqual(nulls, [0x0E, 0x1D, 0x23, 0x4B, 0x62, 0x75]);
  for (const s of nulls) {
    for (let row = 0; row < ROWS; row++) {
      assert.notEqual(landingProblem(s, rowToY(row)), null, `${hex(s)} riga ${row} sarebbe buona`);
    }
  }
});

test(`${SEEDS} seed: il vortice scritto nella ROM arriva bene in ogni palazzo 1-8`, () => {
  const known = new Map();
  const failures = [];
  for (let seed = 0; seed < SEEDS; seed++) {
    const out = randomize(rom, { seed }).rom;
    for (let lv = 1; lv <= 8; lv++) {
      const screen = out[WHIRLWIND_TABLE + lv - 1] + 1;
      const y = out[TELEPORT_YS + lv - 1];
      const id = (screen << 8) | y;
      if (!known.has(id)) known.set(id, landingProblem(screen, y));
      if (known.get(id)) failures.push(`seed ${seed}, palazzo ${lv} a ${hex(screen)}: ${known.get(id)}`);
    }
  }
  assert.deepEqual(failures, []);
});
