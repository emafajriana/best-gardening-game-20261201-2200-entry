// A small seeded generator (mulberry32): the same seed always rolls the same weather,
// pests and weeds, so a screenshot scene is reproducible and a play-test is repeatable.

export function createRandom(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry from a weighted table of {weight} objects. */
export function weightedPick(random, table) {
  let total = 0;
  for (const entry of table) total += entry.weight;
  let roll = random() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return table[table.length - 1];
}
