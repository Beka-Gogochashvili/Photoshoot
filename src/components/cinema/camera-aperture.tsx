"use client";

import { useEffect, useId, useRef, type SVGProps } from "react";
import { smooth } from "@/components/cinema/math";
import { joinScene } from "@/components/cinema/scene";

const STEEL = ["#08090b", "#4a505d", "#161a22", "#040507", "#24232a", "#9f7953", "#121317"];
const FACET = ["#040506", "#16181d", "#656d79", "#272b31", "#0c0e10", "#262936", "#060607"];
const GLINT = ["#79a8ef", "#dcf3ff", "#fce1ac", "#689fea"];
/** The light falls from one side, so each of the eight blades reflects its own part of the room. */
const BLADES = [
  ["#201f28", "#494348", "#ac7750", "#ffd28a", "#68482d", "#16151b"],
  ["#0c0f16", "#302c32", "#716052", "#ca9051", "#362a23", "#131318"],
  ["#07090e", "#191b24", "#272830", "#534233", "#342c2a", "#0e1118"],
  ["#0a0c12", "#44332a", "#c78b55", "#72482e", "#201c20", "#141318"],
  ["#18161b", "#815335", "#f7c887", "#96734e", "#3c3638", "#1c1a1b"],
  ["#13161b", "#353442", "#9496a4", "#41424b", "#21212c", "#0a0b12"],
  ["#10161f", "#363d4b", "#a1afc8", "#565966", "#232734", "#11131c"],
  ["#14161b", "#4f5869", "#8795b0", "#b48765", "#614632", "#191a1f"],
];
/** Rings of the barrel from the outside in: radius, then a colour or the name of a gradient. */
const RINGS: [number, string][] = [
  [246, "steel"], [242, "#07080a"], [237, "facet"], [230, "#020305"], [227, "#0c0d10"], [199, "steel"], [196, "#08080c"],
  [191, "facet"], [186, "#080a0f"], [181, "steel"], [178, "#090b11"], [172, "#020204"],
];
/** Reflections on the front glass: path, stroke width, opacity. */
const REFLECTIONS: [string, number, number][] = [
  ["M-79 -132Q-41 -158 9 -157", 13, 0.76],
  ["M-55 -113Q-11 -132 39 -118", 36, 0.24],
  ["M-50 -105Q-20 -115 14 -115", 15, 0.25],
  ["M-27 157Q10 164 59 148", 11, 0.5],
  ["M-85 -170Q-20 -203 72 -175", 3, 0.5],
];

// Rounded, so the server and the browser print the same path.
const round = (x: number) => +x.toFixed(3);
const point = (radius: number, angle: number) => `${round(radius * Math.sin(angle))} ${round(-radius * Math.cos(angle))}`;

/** The iris at `spread`: radius of the hole, how far it has opened (0–1), one blade and the edge that catches the light. */
function iris(spread: number) {
  const open = smooth((spread - 0.1) / 0.88);
  const r = 31 + 151 * open;
  const turn = 0.78 * (1 - open) + 0.05;
  const next = Math.PI / 4;
  const bend = (angle: number) => point(r + (181 - r) * 0.45, angle + turn * 0.78);
  const lip = `M${point(r, 0)} Q${bend(0)} ${point(181, turn)}`;
  return { r, open, lip, blade: `${lip} A181 181 0 0 1 ${point(181, next + turn)} Q${bend(next)} ${point(r, next)}Z` };
}
const CLOSED = iris(0);

function Gradient({ colors, ...props }: { colors: string[] } & SVGProps<SVGLinearGradientElement>) {
  return (
    <linearGradient {...props}>
      {colors.map((color, i) => <stop key={i} offset={(i / (colors.length - 1)).toFixed(4)} stopColor={color} />)}
    </linearGradient>
  );
}

