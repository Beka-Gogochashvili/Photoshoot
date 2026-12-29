/**
 * Signed distance of sleeve `i` from the middle of a ring of `count`; negative is left.
 * The ring closes halfway between two resting places, so with few sleeves none of them ever rests on the join.
 */
export function ringPlace(i: number, position: number, count: number) {
  const first = 0.5 - Math.ceil(count / 2);
  return ((((i - position - first) % count) + count) % count) + first;
}

/** Up to 7 sleeves the join is in view: the sleeve crossing it fades out at one end and in at the other. */
export function joinOpacity(place: number, count: number) {
  if (count > 7) return 1;
  const first = 0.5 - Math.ceil(count / 2);
  return Math.min(1, 2 * Math.min(place - first, first + count - place));
}
