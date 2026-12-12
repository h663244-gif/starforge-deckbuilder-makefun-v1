// Seeded RNG (mulberry32) plus the shuffling and picking the run uses.
// The same seed always builds the same map, enemies and draws.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleDeck(random, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const t = list[i]; list[i] = list[j]; list[j] = t;
  }
  return list;
}

export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function sampleDistinct(random, list, count) {
  const pool = list.slice();
  shuffleDeck(random, pool);
  return pool.slice(0, count);
}