/** Front view of a lens. Its blades open as the page scrolls, and the film behind shows through the growing hole. */
export function CameraAperture({ label }: { label: string }) {
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  const button = useRef<HTMLButtonElement>(null);
  const enter = useRef<() => void>(undefined);

  useEffect(() => {
    const lens = button.current!;
    const scene = joinScene(lens);
    enter.current = scene.enter;
    const fan = scene.root.querySelector<HTMLElement>("[data-fan]");
    const finder = scene.root.querySelector<HTMLElement>(".ch-finder")!;
    const blades = lens.querySelectorAll("[data-blade]");
    const lips = lens.querySelectorAll("[data-lip]");
    const leaves = lens.querySelector("[data-iris]")!;
    const rim = lens.querySelector("[data-rim]")!;
    let drawn = -1;
    let width = 0;
    let diagonal = 0;
    const measure = () => {
      width = lens.offsetWidth;
      diagonal = Math.hypot(innerWidth, innerHeight);
      drawn = -1;
    };
    measure();
    addEventListener("resize", measure);

    scene.onFrame(({ spread: s }) => {
      if (s === drawn) return;
      drawn = s;
      const { r, open, blade, lip } = iris(s);
      blades.forEach((path) => path.setAttribute("d", blade));
      lips.forEach((path) => path.setAttribute("d", lip));
      leaves.setAttribute("transform", `rotate(${-23 + open * 42})`);
      rim.setAttribute("transform", `rotate(${-65 * s})`);
      const zoom = 1 + 1.6 * s + (s ** 4 * diagonal * 1.55) / Math.max(1, width);
      lens.style.transform = `translate(-50%, -50%) translateY(${s * 14}svh) scale(${zoom})`;
      lens.style.opacity = String(1 - smooth((s - 0.83) / 0.17));
      lens.style.visibility = s === 1 ? "hidden" : "visible";
      // The hole in the blades is also the window onto the film.
      if (fan) fan.style.clipPath = s === 1 ? "none" : `circle(${Math.round(((width * zoom * r) / 500) * 0.91)}px at 50% ${24 + 22 * s}%)`;
      finder.style.opacity = String(1 - smooth(s * 4));
      lens.inert = finder.inert = s > 0.24;
    });
    return () => {
      removeEventListener("resize", measure);
      scene.leave();
    };
  }, []);

  return (
    <button ref={button} type="button" aria-label={label} onClick={() => enter.current?.()} className="ch-camera">
      <svg aria-hidden="true" viewBox="-250 -250 500 500">
        <defs>
          <Gradient id={`${id}steel`} x2=".97" y2=".43" colors={STEEL} />
          <Gradient id={`${id}facet`} x2=".2" y2="1" colors={FACET} />
          <Gradient id={`${id}glint`} colors={GLINT} />
          {BLADES.map((colors, i) => (
            <Gradient key={i} id={`${id}blade${i}`} gradientUnits="userSpaceOnUse" x1="-175" y1="60" x2="152" y2="-55" colors={colors} />
          ))}
          <radialGradient id={`${id}shade`}>
            <stop offset=".5" stopOpacity="0" />
            <stop offset=".9" stopOpacity=".28" />
            <stop offset="1" stopOpacity=".9" />
          </radialGradient>
          <clipPath id={`${id}glass`}><circle r="169" /></clipPath>
          <path id={`${id}lettering`} d="M-210 0a210 210 0 1 1 420 0a210 210 0 1 1 -420 0" />
        </defs>
        {RINGS.map(([r, fill]) => <circle key={r} r={r} fill={fill.startsWith("#") ? fill : url(fill)} />)}
        <g data-rim="">
          <circle r="240" fill="none" stroke="#000b" strokeWidth="6" strokeDasharray="1.8 2" />
          <circle r="201" fill="none" stroke="#8f9399" strokeWidth="3" strokeDasharray=".7 8" />
          <text fill="#e1d9cc" fontFamily="monospace" fontSize="12" letterSpacing="3">
            <textPath href={`#${id}lettering`} startOffset="25%" textAnchor="middle">{"FRAMESPOT   •   OPTICS"}</textPath>
            <textPath href={`#${id}lettering`} startOffset="75%" textAnchor="middle">{"1:1.4\u3000 /\u3000 35 MM\u3000 ASPH."}</textPath>
          </text>
          <circle cx="215" r="4" fill="#d85029" />
        </g>
        <g clipPath={url("glass")}>
          <g data-iris="" transform="rotate(-23)">
            {BLADES.map((_, i) => (
              <g key={i} transform={`rotate(${i * 45})`}>
                <path data-blade="" d={CLOSED.blade} fill={url(`blade${i}`)} stroke="#15141a" />
                <path data-lip="" d={CLOSED.lip} fill="none" stroke={url("glint")} strokeOpacity=".75" strokeWidth=".85" />
              </g>
            ))}
          </g>
          <circle r="169" fill={url("shade")} />
        </g>
        <g fill="none" stroke={url("glint")} transform="rotate(-47)">
          {REFLECTIONS.map(([d, width, opacity]) => <path key={d} d={d} strokeWidth={width} opacity={opacity} />)}
        </g>
      </svg>
    </button>
  );
}
