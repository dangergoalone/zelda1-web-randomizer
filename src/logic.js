// Logica di completabilità, prima quest (v1).
//
// Fonti: dati della ROM (ingressi, stanze, palazzi), guida Nintendo Player n.5,
// e una deduzione dal gioco originale: dato che la scala si trova solo nel
// palazzo 4 e il palazzo 4 si raggiunge solo con la zattera del palazzo 3,
// i palazzi 1-3 devono essere finibili senza scala. Per i palazzi 5-9 la scala
// viene considerata necessaria, per prudenza.
//
// Bombe, esca e candela blu si comprano nei negozi: sono sempre disponibili.

export const ITEM = {
  ARCO: 0x0A, BOOMERANG: 0x1D, BOOMERANG_MAGICO: 0x1E, ZATTERA: 0x0C, SCALA: 0x0D,
  FLAUTO: 0x05, BACCHETTA: 0x10, CANDELA_ROSSA: 0x07, LIBRO: 0x11, CHIAVE_MAGICA: 0x0B,
};

// Cosa serve per raggiungere gli oggetti dentro ogni palazzo.
const ENTER = {
  1: [], 2: [], 3: [],
  4: [ITEM.ZATTERA],
  5: [ITEM.SCALA],
  6: [ITEM.SCALA, ITEM.ARCO],
  7: [ITEM.FLAUTO, ITEM.SCALA],
  8: [ITEM.SCALA],
};

// Cosa serve per prendere la triforce di ogni palazzo (oltre a ENTER).
const FINISH = {
  1: [], 2: [], 3: [], 4: [], 5: [ITEM.FLAUTO], 6: [ITEM.ARCO], 7: [], 8: [],
};

const has = (owned, reqs) => reqs.every((r) => owned.has(r));

// locations: [{ level, item }] dopo il piazzamento.
export function isBeatable(locations) {
  const owned = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const loc of locations) {
      if (!owned.has(loc.item) && has(owned, ENTER[loc.level])) {
        owned.add(loc.item);
        changed = true;
      }
    }
  }
  for (let lv = 1; lv <= 8; lv++) {
    if (!has(owned, [...ENTER[lv], ...FINISH[lv]])) return false;
  }
  // Palazzo 9: 8 triforce, bombe (sempre), scala; Ganon: arco + frecce d'argento (fisse nel 9).
  return has(owned, [ITEM.SCALA, ITEM.ARCO]);
}
