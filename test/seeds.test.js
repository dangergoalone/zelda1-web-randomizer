// Genera molti seed dalla ROM vera e li controlla tutti.
//   ZELDA_ROM="/percorso/zelda.nes" SEEDS=1000 npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomize } from '../src/randomizer.js';
import { checkOriginal, checkSeed, loadRom } from './check-seed.js';

const COUNT = Number(process.env.SEEDS ?? 1000);
if (!Number.isInteger(COUNT) || COUNT < 1) throw new Error('SEEDS deve essere un intero maggiore di 0.');
const SEEDS = [...Array(COUNT).keys(), 4294967295];
const original = await loadRom(); // si ferma qui se non è la PRG0

test('la ROM di partenza ha i dati attesi', () => {
  assert.deepEqual(checkOriginal(original), []);
});

test(`${SEEDS.length} seed rispettano tutti i controlli`, (t) => {
  const failures = [];
  const seen = new Set();
  for (const seed of SEEDS) {
    try {
      const { rom } = randomize(original, { seed });
      failures.push(...checkSeed(original, rom).map((e) => `seed ${seed}: ${e}`));
      seen.add(Buffer.from(rom).toString('latin1'));
    } catch (err) {
      failures.push(`seed ${seed}: ${err.message}`);
    }
  }
  t.diagnostic(`ROM diverse tra loro: ${seen.size} su ${SEEDS.length}`);
  assert.equal(failures.length, 0, `${failures.length} errori, i primi:\n${failures.slice(0, 20).join('\n')}`);
});

test('stesso seed, stessa ROM', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    const a = randomize(original, { seed });
    const b = randomize(original, { seed });
    assert.ok(Buffer.from(a.rom).equals(Buffer.from(b.rom)), `seed ${seed}: ROM diverse`);
    assert.equal(a.spoiler, b.spoiler);
  }
});
