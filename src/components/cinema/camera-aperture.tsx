"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { blade, holeRadius, BLADES, GLASS, LENS } from "@/components/cinema/iris";
import { smooth } from "@/components/cinema/math";
import { joinScene } from "@/components/cinema/scene";

/** The width of .ch-camera (hero.css). */
const SIZES = "(max-width: 800px) 40vh, 43vh";
const TEXTURE = 650;

/** Draws the blades, `open` 0–1, in the photograph's own pixels. Each blade carries its piece of the photograph along. */
function drawIris(ctx: CanvasRenderingContext2D, photo: CanvasPattern, metal: CanvasGradient, open: number) {
  const { edge, path, matrix } = blade(open);
  const seen = smooth(open * 3);
  ctx.setTransform(1, 0, 0, 1, TEXTURE / 2, TEXTURE / 2);
  ctx.clearRect(-TEXTURE / 2, -TEXTURE / 2, TEXTURE, TEXTURE);
  // The dark inside of the lens gives way to the film behind it.
  ctx.fillStyle = `rgb(3 5 8 / ${1 - smooth((open - 0.15) / 0.5)})`;
  ctx.beginPath();
  ctx.arc(0, 0, GLASS, 0, 7);
  ctx.fill();
  for (let i = 0; i < BLADES; i++) {
    const cell = path(i);
    ctx.fillStyle = metal;
    ctx.fill(cell);
    photo.setTransform(matrix(i).translate(-TEXTURE / 2, -TEXTURE / 2));
    ctx.fillStyle = photo;
    ctx.fill(cell);
  }
  // Every edge throws a thin shadow on the blade beneath and catches a little light.
  for (const [inset, width, color] of [[-1.6, 3.4, `rgb(2 4 6 / ${0.6 * seen})`], [0.4, 0.9, `rgb(178 194 194 / ${0.3 * seen})`]] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    for (let i = 0; i < BLADES; i++) ctx.stroke(edge(i, inset));
  }
  ctx.lineWidth = 28;
  ctx.strokeStyle = "#04090b";
  ctx.beginPath();
  ctx.arc(0, 0, GLASS + 13, 0, 7);
  ctx.stroke();
}

/**
 * Front view of a lens, from a photograph in two layers: the barrel with its front glass and reflections, which never move,
 * and the iris behind it. The blades open as the page scrolls, and the film behind shows through the growing hole.
 */
export function CameraAperture({ label }: { label: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const closed = useRef<HTMLImageElement>(null);
  const enter = useRef<() => void>(undefined);

  useEffect(() => {
    const lens = button.current!;
    const scene = joinScene(lens);
    enter.current = scene.enter;
    const photo = closed.current!;
    // Kept here: a last frame can still run after React has let go of the refs.
    const blades = canvas.current!;
    const ctx = blades.getContext("2d")!;
    // Metal for the parts of a blade that the photograph hides under the next one.
    const metal = ctx.createRadialGradient(170, 110, 0, 170, 110, 420);
    metal.addColorStop(0, "#505c5e");
    metal.addColorStop(0.45, "#21292d");
    metal.addColorStop(1, "#10171a");
    const fan = scene.root.querySelector<HTMLElement>("[data-fan]");
    const finder = scene.root.querySelector<HTMLElement>(".ch-finder")!;
    let pattern: CanvasPattern | null = null;
    let drawn = -1;
    let opened = -1;
    let width = 0;
    let top = 0;
    let height = 0;
    let fanTop = 0;
    let diagonal = 0;
    const measure = () => {
      width = lens.offsetWidth;
      top = lens.offsetTop;
      height = lens.offsetParent!.clientHeight;
      fanTop = fan?.offsetTop ?? 0;
      diagonal = Math.hypot(innerWidth, innerHeight);
      drawn = -1;
    };
    measure();
    addEventListener("resize", measure);
    let gone = false;
    const load = () => photo.decode().catch(() => {}).then(() => {
      if (gone || !photo.naturalWidth) return;
      // Copied at a known size: a responsive image counts its pixels differently from browser to browser.
      const copy = document.createElement("canvas");
      copy.width = copy.height = TEXTURE;
      copy.getContext("2d")!.drawImage(photo, 0, 0, TEXTURE, TEXTURE);
      pattern = ctx.createPattern(copy, "no-repeat");
      // Drawn once behind the closed photograph: the first drawing prepares the graphics card, which would hold up the opening.
      if (opened <= 0) drawIris(ctx, pattern!, metal, 0.5);
      drawn = opened = -1;
      scene.request();
    });
    void load();
    photo.addEventListener("load", load); // a larger copy, after the window grew

    scene.onFrame(({ spread: s }) => {
      if (s === drawn) return;
      drawn = s;
      const open = smooth((s - 0.1) / 0.88);
      if (pattern && open !== opened && s < 1) {
        opened = open;
        // Closed, the photograph itself is on show.
        if (open > 0) drawIris(ctx, pattern, metal, open);
        photo.style.visibility = open > 0 ? "hidden" : "inherit";
      }
      const zoom = 1 + 1.6 * s + (s ** 4 * diagonal * 2.6) / Math.max(1, width);
      const y = (height * 0.445 - top) * s;
      lens.style.transform = `translate(${-LENS.x}%, ${-LENS.y}%) translateY(${y}px) scale(${zoom})`;
      lens.style.opacity = String(1 - smooth((s - 0.83) / 0.17));
      lens.style.visibility = s === 1 ? "hidden" : "visible";
      // The film never shows outside the glass.
      if (fan) fan.style.clipPath = s === 1 ? "none" : `circle(${Math.round((width * zoom * Math.max(GLASS, holeRadius(open))) / LENS.width)}px at 50% ${Math.round(top + y - fanTop)}px)`;
      finder.style.opacity = String(1 - smooth(s * 4));
      // Skipped once faded out: while its <select>s are painted, Chrome draws the whole picture again on every scrolled frame.
      finder.style.contentVisibility = s < 0.25 ? "" : "hidden";
      lens.inert = finder.inert = s > 0.24;
    });
    return () => {
      gone = true;
      photo.removeEventListener("load", load);
      removeEventListener("resize", measure);
      scene.leave();
    };
  }, []);

  return (
    <button ref={button} type="button" aria-label={label} onClick={() => enter.current?.()} className="ch-camera">
      <span className="ch-optics">
        <canvas ref={canvas} width={TEXTURE} height={TEXTURE} aria-hidden="true" className="ch-iris" />
        <Image ref={closed} src="/images/hero/lens-iris.webp" alt="" width={650} height={650} sizes="(max-width: 800px) 25vh, 27vh" quality={90} preload className="ch-iris" />
        <Image src="/images/hero/lens-barrel.webp" alt="" width={LENS.width} height={LENS.height} sizes={SIZES} quality={90} preload className="ch-barrel" />
      </span>
    </button>
  );
}
