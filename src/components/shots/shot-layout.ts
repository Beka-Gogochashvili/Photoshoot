import type { CSSProperties } from "react";

/** Width divided by height on the wall: very wide and very tall photographs are cropped. */
export const shape = (ratio: number) => Math.min(1.45, Math.max(0.7, ratio));
/** Every second column of the full wall starts this much lower, in column widths. */
const STAGGER = 0.115;

/**
 * Masonry without measuring: each photograph goes to the shortest column. CSS gets a place for 2, 3 and 4 columns and picks by
 * screen width: --cN the column, --tN the height above it in column widths, --gN the gaps above it. The same --tN and --gN
 * for the wall are its full height.
 */
export function layout(ratios: number[], all: boolean) {
  const wall: Record<string, number> = {};
  const tiles = ratios.map((ratio) => ({ "--r": shape(ratio) }) as Record<string, number>);
  for (const n of [2, 3, 4]) {
    const columns = Array.from({ length: n }, () => ({ top: 0, count: 0 }));
    const start = (c: number) => (all && c % 2 ? STAGGER : 0);
    // A gap is about 1/25 of a column.
    const height = (c: number) => start(c) + columns[c].top + columns[c].count / 25;
    const order = columns.map((_, c) => c);
    for (const [i, ratio] of ratios.entries()) {
      const c = order.reduce((a, b) => (height(b) < height(a) ? b : a));
      Object.assign(tiles[i], { [`--c${n}`]: c, [`--t${n}`]: +(start(c) + columns[c].top).toFixed(4), [`--g${n}`]: columns[c].count });
      columns[c].top += 1 / shape(ratio);
      columns[c].count++;
    }
    const tallest = order.filter((c) => columns[c].count).reduce((a, b) => (height(b) > height(a) ? b : a), 0);
    wall[`--t${n}`] = ratios.length ? +(start(tallest) + columns[tallest].top).toFixed(4) : 0;
    wall[`--g${n}`] = Math.max(0, columns[tallest].count - 1);
  }
  return { wall: wall as CSSProperties, tiles: tiles as CSSProperties[] };
}
