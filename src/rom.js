// Lettura, verifica e download della ROM.
import { PRG0_SHA1 } from './data.js';

export async function readRomFile(file) {
  return new Uint8Array(await file.arrayBuffer());
}

export async function sha1Hex(bytes) {
  const hash = await crypto.subtle.digest('SHA-1', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Ritorna { ok, sha1, message }.
export async function verifyRom(bytes) {
  const sha1 = await sha1Hex(bytes);
  if (sha1 === PRG0_SHA1) return { ok: true, sha1, message: 'ROM PRG0 verificata.' };
  return {
    ok: false,
    sha1,
    message: 'ROM non riconosciuta: serve "Legend of Zelda, The (USA)" PRG0, senza modifiche.',
  };
}

export function downloadFile(bytes, fileName, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  // Su Safari e Firefox revocare subito l'URL può interrompere il download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
