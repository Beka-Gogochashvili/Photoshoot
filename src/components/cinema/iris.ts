/**
 * The iris of the lens photograph, measured from it: nine blades, each edged by an arc of one radius. A blade turns about a pivot
 * under the rim, as in a real lens, so the hole is what all nine arcs leave free. Units are pixels of the photograph.
 */
export const BLADES = 9;
/** Radius of the glass the blades stand behind. */
export const GLASS = 285;
/** Size of the lens picture, and where the middle of the hole is in it (%). */
export const LENS = { width: 1033, height: 1072, x: 51.6, y: 51.31 };

const STEP = (2 * Math.PI) / BLADES;
const ARC = 249;
/** From the middle of the hole to the centre of an arc, closed and open. */
const CLOSED = 185;
const OPEN = 38;
const START = (110.2 * Math.PI) / 180;
/** The pivot is as far from the middle as from the arc's centre, so a turning blade passes the middle. */
const PIVOT = 285;
const swing = (distance: number) => 2 * Math.asin(distance / 2 / PIVOT);
const pivotAngle = START - Math.acos(CLOSED / 2 / PIVOT);
const pivot = [PIVOT * Math.cos(pivotAngle), PIVOT * Math.sin(pivotAngle)] as const;

const reach = (open: number) => CLOSED + (OPEN - CLOSED) * open;
/** Radius of the hole. */
export const holeRadius = (open: number) => ARC - reach(open);

/** One blade at `open` 0–1. Numbers only, so it can be tested without a browser. */
export function bladeShape(open: number) {
  const far = reach(open);
  const turn = swing(CLOSED) - swing(far);
  const [px, py] = pivot;
  const dx = CLOSED * Math.cos(START) - px;
  const dy = CLOSED * Math.sin(START) - py;
  /** Centre of the arc. */
  const x = px + dx * Math.cos(turn) - dy * Math.sin(turn);
  const y = py + dx * Math.sin(turn) + dy * Math.cos(turn);
  const at = Math.atan2(y, x);
  /** Where the arc meets the edge of the glass, as an angle round the middle. */
  const rim = at - Math.acos((GLASS ** 2 + far ** 2 - ARC ** 2) / (2 * GLASS * far));
  /** Corner of the hole, shared with the blade before. */
  const mid = at - STEP / 2;
  const tip = far * Math.cos(STEP / 2) - Math.sqrt(ARC ** 2 - (far * Math.sin(STEP / 2)) ** 2);
  return { turn, x, y, rim, corner: [tip * Math.cos(mid), tip * Math.sin(mid)] as const };
}

/** The same as canvas paths. `path(i)`: the visible part of blade i; `edge(i, out)`: its edge; `matrix(i)`: from closed to here. */
export function blade(open: number) {
  const { turn, x, y, rim, corner } = bladeShape(open);
  const rotated = (px: number, py: number, a: number) => [px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a)] as const;
  const arc = (path: Path2D, i: number, radius: number, back = false) => {
    const [cx, cy] = rotated(x, y, i * STEP);
    // Both ends of the arc: the corner this blade shares with the one before, or the next one's, and the edge of the glass.
    const [vx, vy] = rotated(...corner, (back ? i + 1 : i) * STEP);
    const end = rim + i * STEP;
    const from = Math.atan2(vy - cy, vx - cx);
    const to = Math.atan2(GLASS * Math.sin(end) - cy, GLASS * Math.cos(end) - cx);
    if (back) path.arc(cx, cy, radius, to, from, true);
    else path.arc(cx, cy, radius, from, to);
  };
  return {
    path(i: number) {
      const path = new Path2D();
      arc(path, i, ARC);
      path.arc(0, 0, GLASS, rim + i * STEP, rim + (i - 1) * STEP, true);
      arc(path, i - 1, ARC, true);
      path.closePath();
      return path;
    },
    edge(i: number, out: number) {
      const path = new Path2D();
      arc(path, i, ARC + out);
      return path;
    },
    matrix(i: number) {
      const [px, py] = rotated(...pivot, i * STEP);
      return new DOMMatrix().translate(px, py).rotate((turn * 180) / Math.PI).translate(-px, -py);
    },
  };
}
