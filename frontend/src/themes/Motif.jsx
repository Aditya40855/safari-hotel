// Draws one sketch from the library (themes/motifs.js) in a theme's style.
// The same leopard becomes a pencil sketch, a manga ink drawing, a crayon
// scribble, chalk on a board, a neon sign, an embroidered patch, ...
// Filters and patterns live once in the page (DecorDefs in Decor.jsx).
import React from "react";
import { MOTIFS, PIXELS } from "./motifs";

// stroke: "ink" (theme ink), "color" (the part's own colour), "faint", a colour, or "none"
// fills:  "solid", "wash" (light shading), "soft", "water", "manga", "none", "ink"
export const LOOKS = {
  flat: { stroke: "ink", w: 2, fills: "solid" },
  pencil: { stroke: "#3f3a36", w: 1.35, fills: "wash", filter: "ju-rough", draw: true },
  ink: { stroke: "ink", w: 1.9, fills: "manga", draw: true },
  brush: { stroke: "ink", w: 2.5, fills: "wash", filter: "ju-rough", draw: true },
  watercolor: { stroke: "faint", w: 1, fills: "water", filter: "ju-wc" },
  crayon: { stroke: "color", w: 2.8, fills: "soft", filter: "ju-crayon" },
  chalk: { stroke: "#f5f5f4", w: 1.9, fills: "soft", filter: "ju-rough", draw: true },
  neon: { stroke: "color", w: 1.9, fills: "none", glow: true },
  blueprint: { stroke: "#e0f2fe", w: 1.15, fills: "none", draw: true },
  stitch: { stroke: "ink", w: 1.5, dash: "3.5 2.5", fills: "solid" },
  gold: { stroke: "url(#ju-gold)", w: 1.7, fills: "soft" },
  paper: { stroke: "none", fills: "solid", shadow: true },
  poster: { stroke: "none", fills: "solid" },
  silhouette: { stroke: "none", fills: "ink" },
  line: { stroke: "ink", w: 1.15, fills: "none", draw: true },
};

const ANIM = { aw: "ju-a-wag", aw2: "ju-a-wag2", aw3: "ju-a-wag3", ab: "ju-a-blink", af: "ju-a-flicker", as: "ju-a-spin", at: "ju-a-twinkle" };

function vbSize(vb) {
  const [, , w, h] = vb.split(/\s+/).map(Number);
  return [w, h];
}

function Pixel({ rows, spec, height, className, style }) {
  const fills = spec.fills || [];
  const colour = { 1: fills[0], 2: fills[1], 3: fills[2], k: spec.ink || "#111827" };
  const rects = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") { x++; continue; }
      let run = 1;
      while (row[x + run] === ch) run++;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} fill={colour[ch] || colour.k} />);
      x += run;
    }
  });
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={(height * w) / h} height={height} shapeRendering="crispEdges" className={className} style={style} aria-hidden focusable="false">
      {rects}
    </svg>
  );
}

