// Collega la pagina al randomizer.
import { readRomFile, verifyRom, downloadFile } from './rom.js';
import { randomize } from './randomizer.js';
import { randomSeed } from './rng.js';

const romInput = document.getElementById('rom-input');
const romStatus = document.getElementById('rom-status');
const options = document.getElementById('options');
const seedInput = document.getElementById('seed');
const seedRandom = document.getElementById('seed-random');
const spoilerCheck = document.getElementById('spoiler');
const generateBtn = document.getElementById('generate');
const result = document.getElementById('result');

let rom = null;

function setStatus(el, text, kind = '') {
  el.textContent = text;
  el.className = `status ${kind}`;
}

romInput.addEventListener('change', async () => {
  const file = romInput.files[0];
  if (!file) return;

  const bytes = await readRomFile(file);
  const check = await verifyRom(bytes);

  if (check.ok) {
    rom = bytes;
    setStatus(romStatus, check.message, 'ok');
    seedInput.value = randomSeed();
    options.hidden = false;
  } else {
    rom = null;
    setStatus(romStatus, check.message, 'error');
    options.hidden = true;
  }
});

seedRandom.addEventListener('click', () => {
  seedInput.value = randomSeed();
});

generateBtn.addEventListener('click', () => {
  if (!rom) return;

  const seed = Number(seedInput.value);
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
    setStatus(result, 'Il seed deve essere un numero intero tra 0 e 4294967295.', 'error');
    return;
  }

  let out;
  try {
    out = randomize(rom, { seed });
  } catch (err) {
    setStatus(result, err.message, 'error');
    return;
  }
  downloadFile(out.rom, `zelda-rando-${seed}.nes`);
  if (spoilerCheck.checked) {
    downloadFile(out.spoiler, `zelda-rando-${seed}-spoiler.txt`, 'text/plain');
  }
  setStatus(result, `Fatto! Seed ${seed}.`, 'ok');
});
