// Logica di completabilità, prima quest.
//
// Fonti: dati della ROM (ingressi, stanze, palazzi), guida Nintendo Player n.5,
// e una deduzione dal gioco originale: la scala si trova solo nel palazzo 4, quindi
// i palazzi 1-4 devono essere attraversabili senza scala. Per i palazzi 5-9 la scala
// viene considerata necessaria, per prudenza.
//
// Bombe, esca e candela blu si comprano nei negozi: sono sempre disponibili
// (il randomizer garantisce che i negozi giusti abbiano un ingresso libero).

export const ITEM = {
  ARCO: 0x0A, BOOMERANG: 0x1D, BOOMERANG_MAGICO: 0x1E, ZATTERA: 0x0C, SCALA: 0x0D,
  FLAUTO: 0x05, BACCHETTA: 0x10, CANDELA_ROSSA: 0x07, LIBRO: 0x11, CHIAVE_MAGICA: 0x0B,
};

// Requisiti degli ingressi che dipendono da oggetti mescolati.
export const ACCESS_ITEM = { raft: ITEM.ZATTERA, ladder: ITEM.SCALA, recorder: ITEM.FLAUTO };

// Cosa serve DENTRO ogni palazzo per raggiungerne gli oggetti.
const INSIDE = {
  1: [], 2: [], 3: [], 4: [],
  5: [ITEM.SCALA],
  6: [ITEM.SCALA, ITEM.ARCO],
  7: [ITEM.SCALA],
  8: [ITEM.SCALA],
  9: [ITEM.SCALA],
};

// Cosa serve in più per un singolo posto: 'palazzo:oggetto originale'.
const PLACE = {
  // Chiave magica del palazzo 8: la stanza prima si apre solo battendo la Gohma (frecce).
  [`8:${ITEM.CHIAVE_MAGICA}`]: [ITEM.ARCO],
};

// Cosa serve in più per prendere la triforce (o battere Ganon nel 9).
const FINISH = {
  1: [], 2: [], 3: [], 4: [], 5: [ITEM.FLAUTO], 6: [ITEM.ARCO], 7: [], 8: [],
  9: [ITEM.ARCO], // frecce d'argento fisse nel 9
};

const has = (owned, reqs) => reqs.every((r) => owned.has(r));

// locations: [{ level, vanilla, item }], item = oggetto messo al posto di vanilla;
// levelAccess: { level: [item, ...] } dall'ingresso.
export function isBeatable(locations, levelAccess = {}) {
  const enter = (lv) => [...(levelAccess[lv] || []), ...INSIDE[lv]];
  const reach = (loc) => [...enter(loc.level), ...(PLACE[`${loc.level}:${loc.vanilla}`] ?? [])];
  const owned = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const loc of locations) {
      if (!owned.has(loc.item) && has(owned, reach(loc))) {
        owned.add(loc.item);
        changed = true;
      }
    }
  }
  for (let lv = 1; lv <= 9; lv++) {
    if (!has(owned, [...enter(lv), ...FINISH[lv]])) return false;
  }
  return true;
}
