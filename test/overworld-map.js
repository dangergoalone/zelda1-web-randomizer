// Mappa dell'overworld decodificata dalla ROM e movimento di Link, prima quest.
// Ogni funzione segue una routine del disassembly di aldonunez, indicata accanto.
import { HEADER_SIZE } from '../src/data.js';

// Offset nel file di un indirizzo $8000-$BFFF in un banco da 16 KB.
const bank = (n, addr) => HEADER_SIZE + n * 0x4000 + (addr - 0x8000);

const LEVEL_BLOCK = HEADER_SIZE + 99328;
const ATTR_D = LEVEL_BLOCK + 3 * 128; // disposizione della schermata
const ATTR_F = LEVEL_BLOCK + 5 * 128; // bit 4-5: posizione della scala segreta
const SECRET_POSITIONS = HEADER_SIZE + 103168 + 0x29; // LevelInfo_ShortcutOrItemPosArray
const ROOM_LAYOUTS = HEADER_SIZE + 87064; // RoomLayoutsOW
const COLUMN_DIRECTORY = 0x19D1F; // ColumnDirectoryOW
const PRIMARY_SQUARES = 0x1698C; // PrimarySquaresOW
const SECONDARY_SQUARES = 0x169C4; // SecondarySquaresOW
const WALKABLE_TILES = 0x1EDFB; // WalkableTiles (9 tessere)
const ROOM_BOUNDS = 0x17064; // ObjectRoomBoundsOW: 4 limiti + prima tessera non calpestabile
const ARMOS_ROOMS = 0x10CC2; // SecretArmosRoomIds, poi SecretArmosXs (7 + 7)

export const COLUMNS = 16;
export const ROWS = 11;
const TILE_ROWS = ROWS * 2;
const FLOOR = 0x26;
const STAIRS = 0x70;
const ARMOS = 0xC0;
const POND_SCREEN = 0x42;
const POND_FIRST_UNWALKABLE = 0x99; // CueTransferPondPaletteRow
const FALSE_WALL_SCREEN = 0x1F;

// CheckTileObject: oggetto sulla casella e tessera con cui viene disegnato.
const TILE_OBJECTS = {
  0xE5: { kind: 'masso', tile: 0xC8 },
  0xE6: { kind: 'roccia', tile: 0xD8 },
  0xE7: { kind: 'albero', tile: 0xC4 },
  0xE8: { kind: 'lapide', tile: 0xBC },
  0xE9: { kind: 'armos', tile: 0xC0 },
  0xEA: { kind: 'armos', tile: 0xC0 },
};

export const firstUnwalkableTile = (rom) => rom[ROOM_BOUNDS + 4];

// WriteSquareOW: scrive le 4 tessere di una casella.
function writeSquare(rom, tiles, col, row, index, primary) {
  const s = SECONDARY_SQUARES + index * 4;
  const four = index >= 0x10
    ? [primary, primary + 1, primary + 2, primary + 3]
    : [rom[s], rom[s + 1], rom[s + 2], rom[s + 3]];
  const at = col * 2 * TILE_ROWS + row * 2;
  tiles[at] = four[0];
  tiles[at + 1] = four[1];
  tiles[at + TILE_ROWS] = four[2];
  tiles[at + TILE_ROWS + 1] = four[3];
}

// ChangePlayMapSquareOW: sostituisce una casella partendo dalla prima tessera.
function changeSquare(rom, tiles, col, row, tile) {
  let index = 0x10;
  if (tile < 0x27 || tile >= 0xF3) {
    for (index = 0x0E; index > 0 && rom[PRIMARY_SQUARES + index] !== tile;) index--;
  }
  writeSquare(rom, tiles, col, row, index, tile);
}

const tileAt = (tiles, col, row) => tiles[col * TILE_ROWS + row];

// LayoutRoomOW: tessere (32 colonne da 22) e oggetto speciale della schermata.
export function decodeScreen(rom, screen) {
  const layout = ROOM_LAYOUTS + (rom[ATTR_D + screen] & 0x7F) * COLUMNS;
  const tiles = new Uint8Array(COLUMNS * 2 * TILE_ROWS);
  let object = null;
  let repeat = 0;
  for (let col = 0; col < COLUMNS; col++) {
    const descriptor = rom[layout + col];
    const dir = COLUMN_DIRECTORY + (descriptor >> 4) * 2;
    let p = bank(5, rom[dir] | (rom[dir + 1] << 8));
    // Il bit alto segna l'inizio di una colonna: si cerca la n-esima.
    for (let left = descriptor & 0x0F; ; p++) {
      if (rom[p] & 0x80 && left-- === 0) break;
    }
    for (let row = 0; row < ROWS; row++) {
      const index = rom[p] & 0x3F;
      let primary = rom[PRIMARY_SQUARES + index];
      if (TILE_OBJECTS[primary]) {
        object = { ...TILE_OBJECTS[primary], col, row };
        primary = object.tile;
      }
      writeSquare(rom, tiles, col, row, index, primary);
      // Il bit 6 ripete la casella una volta.
      if (rom[p] & 0x40) repeat ^= 0x40;
      if (repeat === 0 || !(rom[p] & 0x40)) p++;
    }
  }
  return { screen, tiles, object };
}

