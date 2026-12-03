// A tiny seeded random source, so a game (and a screenshot) plays the same
// way every time for the same seed, while a fresh game still feels new.

/** Mulberry32: a small deterministic generator from a 32-bit seed. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle that draws only from the given generator. */
export function shuffle(list, random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

/** Pick `count` distinct items from `list` using the given generator. */
export function pickSome(list, count, random) {
  return shuffle(list, random).slice(0, count);
}
