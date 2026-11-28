// A tiny seeded random number generator (mulberry32) so a screenshot scene staged
// from a seed always plays out the same way, and two runs of the game agree.

export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    /** A value in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** true with probability `chance`. */
    chance(chance) {
      return this.next() < chance;
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