// Regole di calpestabilità di una schermata in un certo momento.
function makeWorld(rom, screen, tiles, { firstUnwalkable = firstUnwalkableTile(rom), falseWall = true } = {}) {
  const always = rom.subarray(WALKABLE_TILES, WALKABLE_TILES + 9);
  const normalize = (tile) => (always.includes(tile) ? FLOOR : tile);

  // GetCollidableTile, Link fermo: una sola tessera.
  const still = (x, y) => normalize(tileAt(tiles, x >> 3, (y + 0x0B - 0x40) >> 3));

  // GetCollidingTileMoving per Link.
  const canMove = (x, y, dir) => {
    let ty = y + 0x0B;
    let tile;
    if (dir === 'up' || dir === 'down') {
      if (falseWall && screen === FALSE_WALL_SCREEN && x === 0x80 && y < 0x56) return true;
      if (dir === 'up') ty -= 8;
      else if (ty < 0xDD) ty += 8;
      const row = (ty - 0x40) >> 3;
      const col = x >> 3;
      // Conta la tessera col numero più alto tra le due colonne.
      tile = Math.max(tileAt(tiles, col, row), tileAt(tiles, col + 1, row));
    } else {
      let tx = x;
      if (dir === 'left' && x >= 0x10) tx -= 8;
      if (dir === 'right' && x < 0xF0) tx += 0x10;
      tile = tileAt(tiles, tx >> 3, (ty - 0x40) >> 3);
    }
    return normalize(tile) < firstUnwalkable;
  };

  // CheckWarps + HandleWarpOW: Link entra se è allineato sopra un ingresso.
  const isWarp = (x, y) => {
    if (x % (screen === 0x22 ? 8 : 16) !== 0 || (y & 0x0F) !== 0x0D) return false;
    const tile = still(x, y);
    return tile === 0x24 || tile === 0x88 || (tile >= 0x70 && tile < 0x74);
  };

  // Link ci sta: libere tutte e due le tessere sotto i piedi.
  const canStand = (x, y) => still(x, y) < firstUnwalkable && still(x + 8, y) < firstUnwalkable;

  return { canMove, isWarp, canStand };
}

const key = (x, y) => (x << 8) | y;
const STEPS = { up: [0, -8], down: [0, 8], left: [-8, 0], right: [8, 0] };

// Posizioni raggiungibili a passi di 8 pixel restando nella schermata.
// Gli ingressi fermano il cammino: lì Link entra.
function explore(world, starts) {
  const seen = new Set(starts.map(([x, y]) => key(x, y)));
  const queue = [...starts];
  let warp = null;
  for (const [x, y] of queue) {
    if (world.isWarp(x, y)) {
      warp ??= [x, y];
      continue;
    }
    for (const [dir, [dx, dy]] of Object.entries(STEPS)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx > 0xF0 || ny < 0x3D || ny > 0xDD) continue;
      if (seen.has(key(nx, ny)) || !world.canMove(x, y, dir)) continue;
      seen.add(key(nx, ny));
      queue.push([nx, ny]);
    }
  }
  return { seen, warp };
}

// Le statue toccate si svegliano e lasciano pavimento.
function withoutArmos(rom, tiles) {
  const open = tiles.slice();
  for (let col = 0; col < COLUMNS; col++) {
    for (let row = 0; row < ROWS; row++) {
      if (tileAt(tiles, col * 2, row * 2) === ARMOS) changeSquare(rom, open, col, row, FLOOR);
    }
  }
  return open;
}

// GetShortcutOrItemXYForRoom: casella dove appare la scala sotto masso o lapide.
function secretSquare(rom, screen) {
  const pos = rom[SECRET_POSITIONS + ((rom[ATTR_F + screen] >> 4) & 3)];
  return { col: pos >> 4, row: (pos & 0x0F) - 4 };
}

