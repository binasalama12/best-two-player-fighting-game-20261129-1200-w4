// Cinder Bout — small seeded random source so staged scenes repeat exactly.

// mulberry32: a compact 32-bit generator with a decent spread.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return Math.floor(lo + next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    sign() { return next() < 0.5 ? -1 : 1; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
  };
}
