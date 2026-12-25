/** Shortest signed distance from `position` to item `i` on a ring of `count` items: 0 is the middle, negative is left. */
export const ringOffset = (i: number, position: number, count: number) => {
  const half = count / 2;
  return ((((i - position + half) % count) + count) % count) - half;
};

/** The item at the middle for a position that may have turned past either end many times. */
export const ringIndex = (position: number, count: number) => ((Math.round(position) % count) + count) % count;