// spec: { look, ink, fills: [c1, c2, c3] } (a catalog theme)
// Size: height, or width, or fit (the longer side, for sketches in a box).
export default function Motif({ name, spec, height = 48, width, fit, className = "", style, draw = false, mirror = false, still = false }) {
  if (PIXELS[name]) return <Pixel rows={PIXELS[name]} spec={spec} height={fit ? fit * 0.8 : height} className={className} style={style} />;
  const m = MOTIFS[name];
  if (!m) return null;
  const look = LOOKS[spec.look] || LOOKS.flat;
  const ink = spec.ink || "#1c1917";
  const fills = spec.fills || ["#d6d3d1", "#fafaf9", "#a8a29e"];
  const [vw, vh] = vbSize(m.vb);
  if (fit) {
    if (vw >= vh) width = fit;
    else height = fit;
  }
  const h = width ? (width * vh) / vw : height;
  const w = width || (height * vw) / vh;
  const animateDraw = draw && look.draw;
  const unit = vh / h; // viewBox units per screen pixel: line widths stay the same at any size
  const glow = look.glow ? { filter: `drop-shadow(0 0 1.5px ${fills[0]}) drop-shadow(0 0 5px ${fills[0]})` } : null;
  const shadow = look.shadow ? { filter: "drop-shadow(0 2px 0 rgba(0,0,0,.16))" } : null;

  const els = m.parts.map((part, i) => {
    const [kind, ...rest] = part;
    const flags = String(rest[rest.length - 1] || "").split(/\s+/);
    const has = (f) => flags.includes(f);
    const slot = has("f1") ? 0 : has("f2") ? 1 : has("f3") ? 2 : has("fk") ? "k" : null;
    const own = slot === "k" ? ink : slot === null ? null : fills[slot];

    // fill
    let fill = "none";
    let fillOpacity;
    if (slot !== null) {
      switch (look.fills) {
        case "solid": fill = own; break;
        case "ink": fill = ink; break;
        case "wash": fill = slot === "k" ? ink : own; fillOpacity = slot === "k" ? 0.85 : 0.28; break;
        case "soft": fill = slot === "k" ? (look.stroke === "color" ? fills[0] : look.stroke === "ink" ? ink : look.stroke) : own; fillOpacity = slot === "k" ? 0.9 : 0.38; break;
        case "water": fill = own; fillOpacity = slot === "k" ? 0.55 : 0.62; break;
        case "manga": fill = slot === 0 ? "url(#ju-ht)" : slot === 1 ? "#ffffff" : slot === 2 ? fills[2] : ink; break;
        case "none": fill = slot === "k" ? (look.stroke === "color" ? fills[0] : look.stroke === "ink" ? ink : look.stroke) : "none"; break;
        default: fill = own;
      }
    }
    // stroke
    let stroke;
    if (look.stroke === "none") stroke = slot === null ? (look.fills === "ink" ? ink : fills[0]) : "none";
    else if (look.stroke === "ink") stroke = ink;
    else if (look.stroke === "color") stroke = own && slot !== "k" ? own : fills[0];
    else if (look.stroke === "faint") stroke = ink;
    else stroke = look.stroke;
    if (has("n")) stroke = "none";
    const sw = (look.w || 2) * (has("t") ? 0.6 : has("b") ? 1.5 : 1) * unit;
    const dashed = has("d") || look.dash;
    // no small part animations under a texture filter: the filter would be redrawn every frame
    const anim = still || look.filter ? "" : Object.keys(ANIM).filter((k) => has(k)).map((k) => ANIM[k]).join(" ");
    const drawMe = animateDraw && stroke !== "none" && !dashed;
    const common = {
      fill,
      fillOpacity,
      stroke,
      strokeWidth: stroke === "none" ? undefined : sw,
      strokeOpacity: look.stroke === "faint" ? 0.35 : undefined,
      strokeDasharray: dashed ? (has("d") ? "4 4" : look.dash).split(" ").map((v) => +(v * unit).toFixed(2)).join(" ") : undefined,
      opacity: has("o5") ? 0.5 : undefined,
      className: [anim, drawMe ? "ju-draw" : ""].filter(Boolean).join(" ") || undefined,
      pathLength: drawMe ? 1 : undefined,
      style: drawMe ? { animationDelay: `${Math.min(i, 14) * 70}ms` } : undefined,
    };
    if (kind === "p") return <path key={i} d={rest[0]} {...common} />;
    if (kind === "c") return <circle key={i} cx={rest[0]} cy={rest[1]} r={rest[2]} {...common} />;
    return <ellipse key={i} cx={rest[0]} cy={rest[1]} rx={rest[2]} ry={rest[3]} {...common} />;
  });

  return (
    <svg
      viewBox={m.vb}
      width={Math.round(w)}
      height={Math.round(h)}
      className={className}
      style={{ overflow: "visible", ...glow, ...shadow, ...style }}
      aria-hidden
      focusable="false"
    >
      <g
        filter={look.filter ? `url(#${look.filter})` : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform={mirror ? `translate(${vw + 2 * Number(m.vb.split(/\s+/)[0])},0) scale(-1,1)` : undefined}
      >
        {els}
      </g>
    </svg>
  );
}
