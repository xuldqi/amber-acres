// A tiny seeded random source, so a screenshot scene (or a playtest) can be replayed exactly
// from its seed while a normal game just takes a fresh one.

/** Mulberry32: small, fast, and good enough for farm decoration and chicken wanderings. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + (max - min) * next();
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** Pick one entry of an array. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