// Ingresso della schermata: come si apre e come verificare se un punto ci arriva.
// reach(x, y) ritorna true se da lì si raggiunge l'ingresso.
export function findEntrance(rom, screen) {
  const { tiles, object } = decodeScreen(rom, screen);
  const base = makeWorld(rom, screen, tiles);
  const hasWarp = (world) => {
    for (let x = 0; x <= 0xF0; x += 8) {
      for (let y = 0x3D; y <= 0xDD; y += 16) if (world.isWarp(x, y)) return true;
    }
    return false;
  };
  const simple = (kind, world) => ({
    kind, world: base, reach: (x, y) => explore(world, [[x, y]]).warp !== null,
  });

  if (hasWarp(base)) return simple('aperto', base);

  // Flauto sul laghetto: l'acqua si asciuga e appare la scala (RevealPondStairs).
  if (screen === POND_SCREEN) {
    const dry = tiles.slice();
    changeSquare(rom, dry, 6, 5, STAIRS);
    return simple('laghetto', makeWorld(rom, screen, dry, { firstUnwalkable: POND_FIRST_UNWALKABLE }));
  }

  // Statue: una lascia la scala (InitArmosOrFlyingGhini).
  for (let i = 1; i < 7; i++) {
    if (rom[ARMOS_ROOMS + i] !== screen) continue;
    const open = withoutArmos(rom, tiles);
    const col = rom[ARMOS_ROOMS + 7 + i] >> 4;
    if (tileAt(tiles, col * 2, 8) !== ARMOS) return null;
    changeSquare(rom, open, col, 4, STAIRS);
    return simple('armos', makeWorld(rom, screen, open));
  }

  if (!object) return null;
  const { kind, tile, col, row } = object;

  // Roccia e albero si aprono sul posto.
  if (kind === 'roccia' || kind === 'albero') {
    const open = tiles.slice();
    changeSquare(rom, open, col, row, kind === 'roccia' ? 0x24 : STAIRS);
    return simple(kind, makeWorld(rom, screen, open));
  }

  // Masso e lapide: si spingono in verticale di una casella, poi appare la scala.
  if (kind === 'masso' || kind === 'lapide') {
    const secret = secretSquare(rom, screen);
    const x = col * 16;
    const reach = (sx, sy) => {
      const { seen } = explore(base, [[sx, sy]]);
      return [1, -1].some((side) => { // 1 = Link sotto, spinge in su
        const y = 0x3D + (row + side) * 16;
        const end = row - side;
        if (!seen.has(key(x, y)) || end < 0 || end >= ROWS) return false;
        const open = tiles.slice();
        changeSquare(rom, open, col, row, FLOOR);
        changeSquare(rom, open, col, end, tile);
        changeSquare(rom, open, secret.col, secret.row, STAIRS);
        return explore(makeWorld(rom, screen, open), [[x, y]]).warp !== null;
      });
    };
    return { kind, world: base, reach };
  }
  return null;
}

// Moli della zattera (UpdateDock): X del molo per schermata, partenza a Y = $7D.
const DOCKS = { 0x3F: 0x60, 0x55: 0x80 };

// Schermate il cui ingresso si raggiunge camminando dalla schermata iniziale (0x77),
// senza scala. I labirinti (0x1B, 0x61) si considerano superabili; i nemici sono ignorati.
export function reachableEntrances(rom, screens, { raft = false, falseWall = true } = {}) {
  const worlds = new Map();
  const worldOf = (s) => {
    if (!worlds.has(s)) {
      const tiles = withoutArmos(rom, decodeScreen(rom, s).tiles);
      worlds.set(s, makeWorld(rom, s, tiles, { falseWall }));
    }
    return worlds.get(s);
  };
  const seen = new Map(); // schermata -> posizioni
  const queue = [];
  const add = (s, x, y) => {
    if (!seen.has(s)) seen.set(s, new Set());
    if (seen.get(s).has(key(x, y))) return;
    seen.get(s).add(key(x, y));
    queue.push([s, x, y]);
  };
  add(0x77, 0x80, 0x8D);
  for (const [s, x, y] of queue) {
    if (raft && x === DOCKS[s] && y === 0x7D) add(s - 16, x, 0xDD);
    for (const [dir, [dx, dy]] of Object.entries(STEPS)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx <= 0xF0 && ny >= 0x3D && ny <= 0xDD) {
        if (worldOf(s).canMove(x, y, dir)) add(s, nx, ny);
        continue;
      }
      // Bordo: si passa alla schermata vicina, dal lato opposto.
      const next = s + Math.sign(dx) + Math.sign(dy) * 16;
      if (next < 0 || next > 0x7F || (dx && next >> 4 !== s >> 4)) continue;
      if (dx) add(next, dx < 0 ? 0xF0 : 0, y);
      else add(next, x, dy < 0 ? 0xDD : 0x3D);
    }
  }
  return screens.filter((s) => {
    const entrance = findEntrance(rom, s);
    return entrance && [...(seen.get(s) ?? [])].some((k) => entrance.reach(k >> 8, k & 0xFF));
  });
}
