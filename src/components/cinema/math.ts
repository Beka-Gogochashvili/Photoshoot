export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
/** Smoothstep. */
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
/** Share of the way to go this frame, so easing feels the same at any frame rate. */
export const ease = (dt: number, ms: number) => 1 - Math.exp(-dt / ms);
