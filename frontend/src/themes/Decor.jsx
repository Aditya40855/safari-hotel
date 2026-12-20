// Site theme decoration: everything a theme adds besides the strip and the
// colours (those are in the page HTML: components/theme/SiteTheme.jsx).
// Loaded after the page is up, only when the page has a theme, and never
// for visitors who asked to save data. All of it is aria-hidden and
// ignores the pointer.
//
//   garland  hangs under the top strip (+ the little leopard on laptops)
//   gutters  sketches in the page margins, on screens wide enough to have them
//   fx       light effect over the top of an inner page
//   scene    landscape over the footer (its place is kept in the HTML)
//   hero     home page sky: light effect and sketches
//   card     sketch in the corner of the home page occasion card
//
// Every part measures its own box, so the admin preview can draw a phone or
// a laptop page inside a frame.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./decor.css";
import Motif from "./Motif";
import { CATALOG, catalogOf, lightSpec, darkSpec, FX_LABELS, CATEGORIES } from "./catalog";
import { coreOf, GLYPHS, luminance } from "./core";

export { Motif, CATALOG, catalogOf, lightSpec, darkSpec, FX_LABELS, CATEGORIES };

// ------------------------------------------------------------ shared bits

// Filters and patterns the sketches use, once per page.
let defsDone = false;
export function ensureDefs() {
  if (defsDone || typeof document === "undefined") return;
  defsDone = true;
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  box.innerHTML =
    '<svg width="0" height="0" focusable="false"><defs>' +
    '<filter id="ju-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<filter id="ju-crayon" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.7" result="ga"/><feComposite in="d" in2="ga" operator="in"/></filter>' +
    '<filter id="ju-wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" seed="5"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.5"/></filter>' +
    '<pattern id="ju-ht" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.3" cy="2.3" r="1.15" fill="#0a0a0a"/></pattern>' +
    '<linearGradient id="ju-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100"><stop offset="0" stop-color="#fde68a"/><stop offset=".45" stop-color="#f59e0b"/><stop offset=".7" stop-color="#fcd34d"/><stop offset="1" stop-color="#d97706"/></linearGradient>' +
    "</defs></svg>";
  document.body.appendChild(box);
}
ensureDefs();

// Same numbers on every render (no Math.random), so nothing jumps.
const rnd = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const f1 = (n) => Math.round(n * 10) / 10;
const uniq = (list) => [...new Set(list.filter(Boolean))];

// [ref, { w, h }]: the element's size, kept up to date.
function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () =>
      setSize((s) => {
        const w = Math.round(el.clientWidth);
        const h = Math.round(el.clientHeight);
        return s.w === w && s.h === h ? s : { w, h };
      });
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const on = () => setReduce(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return reduce;
}

// Adds .ju-paused while the element is off screen (animations stop).
function usePauseOffscreen(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("ju-paused", !e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

// ---------------------------------------------------------------- garland

function swags(w, approx) {
  const n = Math.max(2, Math.round(w / approx));
  return [n, w / n];
}
function ropeAt(x0, sw, y0, sag, t) {
  return [f1(x0 + sw * t), f1(y0 + 4 * sag * t * (1 - t)), f1((Math.atan((4 * sag * (1 - 2 * t)) / sw) * 180) / Math.PI)];
}
function ropeD(n, sw, y0, sag) {
  let d = "";
  for (let i = 0; i < n; i++) d += `M${f1(i * sw)},${y0} Q${f1(i * sw + sw / 2)},${f1(y0 + 2 * sag)} ${f1((i + 1) * sw)},${y0} `;
  return d;
}
// Things hanging along a sagging rope. each(j, x, y, angle, key) draws one.
function hang({ w, small, approx = 170, per = 5, sag = 9, y0 = 1, rope = "rgba(41,37,36,.5)", ropeW = 1.1, each }) {
  const [n, sw] = swags(w, small ? approx * 0.72 : approx);
  const m = small ? Math.max(2, per - 1) : per;
  const s = small ? sag * 0.8 : sag;
  const items = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) {
      const [x, y, a] = ropeAt(i * sw, sw, y0, s, (k + 0.5) / m);
      items.push(each(i * m + k, x, y, a, `${i}-${k}`));
    }
  }
  return (
    <>
      {rope && <path d={ropeD(n, sw, y0, s)} fill="none" stroke={rope} strokeWidth={ropeW} />}
      {items}
    </>
  );
}
const pick = (list, j) => list[j % list.length];
const sc = (small, k = 0.82) => (small ? ` scale(${k})` : "");
const delay = (j, step = 0.37, mod = 9) => ({ animationDelay: `${-(j % mod) * step}s` });

function star5(r, ri = r * 0.45) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * (Math.PI / 180);
    const rr = i % 2 ? ri : r;
    pts.push(`${f1(rr * Math.cos(a))},${f1(rr * Math.sin(a))}`);
  }
  return `M${pts.join(" L")} Z`;
}
const HEART = "M0,3.5 C-1.5,0 -7,0 -7,4.5 C-7,8 -3,10.5 0,13 C3,10.5 7,8 7,4.5 C7,0 1.5,0 0,3.5 Z";
const DROP = "M0,0 C2.4,3.4 3.6,5.4 3.6,7 A3.6,3.6 0 0 1 -3.6,7 C-3.6,5.4 -2.4,3.4 0,0 Z";
const SPARK = "M0,-5 C.4,-1.6 1.6,-.4 5,0 C1.6,.4 .4,1.6 0,5 C-.4,1.6 -1.6,.4 -5,0 C-1.6,-.4 -.4,-1.6 0,-5 Z";

function sine(w, y, amp, len, phase = 0, step = 12) {
  let d = `M0,${f1(y + amp * Math.sin(phase))}`;
  for (let x = step; x <= w + step; x += step) d += ` L${x},${f1(y + amp * Math.sin((x / len) * Math.PI * 2 + phase))}`;
  return d;
}

const GARLANDS = {
  flags: (g) => hang({ ...g, each: (j, x, y, a, key) => {
    const fw = g.small ? 11 : 14;
    const fh = g.small ? 13 : 17;
    return <path key={key} d={`M${-fw / 2},0 L${fw / 2},0 L0,${fh} Z`} transform={`translate(${x},${y}) rotate(${a})`} fill={pick(g.colors, j)} stroke="rgba(0,0,0,.16)" strokeWidth=".7" />;
  } }),
  pennants: (g) => hang({ ...g, per: 4, each: (j, x, y, a, key) => (
    <path key={key} d="M-6,0 L6,0 L6,16 L0,11.5 L-6,16 Z" transform={`translate(${x},${y}) rotate(${a})${sc(g.small)}`} fill={pick(g.colors, j)} stroke="rgba(0,0,0,.16)" strokeWidth=".7" />
  ) }),
  bulbs: (g) => hang({ ...g, per: 4, sag: 10, rope: "rgba(31,41,55,.7)", each: (j, x, y, a, key) => {
    const col = pick(g.colors, j);
    return (
      <g key={key} transform={`translate(${x},${y}) rotate(${f1(a * 0.6)})${sc(g.small, 0.86)}`}>
        <rect x="-2" y="-1" width="4" height="4.5" rx="1" fill="#374151" />
        <g className="ju-g-tw" style={delay(j, 0.33, 7)}>
          <circle cx="0" cy="9" r="8" fill={col} opacity=".22" />
          <ellipse cx="0" cy="9" rx="3.6" ry="5.4" fill={col} />
          <ellipse cx="-1.1" cy="7.3" rx=".9" ry="1.8" fill="#fff" opacity=".6" />
        </g>
      </g>
    );
  } }),
  stars: (g) => hang({ ...g, per: 3, rope: "rgba(41,37,36,.35)", ropeW: 0.8, each: (j, x, y, a, key) => {
    const len = 5 + ((j * 7) % 13);
    return (
      <g key={key} transform={`translate(${x},${y})${sc(g.small)}`}>
        <g className="ju-g-swing" style={delay(j)}>
          <path d={`M0,0 L0,${len}`} stroke="rgba(41,37,36,.4)" strokeWidth=".7" />
          <path d={star5(6.5)} transform={`translate(0,${len + 6})`} fill={pick(g.colors, j)} stroke="rgba(0,0,0,.18)" strokeWidth=".6" />
        </g>
      </g>
    );
  } }),
  hearts: (g) => hang({ ...g, per: 3, rope: "rgba(136,19,55,.4)", ropeW: 0.8, each: (j, x, y, a, key) => {
    const len = 4 + ((j * 5) % 11);
    return (
      <g key={key} transform={`translate(${x},${y})${sc(g.small)}`}>
        <g className="ju-g-swing" style={delay(j)}>
          <path d={`M0,0 L0,${len}`} stroke="rgba(136,19,55,.45)" strokeWidth=".7" />
          <path d={HEART} transform={`translate(0,${len - 1})`} fill={pick(g.colors, j)} />
        </g>
      </g>
    );
  } }),
  kites: (g) => hang({ ...g, per: 3, sag: 7, each: (j, x, y, a, key) => {
    const c1 = pick(g.colors, j);
    const c2 = pick(g.colors, j + 2);
    return (
      <g key={key} transform={`translate(${x},${y}) rotate(${j % 2 ? 12 : -12})${sc(g.small)}`}>
        <g className="ju-g-swing" style={delay(j)}>
          <path d="M0,0 L7,9 L0,20 L-7,9 Z" fill={c1} />
          <path d="M0,0 L7,9 L-7,9 Z" fill={c2} />
          <path d="M0,20 q-3,4 0,8 q3,4 0,8" fill="none" stroke={c2} strokeWidth="1" />
        </g>
      </g>
    );
  } }),
  lanterns: (g) => hang({ ...g, per: 3, sag: 8, each: (j, x, y, a, key) => {
    const col = pick(g.colors, j);
    const len = 3 + ((j * 5) % 9);
    return (
      <g key={key} transform={`translate(${x},${y})${sc(g.small)}`}>
        <g className="ju-g-swing" style={delay(j)}>
          <path d={`M0,0 L0,${len}`} stroke="rgba(41,37,36,.5)" strokeWidth=".8" />
          <rect x="-4" y={len} width="8" height="2.5" rx="1" fill="#44403c" />
          <ellipse cx="0" cy={len + 11} rx="7" ry="9" fill={col} />
          <ellipse cx="0" cy={len + 11} rx="3" ry="5.5" fill="#fff7ed" opacity=".55" />
          <path d={`M-6,${len + 11} L6,${len + 11}`} stroke="rgba(0,0,0,.2)" strokeWidth=".6" />
          <rect x="-3.5" y={len + 19.5} width="7" height="2.2" rx="1" fill="#44403c" />
          <path d={`M0,${len + 21.7} L0,${len + 27}`} stroke={col} strokeWidth="1.2" />
        </g>
      </g>
    );
  } }),
  tassels: (g) => {
    const [n, sw] = swags(g.w, g.small ? 120 : 170);
    const beads = [];
    const s = g.small ? 7 : 9;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 12; k++) {
        const [x, y] = ropeAt(i * sw, sw, 1, s, (k + 0.5) / 12);
        beads.push(<circle key={`b${i}-${k}`} cx={x} cy={y} r="1.7" fill={pick(g.colors, k)} />);
      }
    }
    return (
      <>
        {beads}
        {hang({ ...g, per: 4, rope: null, each: (j, x, y, a, key) => {
          const col = pick(g.colors, j + 1);
          return (
            <g key={key} transform={`translate(${x},${y})${sc(g.small)}`}>
              <g className="ju-g-swing" style={delay(j)}>
                <path d="M0,0 L0,5" stroke={col} strokeWidth="1" />
                <circle cx="0" cy="7.5" r="3" fill={col} />
                <path d="M-3,10 L-4.5,20 M-1,10.5 L-1.4,21 M1,10.5 L1.4,21 M3,10 L4.5,20" stroke={col} strokeWidth="1.1" strokeLinecap="round" />
              </g>
            </g>
          );
        } })}
      </>
    );
  },
  mirrors: (g) => hang({ ...g, per: 4, rope: "rgba(127,29,29,.55)", each: (j, x, y, a, key) => {
    const col = pick(g.colors, j);
    return (
      <g key={key} transform={`translate(${x},${y})${sc(g.small)}`}>
        <g className="ju-g-swing" style={delay(j)}>
          <path d="M0,0 L0,4" stroke={col} strokeWidth="1" />
          <circle cx="0" cy="5.5" r="1.6" fill={pick(g.colors, j + 1)} />
          <circle cx="0" cy="13" r="5.6" fill="#e7e5e4" stroke={col} strokeWidth="2.2" />
          <path d="M-2.4,11 A3,3 0 0 1 0.4,9.8" stroke="#fff" strokeWidth="1" fill="none" />
          <path d="M0,18.8 L0,23" stroke={col} strokeWidth="1" />
          <circle cx="0" cy="24" r="1.4" fill={pick(g.colors, j + 2)} />
        </g>
      </g>
    );
  } }),
  toran: (g) => hang({ ...g, per: 6, sag: 7, rope: "rgba(120,53,15,.55)", each: (j, x, y, a, key) => (
    <g key={key} transform={`translate(${x},${y}) rotate(${f1(a * 0.5)})${sc(g.small)}`}>
      {j % 2 === 0 ? (
        <g className="ju-g-swing" style={delay(j, 0.5)}>
          <path d="M0,0 C5.5,5 5.5,14 0,21 C-5.5,14 -5.5,5 0,0 Z" fill={g.colors[0]} />
          <path d="M0,1 L0,18" stroke="rgba(0,0,0,.22)" strokeWidth=".7" />
        </g>
      ) : (
        <>
          <circle cx="0" cy="6" r="5.4" fill={pick(g.colors.slice(1), j >> 1)} stroke="rgba(154,52,18,.55)" strokeWidth="1.6" strokeDasharray="1.4 1.1" />
          <circle cx="0" cy="6" r="1.5" fill="rgba(124,45,18,.6)" />
        </>
      )}
    </g>
  ) }),
  beads: (g) => {
    const [n, sw] = swags(g.w, g.small ? 120 : 170);
    const s = g.small ? 7 : 9;
    const out = [];
    for (let i = 0; i < n; i++) {
      const count = Math.floor(sw / 7);
      for (let k = 0; k < count; k++) {
        const [x, y] = ropeAt(i * sw, sw, 1, s, (k + 0.5) / count);
        out.push(<circle key={`${i}-${k}`} cx={x} cy={y} r={k % 3 === 1 ? 2.6 : 1.9} fill={pick(g.colors, k)} />);
      }
      const x = f1((i + 1) * sw);
      if (i < n - 1) {
        out.push(
          <g key={`d${i}`} transform={`translate(${x},1)`}>
            <path d="M0,0 L0,7" stroke={g.colors[0]} strokeWidth="1" />
            <path d={DROP} transform="translate(0,6)" fill={g.colors[1]} />
          </g>,
        );
      }
    }
    return <>{out}</>;
  },
  drops: (g) => hang({ ...g, per: 5, sag: 6, rope: "rgba(14,116,144,.35)", ropeW: 0.8, each: (j, x, y, a, key) => {
    const len = 4 + ((j * 7) % 12);
    const count = 1 + (j % 3);
    return (
      <g key={key} transform={`translate(${x},${y})${sc(g.small)}`}>
        <path d={`M0,0 L0,${len}`} stroke="rgba(14,116,144,.35)" strokeWidth=".7" />
        {Array.from({ length: count }, (_, i) => (
          <path key={i} d={DROP} transform={`translate(0,${len + i * 9}) scale(${1 - i * 0.18})`} fill={pick(g.colors, j + i)} opacity=".9" />
        ))}
      </g>
    );
  } }),
  vines: (g) => {
    const [n, sw] = swags(g.w, g.small ? 120 : 170);
    const s = g.small ? 8 : 10;
    const out = [<path key="v" d={ropeD(n, sw, 1, s)} fill="none" stroke={g.colors[0]} strokeWidth="2.2" strokeLinecap="round" />];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 7; k++) {
        const [x, y, a] = ropeAt(i * sw, sw, 1, s, (k + 0.5) / 7);
        out.push(<path key={`l${i}-${k}`} d="M0,0 C4,-3.4 9,-2.4 11,0 C9,2.4 4,3.4 0,0 Z" transform={`translate(${x},${y}) rotate(${f1(a + (k % 2 ? 52 : 128))})`} fill={pick(g.colors.slice(1), k)} />);
      }
      if (i < n - 1) {
        const x = f1((i + 1) * sw);
        const len = 16 + ((i * 7) % 14);
        out.push(
          <g key={`s${i}`} transform={`translate(${x},1)`}>
            <g className="ju-g-swing" style={delay(i, 0.6)}>
              <path d={`M0,0 C4,${len * 0.3} -4,${len * 0.6} 0,${len}`} fill="none" stroke={g.colors[0]} strokeWidth="1.5" />
              <path d="M0,0 C3.5,-3 8,-2 10,0 C8,2 3.5,3 0,0 Z" transform={`translate(1,${f1(len * 0.45)}) rotate(30)`} fill={g.colors[1]} />
              <path d="M0,0 C3.5,-3 8,-2 10,0 C8,2 3.5,3 0,0 Z" transform={`translate(0,${len}) rotate(110)`} fill={g.colors[2] || g.colors[1]} />
            </g>
          </g>,
        );
      }
    }
    return <>{out}</>;
  },
  rope: (g) => {
    const [n, sw] = swags(g.w, g.small ? 130 : 190);
    const s = g.small ? 7 : 9;
    const d = ropeD(n, sw, 2, s);
    const out = [
      <path key="r" d={d} fill="none" stroke={g.colors[0]} strokeWidth="2.6" strokeLinecap="round" />,
      <path key="t" d={d} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="2.6" strokeDasharray="1.4 3" />,
    ];
    for (let i = 1; i < n; i++) out.push(<circle key={`k${i}`} cx={f1(i * sw)} cy="2" r="3" fill={g.colors[0]} stroke="rgba(0,0,0,.35)" strokeWidth=".8" />);
    for (let i = 0; i < n; i++) {
      const [x, y] = ropeAt(i * sw, sw, 2, s, 0.5);
      out.push(
        <g key={`g${i}`} transform={`translate(${x},${y})${sc(g.small)}`}>
          <g className="ju-g-swing" style={delay(i)}>
            <path d="M0,0 L0,5" stroke="rgba(0,0,0,.45)" strokeWidth=".8" />
            <rect x="-7" y="5" width="14" height="9" rx="1.5" fill={g.colors[2]} stroke={g.colors[1]} strokeWidth="1" transform={`rotate(${i % 2 ? 8 : -8} 0 5)`} />
            <circle cx="0" cy="7.5" r="1" fill={g.colors[1]} />
          </g>
        </g>,
      );
    }
    return <>{out}</>;
  },
  birds: (g) => {
    const [n, sw] = swags(g.w, g.small ? 140 : 210);
    const out = [<path key="w" d={ropeD(n, sw, 3, 3)} fill="none" stroke="rgba(41,37,36,.55)" strokeWidth=".9" />];
    for (let i = 0; i < n; i++) {
      const count = rnd(i, 1) > 0.35 ? 1 + (rnd(i, 2) > 0.6 ? 1 : 0) : 0;
      for (let k = 0; k < count; k++) {
        const t = 0.2 + rnd(i, 3 + k) * 0.6;
        const [x, y] = ropeAt(i * sw, sw, 3, 3, t);
        const flip = rnd(i, 7 + k) > 0.5 ? -1 : 1;
        out.push(
          <g key={`${i}-${k}`} transform={`translate(${x},${y}) scale(${flip * (g.small ? 0.85 : 1)},${g.small ? 0.85 : 1})`}>
            <g className={rnd(i, 9 + k) > 0.6 ? "ju-g-swing" : undefined} style={delay(i * 2 + k, 0.7)}>
              <path d="M-6,-1 C-6,-5.5 -2.5,-8 1,-8 C3.2,-8 4.5,-6.8 5.2,-5.4 L7.8,-5 L5.4,-3.8 C5.4,-.8 3.2,1 0,1 L-3,1 L-9,4 L-5.5,.2 Z" fill={g.colors[0]} />
              <path d="M-1,1 L-1.5,3.2 M1.5,1 L1.5,3.2" stroke={g.colors[0]} strokeWidth=".8" />
            </g>
          </g>,
        );
      }
    }
    return <>{out}</>;
  },
  constellation: (g) => {
    const pts = [];
    const step = g.small ? 56 : 74;
    for (let x = 10, i = 0; x < g.w; x += step * (0.7 + rnd(i, 1) * 0.6), i++) pts.push([f1(x), f1(5 + rnd(i, 2) * (g.small ? 14 : 20))]);
    return (
      <>
        <path d={`M${pts.map((p) => p.join(",")).join(" L")}`} fill="none" stroke={g.colors[0]} strokeOpacity=".45" strokeWidth=".8" strokeDasharray="2 3" />
        {pts.map(([x, y], i) => (
          <path key={i} d={SPARK} transform={`translate(${x},${y}) scale(${i % 3 ? 0.8 : 1.2})`} fill={g.colors[1]} className="ju-g-tw" style={delay(i, 0.45, 6)} />
        ))}
      </>
    );
  },
  paws: (g) => {
    const step = g.small ? 24 : 30;
    const count = Math.floor((g.w - 10) / step);
    const cycle = f1(count * 0.24);
    return (
      <g style={{ "--walk": `${cycle}s` }}>
        {Array.from({ length: count }, (_, i) => (
          <path
            key={i}
            d={GLYPHS.paw}
            className="ju-g-walk"
            style={{ animationDelay: `${f1(i * 0.24 - cycle)}s` }}
            transform={`translate(${12 + i * step},${i % 2 ? 17 : 8}) rotate(90) scale(${g.small ? 0.36 : 0.42}) translate(-12,-12)`}
            fill={g.colors[0]}
          />
        ))}
      </g>
    );
  },
  tape: (g) => {
    const step = g.small ? 150 : 210;
    const out = [];
    for (let x = 30, i = 0; x < g.w - 40; x += step, i++) {
      const tw = 52 + rnd(i, 1) * 14;
      out.push(
        <g key={i} transform={`translate(${f1(x + rnd(i, 2) * 30)},${f1(-5 + rnd(i, 3) * 4)}) rotate(${f1((rnd(i, 4) - 0.5) * 14)})`} opacity=".85">
          <path d={`M0,0 L${f1(tw)},0 ${"l-2,2.5 l2,2.5 ".repeat(3)}L0,15 ${"l2,-2.5 l-2,-2.5 ".repeat(3)}Z`} fill={pick(g.colors, i)} />
          <path d={`M6,3 L${f1(tw - 6)},3 M6,7.5 L${f1(tw - 6)},7.5 M6,12 L${f1(tw - 6)},12`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" strokeDasharray="3 3" />
        </g>,
      );
    }
    return <>{out}</>;
  },
  pixels: (g) => {
    const b = g.small ? 5 : 6;
    const paths = g.colors.map(() => []);
    for (let x = 0, col = 0; x < g.w; x += b, col++) {
      const hgt = Math.floor(rnd(col, 1) * 3.4) + (col % 7 === 0 ? 1 : 0);
      for (let r = 0; r < hgt; r++) paths[(col + r) % g.colors.length].push(`M${x},${r * b}h${b}v${b}h-${b}z`);
    }
    return <>{paths.map((p, i) => <path key={i} d={p.join("")} fill={g.colors[i]} />)}</>;
  },
  ruler: (g) => {
    let d = `M0,0.5 L${g.w},0.5`;
    for (let x = 0, i = 0; x <= g.w; x += 8, i++) d += ` M${x},0.5 L${x},${i % 10 === 0 ? 9 : i % 5 === 0 ? 6 : 3.5}`;
    return (
      <>
        <rect x="0" y="0" width={g.w} height="11" fill="#dbeafe" opacity=".75" />
        <path d={d} stroke={g.colors[0]} strokeWidth=".8" opacity=".75" />
      </>
    );
  },
  chalk: (g) => {
    const out = [<path key="l" d={sine(g.w, 4, 1.6, 90)} fill="none" stroke={g.colors[0]} strokeWidth="1.6" strokeDasharray="14 3 6 3" strokeLinecap="round" />];
    const doodles = [
      star5(5.5, 2.4),
      "M-5,0 C-2,-4 3,-4 4,0 C5,4 -1,5 -2,1",
      "M-6,0 L5,0 M1,-4 L5,0 L1,4",
      HEART.replace(/(-?\d+(\.\d+)?)/g, (v) => String(f1(Number(v) * 0.6))),
      "M-5,-3 C-3,3 3,3 5,-3",
    ];
    for (let x = 60, i = 0; x < g.w - 20; x += g.small ? 100 : 130, i++) {
      out.push(<path key={i} d={pick(doodles, i)} transform={`translate(${x},${f1(14 + rnd(i, 1) * 6)}) rotate(${f1((rnd(i, 2) - 0.5) * 30)})`} fill="none" stroke={g.colors[0]} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />);
    }
    return <g filter="url(#ju-rough)">{out}</g>;
  },
  dots: (g) => {
    const out = [<path key="l" d={`M0,1 L${g.w},1`} stroke={g.colors[0]} strokeOpacity=".35" strokeWidth=".8" />];
    for (let x = 24, i = 0; x < g.w; x += 48, i++) out.push(<circle key={i} cx={x} cy="1" r={i % 4 === 0 ? 2.4 : 1.6} fill={i % 4 === 0 ? g.colors[1] : g.colors[0]} />);
    return <>{out}</>;
  },
  brush: (g) => {
    const top = [];
    const bottom = [];
    for (let x = 0, i = 0; x <= g.w + 40; x += 40, i++) {
      const xx = Math.min(x, g.w);
      const thick = 1 + 4.2 * Math.sin(Math.PI * (xx / g.w)) * (0.7 + rnd(i, 1) * 0.5);
      const y = 1.5 + (rnd(i, 2) - 0.5) * 1.6;
      top.push(`${xx},${f1(y)}`);
      bottom.unshift(`${xx},${f1(y + thick)}`);
    }
    const sx = g.w - (g.small ? 46 : 80);
    return (
      <>
        <path d={`M${top.join(" L")} L${bottom.join(" L")} Z`} fill={g.colors[0]} opacity=".85" />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={f1(g.w * (0.18 + i * 0.21) + rnd(i, 3) * 30)} cy={f1(10 + rnd(i, 4) * 6)} r={f1(0.6 + rnd(i, 5) * 1.1)} fill={g.colors[0]} opacity=".7" />)}
        <g transform={`translate(${f1(sx)},6)`}>
          <rect width="15" height="15" rx="1.6" fill={g.colors[1]} />
          <path d="M4,4 L11,4 M7.5,4 L7.5,11.5 M4,8 L11,8 M4.5,11.5 L10.5,11.5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      </>
    );
  },
  blots: (g) => {
    const out = [];
    for (let x = 30, i = 0; x < g.w; x += (g.small ? 80 : 110) * (0.8 + rnd(i, 1) * 0.4), i++) {
      out.push(<circle key={i} cx={f1(x)} cy={f1(4 + rnd(i, 2) * 8)} r={f1(6 + rnd(i, 3) * 7)} fill={pick(g.colors, i)} opacity=".5" />);
    }
    return <g filter="url(#ju-wc)">{out}</g>;
  },
  scallop: (g) => {
    const r = g.small ? 6 : 7;
    let d = "M0,0";
    for (let x = 0; x < g.w; x += r * 2) d += ` a${r},${r} 0 0,0 ${r * 2},0`;
    d += ` L${g.w + r * 2},-1 L0,-1 Z`;
    return (
      <>
        <path d={d} fill={g.colors[0]} />
        <path d={`M0,2.4 L${g.w},2.4`} stroke={g.colors[1]} strokeWidth="1" strokeDasharray="2 2.6" />
      </>
    );
  },
  stripes: (g) => (
    <>
      {g.colors.map((c, i) => (
        <path key={i} d={sine(g.w, 2.5 + i * 4.2, 1.8, 220, i * 0.5)} fill="none" stroke={c} strokeWidth="3.6" strokeLinecap="round" />
      ))}
    </>
  ),
  halftone: () => null, // drawn with a CSS background (below)
  neon: (g) => (
    <>
      <path d={sine(g.w, 8, 3.5, 160)} fill="none" stroke={g.colors[0]} strokeWidth="2" strokeLinecap="round" />
      <path d={sine(g.w, 13, 3, 210, 1.3)} fill="none" stroke={g.colors[1]} strokeWidth="1.6" strokeLinecap="round" className="ju-g-neon" />
    </>
  ),
  rosettes: (g) => {
    const r = g.small ? 6 : 7;
    let band = "M0,0";
    for (let x = 0; x < g.w; x += r * 2) band += ` a${r},${r} 0 0,0 ${r * 2},0`;
    band += ` L${g.w + r * 2},-1 L0,-1 Z`;
    let spots = "";
    for (let x = 6, i = 0; x < g.w; x += 15 + rnd(i, 1) * 9, i++) {
      const y = 1 + rnd(i, 2) * 4;
      spots += `M${f1(x - 2.4)},${f1(y)} a2.4,2.1 0 1,1 4.8,0 `;
    }
    return (
      <>
        <path d={band} fill={g.colors[0]} />
        <path d={spots} fill="none" stroke={g.colors[1]} strokeWidth="1.2" strokeLinecap="round" />
      </>
    );
  },
  henna: (g) => {
    const r = g.small ? 7 : 8;
    let lace = "M0,0";
    let inner = "";
    const dots = [];
    for (let x = 0, i = 0; x < g.w; x += r * 2, i++) {
      lace += ` a${r},${r} 0 0,0 ${r * 2},0`;
      inner += ` M${x + r - 3.5},0.5 a3.5,3.5 0 0,0 7,0`;
      dots.push(<circle key={i} cx={x + r} cy={r + 3.2} r="1.3" fill={g.colors[0]} />);
    }
    return (
      <>
        <path d={lace} fill="none" stroke={g.colors[0]} strokeWidth="1.1" />
        <path d={inner} fill="none" stroke={g.colors[0]} strokeWidth=".8" />
        {dots}
      </>
    );
  },
  contour: (g) => (
    <>
      <path d={sine(g.w, 3, 2, 260)} fill="none" stroke={g.colors[0]} strokeOpacity=".55" strokeWidth=".9" />
      <path d={sine(g.w, 8, 2.6, 330, 1.1)} fill="none" stroke={g.colors[0]} strokeOpacity=".45" strokeWidth=".9" />
      <path d={sine(g.w, 13.5, 2.2, 200, 2.2)} fill="none" stroke={g.colors[1]} strokeOpacity=".7" strokeWidth="1" strokeDasharray="5 4" />
    </>
  ),
};

function Garland({ theme }) {
  const c = catalogOf(theme.preset);
  const core = coreOf(theme.preset);
  const [ref, { w }] = useSize();
  const small = w < 640;
  const [type, colors] = c.garland || ["flags", c.fills];
  const draw = GARLANDS[type] || GARLANDS.flags;
  const mascot = c.mascot || "leopard-lying";
  return (
    <div ref={ref} aria-hidden className="ju-decor pointer-events-none absolute inset-x-0 top-full h-0">
      {type === "halftone" && (
        <div
          className="absolute inset-x-0 top-0 h-4 border-t-2"
          style={{
            borderColor: colors[0],
            background: `radial-gradient(circle, ${colors[0]} 1.15px, transparent 1.55px) 0 0/6px 6px`,
            WebkitMaskImage: "linear-gradient(rgba(0,0,0,.55), transparent)",
            maskImage: "linear-gradient(rgba(0,0,0,.55), transparent)",
          }}
        />
      )}
      {w > 0 && (
        <svg width={w} height={small ? 30 : 38} className="absolute left-0 top-0 overflow-visible" style={type === "neon" ? { filter: `drop-shadow(0 0 3px ${colors[0]})` } : undefined}>
          {draw({ w, small, colors, c })}
        </svg>
      )}
      {w >= 900 && (
        <div className="ju-mascot absolute bottom-0 right-[4%]">
          <Motif name={mascot} spec={{ look: "silhouette", ink: core.stripAccent, fills: c.fills }} height={mascot.startsWith("px-") ? 24 : 34} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- effects

const SHAPES = {
  petal: ["0 0 12 14", "M6,0 C10.5,4 10.5,10 6,14 C1.5,10 1.5,4 6,0 Z"],
  leaf: ["0 0 16 16", "M2,15 C2,7 7,1.5 15,1 C15,8.5 9.5,14 2,15 Z"],
  heart: ["0 0 16 14", "M8,14 C3,10 0,7.5 0,4.5 C0,2 2,0 4.5,0 C6,0 7.3,.8 8,2 C8.7,.8 10,0 11.5,0 C14,0 16,2 16,4.5 C16,7.5 13,10 8,14 Z"],
  star: ["0 0 16 16", "M8,0 L10,5.6 L16,6 L11.4,9.8 L12.9,16 L8,12.6 L3.1,16 L4.6,9.8 L0,6 L6,5.6 Z"],
  sparkle: ["0 0 16 16", "M8,0 C8.6,5 11,7.4 16,8 C11,8.6 8.6,11 8,16 C7.4,11 5,8.6 0,8 C5,7.4 7.4,5 8,0 Z"],
};
function Shape({ kind, size, color, style, className }) {
  const [vb, d] = SHAPES[kind];
  const [, , w, h] = vb.split(" ").map(Number);
  return (
    <svg viewBox={vb} width={size} height={f1((size * h) / w)} className={className} style={style} aria-hidden focusable="false">
      <path d={d} fill={color} />
    </svg>
  );
}
const KITE_PAIRS = [["#ef4444", "#facc15"], ["#22c55e", "#3b82f6"], ["#f97316", "#ec4899"], ["#a855f7", "#facc15"], ["#06b6d4", "#f43f5e"]];

function fxPalette(c, dark) {
  const list = uniq([...(c.garland?.[1] || []), ...c.fills]);
  const usable = list.filter((x) => (dark ? luminance(x) > 0.08 : luminance(x) < 0.8));
  return usable.length ? usable : list;
}

function particles(type, { n, dark, colors, w, clear }) {
  const col = (i) => colors[i % colors.length];
  switch (type) {
    case "snow":
      return Array.from({ length: n(42) }, (_, i) => {
        const s = 2 + rnd(i, 2) * 4;
        return (
          <span key={i} className="ju-p-col ju-p-fall" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${9 + rnd(i, 3) * 8}s`, animationDelay: `${-rnd(i, 4) * 16}s` }}>
            <span className="ju-p-sway block rounded-full" style={{ width: s, height: s, background: dark ? "#fff" : "#c3d0de", opacity: 0.5 + rnd(i, 5) * 0.5, animationDuration: `${3 + rnd(i, 6) * 3}s` }} />
          </span>
        );
      });
    case "confetti":
      return Array.from({ length: n(34) }, (_, i) => (
        <span key={i} className="ju-p-col ju-p-fall" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${7 + rnd(i, 3) * 6}s`, animationDelay: `${-rnd(i, 4) * 13}s` }}>
          <span className="ju-p-spin block rounded-[1px]" style={{ width: 5, height: 9, background: col(i), opacity: 0.85, animationDuration: `${1.5 + rnd(i, 6) * 2}s` }} />
        </span>
      ));
    case "rain":
      return Array.from({ length: n(56) }, (_, i) => (
        <span key={i} className="ju-p-col ju-p-fall" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${0.9 + rnd(i, 3) * 0.8}s`, animationDelay: `${-rnd(i, 4) * 2}s` }}>
          <span className="block w-px" style={{ height: 12 + rnd(i, 2) * 14, background: dark ? "rgba(255,255,255,.4)" : "rgba(14,116,144,.35)" }} />
        </span>
      ));
    case "sparkle":
    case "stars":
      return Array.from({ length: n(type === "stars" ? 30 : 34) }, (_, i) => (
        <span key={i} className="ju-p" style={{ left: `${rnd(i, 1) * 100}%`, top: `${rnd(i, 3) * 78}%` }}>
          <Shape
            kind={type === "stars" ? "star" : "sparkle"}
            size={f1(6 + rnd(i, 2) * (type === "stars" ? 7 : 9))}
            color={dark ? (i % 3 ? "#fde68a" : "#ffffff") : col(i)}
            className="ju-p-tw block"
            style={{ animationDuration: `${2.5 + rnd(i, 5) * 3}s`, animationDelay: `${-rnd(i, 4) * 5}s`, filter: dark ? "drop-shadow(0 0 4px rgba(253,230,138,.7))" : undefined }}
          />
        </span>
      ));
    case "colors":
      return Array.from({ length: n(dark ? 14 : 16) }, (_, i) => {
        const s = dark ? 70 + rnd(i, 2) * 110 : 18 + rnd(i, 2) * 26;
        return (
          <span
            key={i}
            className="ju-p ju-p-bloom rounded-full"
            style={{ left: `${rnd(i, 1) * 95}%`, top: `${rnd(i, 3) * 75}%`, width: s, height: s, background: col(i), filter: `blur(${dark ? 22 : 7}px)`, animationDuration: `${6 + rnd(i, 5) * 5}s`, animationDelay: `${-rnd(i, 4) * 10}s` }}
          />
        );
      });
    case "kites":
      return Array.from({ length: n(8) }, (_, i) => {
        const s = 16 + rnd(i, 2) * 14;
        const [a, b] = KITE_PAIRS[i % KITE_PAIRS.length];
        return (
          <span key={i} className="ju-p ju-p-kite" style={{ left: `${6 + rnd(i, 1) * 88}%`, top: `${5 + rnd(i, 3) * 40}%`, animationDuration: `${4 + rnd(i, 5) * 4}s`, animationDelay: `${-rnd(i, 4) * 6}s` }}>
            <span className="block rotate-45" style={{ width: s, height: s, background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} />
            <span className="mx-auto block w-px" style={{ height: s * 1.6, background: dark ? "rgba(255,255,255,.5)" : "rgba(41,37,36,.35)" }} />
          </span>
        );
      });
    case "petals":
    case "leaves":
      return Array.from({ length: n(type === "petals" ? 24 : 18) }, (_, i) => (
        <span key={i} className="ju-p-col ju-p-fall" style={{ left: `${rnd(i, 1) * 100}%`, animationDuration: `${10 + rnd(i, 3) * 9}s`, animationDelay: `${-rnd(i, 4) * 18}s` }}>
          <span className="ju-p-sway block" style={{ animationDuration: `${2.6 + rnd(i, 6) * 2.4}s` }}>
            <Shape kind={type === "petals" ? "petal" : "leaf"} size={f1((type === "petals" ? 7 : 10) + rnd(i, 2) * 7)} color={col(i)} className="ju-p-turn block" style={{ animationDuration: `${5 + rnd(i, 7) * 6}s`, opacity: 0.85 }} />
          </span>
        </span>
      ));
    case "hearts":
    case "balloons":
    case "lanterns":
    case "bubbles":
      return Array.from({ length: n({ hearts: 16, balloons: 10, lanterns: 12, bubbles: 18 }[type]) }, (_, i) => {
        const s = { hearts: 10 + rnd(i, 2) * 10, balloons: 16 + rnd(i, 2) * 12, lanterns: 10 + rnd(i, 2) * 9, bubbles: 8 + rnd(i, 2) * 16 }[type];
        let body;
        if (type === "hearts") body = <Shape kind="heart" size={f1(s)} color={col(i)} />;
        else if (type === "bubbles") body = <span className="block rounded-full" style={{ width: s, height: s, border: `1.5px solid ${dark ? "rgba(255,255,255,.6)" : "rgba(14,116,144,.45)"}`, background: dark ? "rgba(255,255,255,.06)" : "rgba(186,230,253,.25)" }} />;
        else if (type === "balloons") {
          body = (
            <span className="block">
              <span className="block rounded-[50%]" style={{ width: s, height: s * 1.2, background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), transparent 40%), ${col(i)}` }} />
              <span className="mx-auto block w-px" style={{ height: s, background: dark ? "rgba(255,255,255,.5)" : "rgba(41,37,36,.35)" }} />
            </span>
          );
        } else {
          body = <span className="block rounded-[40%_40%_35%_35%]" style={{ width: s, height: s * 1.3, background: "linear-gradient(#fde68a, #f97316)", boxShadow: `0 0 ${f1(s)}px ${f1(s * 0.3)}px rgba(251,146,60,.55)` }} />;
        }
        return (
          <span key={i} className="ju-p-col ju-p-rise" style={{ left: `${rnd(i, 1) * 96}%`, animationDuration: `${(type === "lanterns" ? 18 : 11) + rnd(i, 3) * 10}s`, animationDelay: `${-rnd(i, 4) * 22}s` }}>
            <span className="ju-p-sway block" style={{ animationDuration: `${3 + rnd(i, 6) * 3}s`, opacity: type === "bubbles" ? 0.9 : 0.85 }}>{body}</span>
          </span>
        );
      });
    case "fireflies":
    case "dust":
      return Array.from({ length: n(type === "dust" ? 34 : 22) }, (_, i) => {
        const s = type === "dust" ? 1.6 + rnd(i, 2) * 2.4 : 3 + rnd(i, 2) * 3;
        const glow = type === "dust" ? (dark ? "#fde68a" : "#d97706") : dark ? "#d9f99d" : "#84cc16";
        return (
          <span
            key={i}
            className="ju-p ju-p-drift rounded-full"
            style={{
              left: `${rnd(i, 1) * 100}%`, top: `${rnd(i, 3) * 85}%`, width: s, height: s, background: glow,
              boxShadow: type === "fireflies" ? `0 0 ${f1(s * 3)}px ${f1(s)}px ${glow}99` : undefined,
              "--dx": `${f1((rnd(i, 5) - 0.5) * 60)}px`, "--dy": `${f1(10 + rnd(i, 6) * 26)}px`,
              animationDuration: `${8 + rnd(i, 7) * 10}s`, animationDelay: `${-rnd(i, 4) * 12}s`, opacity: type === "dust" ? 0.7 : 1,
            }}
          />
        );
      });
    case "pixels":
      return Array.from({ length: n(26) }, (_, i) => {
        const s = rnd(i, 2) > 0.7 ? 8 : 5;
        return (
          <span key={i} className="ju-p-col ju-p-step" style={{ left: `${Math.round(rnd(i, 1) * 100)}%`, animationDuration: `${6 + rnd(i, 3) * 6}s`, animationDelay: `${-rnd(i, 4) * 12}s` }}>
            <span className="block" style={{ width: s, height: s, background: col(i), boxShadow: `${s}px 0 0 ${col(i + 1)}` }} />
          </span>
        );
      });
    case "speed": {
      // manga focus lines shoot in from the left and right edges and stop short of
      // the content column, so they never cross text; narrow screens get short edge ticks
      const side = (w - clear) / 2 - 12;
      const reach = side >= 48 ? side : 22;
      return Array.from({ length: n(16) }, (_, i) => {
        const left = i % 2 === 0;
        return (
          <span
            key={i}
            className="ju-p ju-p-speed"
            style={{
              left: left ? 0 : "auto", right: left ? "auto" : 0, top: `${4 + rnd(i, 3) * 88}%`, width: f1(reach * (0.35 + rnd(i, 2) * 0.65)), height: rnd(i, 5) > 0.5 ? 2 : 1,
              transformOrigin: left ? "0 50%" : "100% 50%",
              background: dark ? "rgba(255,255,255,.6)" : "rgba(10,10,10,.42)", animationDuration: `${2.2 + rnd(i, 6) * 2.6}s`, animationDelay: `${-rnd(i, 4) * 5}s`,
            }}
          />
        );
      });
    }
    case "birds":
      return Array.from({ length: n(3) }, (_, i) => (
        <span key={i} className="ju-p-track" style={{ top: `${8 + rnd(i, 1) * 34}%`, animationDuration: `${26 + rnd(i, 2) * 18}s`, animationDelay: `${-rnd(i, 3) * 30}s` }}>
          <svg width="70" height="34" viewBox="0 0 70 34" aria-hidden focusable="false" className="block">
            {[[6, 14], [22, 6], [24, 22], [40, 12], [54, 20]].slice(0, 3 + (i % 3)).map(([x, y], k) => (
              <path key={k} className="ju-p-flap" style={{ animationDelay: `${-k * 0.13}s`, transformBox: "fill-box" }} d={`M${x},${y} q4,-5 8,0 q4,-5 8,0`} fill="none" stroke={dark ? "rgba(255,255,255,.75)" : "rgba(41,37,36,.55)"} strokeWidth="1.5" strokeLinecap="round" />
            ))}
          </svg>
        </span>
      ));
    case "eyes":
      if (!dark) return null;
      return Array.from({ length: n(5) }, (_, i) => (
        <span
          key={i}
          className="ju-p ju-p-eyes"
          style={{ left: `${8 + rnd(i, 1) * 84}%`, top: `${58 + rnd(i, 3) * 26}%`, animationDuration: `${7 + rnd(i, 5) * 6}s`, animationDelay: `${-rnd(i, 4) * 9}s` }}
        >
          <svg width={w < 640 ? 14 : 18} height="6" viewBox="0 0 18 6" aria-hidden focusable="false" className="block" style={{ filter: "drop-shadow(0 0 3px rgba(251,191,36,.9))" }}>
            <ellipse cx="3.5" cy="3" rx="3" ry="2.2" fill="#fbbf24" />
            <ellipse cx="14.5" cy="3" rx="3" ry="2.2" fill="#fbbf24" />
            <ellipse cx="3.5" cy="3" rx=".8" ry="2" fill="#1c1917" />
            <ellipse cx="14.5" cy="3" rx=".8" ry="2" fill="#1c1917" />
          </svg>
        </span>
      ));
    default:
      return null;
  }
}

// The light effect in a box (the home sky, the top of an inner page, a preview).
// clear: the width of the content column the long effects keep out of
export function Particles({ type, c, dark = false, dense = 1, clear = 1280, className = "", style }) {
  const [ref, { w }] = useSize();
  const reduce = useReducedMotion();
  usePauseOffscreen(ref);
  const scale = (w && w < 640 ? 0.55 : 1) * dense;
  const n = (k) => Math.max(1, Math.round(k * scale));
  const colors = fxPalette(c, dark);
  return (
    <div ref={ref} aria-hidden className={`ju-decor ju-particles pointer-events-none overflow-hidden ${className}`} style={style}>
      {w > 0 && !reduce && particles(type, { n, dark, colors, w, clear })}
    </div>
  );
}

function PageFx({ theme, height }) {
  const c = catalogOf(theme.preset);
  if (!theme.effects || !c.fx || c.fx === "eyes") return null;
  const mask = "linear-gradient(#000 45%, transparent)";
  return (
    <Particles
      type={c.fx}
      c={c}
      dense={0.7}
      className="absolute inset-x-0 top-0 z-[35]"
      style={{ height: height || "min(85vh, 820px)", WebkitMaskImage: mask, maskImage: mask }}
    />
  );
}

// ------------------------------------------------------- margin sketches

// One sketch, mounted the theme's way.
export function Mounted({ name, c, size, frame = c.frame || "none", draw = true, className = "", style }) {
  const darkPanel = frame === "card";
  const spec = darkPanel ? darkSpec(c) : lightSpec(c);
  const art = <Motif name={name} spec={spec} fit={f1(size * (frame === "none" ? 1 : 0.72))} draw={draw} />;
  if (frame === "sticker") {
    return (
      <div className={className} style={{ filter: "drop-shadow(1.5px 0 0 #fff) drop-shadow(-1.5px 0 0 #fff) drop-shadow(0 1.5px 0 #fff) drop-shadow(0 -1.5px 0 #fff) drop-shadow(0 3px 4px rgba(0,0,0,.18))", ...style }}>{art}</div>
    );
  }
  if (frame === "card") {
    const grid = c.look === "blueprint" ? "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px) 0 0/12px 12px, linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px) 0 0/12px 12px, " : "";
    return (
      <div className={`grid place-items-center rounded-2xl shadow-lg ring-1 ring-black/10 ${className}`} style={{ width: size, height: size, background: `${grid}${c.panel || "#111827"}`, ...style }}>{art}</div>
    );
  }
  if (frame === "polaroid") {
    return (
      <div className={`relative bg-white p-2 pb-6 shadow-lg ring-1 ring-black/5 ${className}`} style={style}>
        <span className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 rotate-[-4deg] bg-amber-200/70" />
        <div className="grid place-items-center bg-[#f6efe2]" style={{ width: f1(size * 0.86), height: f1(size * 0.8) }}>{art}</div>
      </div>
    );
  }
  if (frame === "manga") {
    return (
      <div
        className={`grid place-items-center border-[3px] border-black bg-white shadow-[4px_4px_0_#000] ${className}`}
        style={{ width: size, height: size, background: "repeating-conic-gradient(from 0deg at 50% 50%, #fff 0deg 5deg, #f1f1f1 5deg 8deg)", ...style }}
      >
        {art}
      </div>
    );
  }
  return <div className={className} style={style}>{art}</div>;
}

// start / step: where the first sketch sits and the room between them
// (the admin preview packs them closer).
// Full-width dark bands (a hero marked data-ju-dark) as [top, bottom] in the
// gutter's own pixels; the admin preview is scaled down, hence the divide.
function darkBands(root) {
  const box = root.getBoundingClientRect();
  const scale = root.offsetHeight ? box.height / root.offsetHeight : 1;
  return [...(root.parentElement?.querySelectorAll("[data-ju-dark]") || [])].map((el) => {
    const r = el.getBoundingClientRect();
    return [Math.round((r.top - box.top) / scale), Math.round((r.bottom - box.top) / scale)];
  });
}

function Gutters({ theme, start = 300, step = 640, end = 460 }) {
  const c = catalogOf(theme.preset);
  const [ref, { w, h }] = useSize();
  const gut = (w - 1280) / 2;
  const on = gut >= 72 && c.side?.length;
  const size = Math.min(132, Math.round(gut - 30));

  // pencil on paper: a sketch never sits on a dark hero, it waits below it
  const [bands, setBands] = useState([]);
  useLayoutEffect(() => {
    if (!on || !ref.current) return;
    const next = darkBands(ref.current);
    setBands((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [on, w, h, ref]);
  const slots = [];
  if (on) {
    let y = start;
    let k = 0;
    while (y < h - end) {
      const band = bands.find(([top, bottom]) => y + size > top - 40 && y < bottom + 40);
      if (band) {
        y = band[1] + 140;
        continue;
      }
      slots.push({ y, k });
      y += step;
      k += 1;
    }
  }

  // sketches fade in (and draw themselves) when scrolled to
  useEffect(() => {
    const el = ref.current;
    if (!el || !slots.length) return undefined;
    const items = el.querySelectorAll(".ju-doodle:not(.ju-in)");
    if (typeof IntersectionObserver === "undefined") {
      items.forEach((d) => d.classList.add("ju-in"));
      return undefined;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("ju-in");
          io.unobserve(e.target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach((d) => io.observe(d));
    return () => io.disconnect();
  });

  const anims = ["ju-float", "ju-sway", "ju-bob"];
  const tilt = [-6, 5, -3, 7, -8, 4];
  // Loose sketches multiply with the page like pencil on paper (and nearly
  // vanish over a dark band). No z-index here: that would cut them off from
  // the page they blend with.
  const blend = (c.frame || "none") === "none" && c.look !== "neon" ? "multiply" : undefined;
  return (
    <div ref={ref} aria-hidden className="ju-decor pointer-events-none absolute inset-0 overflow-hidden">
      {slots.map(({ y, k }) => {
        const left = k % 2 === 0;
        const name = c.side[k % c.side.length];
        return (
          <div key={k} className="ju-doodle absolute" style={{ top: y, [left ? "left" : "right"]: Math.max(8, Math.round(gut / 2 - size / 2)), mixBlendMode: blend }}>
            <div className={anims[k % 3]} style={{ "--r": `${tilt[k % tilt.length]}deg`, animationDelay: `${-k * 1.3}s` }}>
              <Mounted name={name} c={c} size={size} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ------------------------------------------------- landscape over footer

const BACK_HILLS = "M0,100 L0,40 C80,22 150,18 230,30 C300,40 340,14 430,10 C520,6 560,30 640,34 C720,38 780,16 880,12 C980,8 1030,32 1120,36 C1200,40 1260,20 1340,18 C1390,17 1420,24 1440,28 L1440,100 Z";
const MID_HILLS = "M0,100 L0,62 C60,56 120,48 190,52 C240,55 270,44 320,42 C370,40 400,56 460,58 C540,60 600,48 680,46 C760,44 800,58 880,60 C960,62 1020,46 1100,44 C1180,42 1220,56 1300,58 C1360,59 1410,52 1440,50 L1440,100 Z";
const GROUNDS = {
  hills: "M0,100 L0,70 C120,62 220,58 330,66 C450,74 520,56 640,60 C760,64 860,72 980,64 C1100,56 1200,62 1300,68 C1360,71 1400,66 1440,64 L1440,100 Z",
  dunes: "M0,100 L0,72 C90,60 200,58 300,68 C380,76 460,62 560,58 C680,54 760,72 860,70 C960,68 1040,56 1160,60 C1260,64 1340,74 1440,66 L1440,100 Z",
  rocks: "M0,100 L0,72 C40,72 60,58 96,56 C130,54 150,70 190,71 L330,71 C350,60 380,48 420,48 C460,48 480,62 500,70 L700,71 C730,66 760,56 800,58 C836,60 850,70 880,71 L1080,71 C1100,58 1140,46 1180,47 C1222,48 1240,62 1262,70 L1440,70 L1440,100 Z",
  grass: "M0,100 L0,70 C200,64 400,66 600,70 C800,74 1000,66 1200,64 C1300,63 1380,66 1440,68 L1440,100 Z",
  water: "M0,100 L0,66 C80,62 180,62 260,68 C300,71 330,74 360,76 L1080,76 C1120,72 1160,66 1240,63 C1320,60 1390,62 1440,64 L1440,100 Z",
};
const ITEM_SIZE = {
  acacia: 0.62, pine: 0.58, temple: 0.52, hut: 0.36, tent: 0.4, camel: 0.42, "leopard-sit": 0.42, "leopard-lying": 0.24, heron: 0.42, croc: 0.16,
  sheep: 0.24, elephant: 0.42, jeep: 0.27, peacock: 0.48, owl: 0.3, telescope: 0.32, burst: 0.34, "px-leopard": 0.3, "px-cloud": 0.2,
};
// where things stand, by how many fit: the middle stays clear for the jeep
const SCENE_X = { 2: [16, 78], 3: [12, 40, 84], 4: [8, 30, 66, 88], 6: [5, 19, 34, 63, 79, 93] };

function Scene({ theme, height }) {
  const c = catalogOf(theme.preset);
  const [ref, { w }] = useSize();
  const H = height || (w < 640 ? 88 : w < 1024 ? 120 : 150);
  const small = w < 640;
  const s = c.scene || { ground: "hills", items: ["acacia", "leopard-sit"] };
  const count = small ? Math.min(3, s.items.length) : w >= 1500 && s.items.length > 2 ? 6 : Math.min(4, s.items.length);
  const items = Array.from({ length: count }, (_, i) => s.items[i % s.items.length]);
  const xs = SCENE_X[count] || SCENE_X[4];
  const sil = { look: "silhouette", ink: "#0f0a17", fills: c.fills };
  const sky = (c.sky || []).slice(0, small ? 1 : 2);
  return (
    <div ref={ref} aria-hidden className="ju-decor pointer-events-none absolute inset-0 overflow-hidden">
      {w > 0 && (
        <>
          {sky.map((name, i) => (
            <div key={name + i} className={i ? "ju-bob absolute" : "ju-float absolute"} style={{ left: `${i ? 72 : 14}%`, top: f1(H * (i ? 0.04 : 0.1)) }}>
              <Motif name={name} spec={lightSpec(c)} fit={f1(H * (i ? 0.3 : 0.34))} />
            </div>
          ))}
          <span className="ju-p-track" style={{ top: f1(H * 0.12), animationDuration: "46s", animationDelay: "-12s" }}>
            <svg width="60" height="20" viewBox="0 0 60 20" className="block" focusable="false">
              {[[4, 10], [20, 4], [34, 12]].map(([x, y], k) => (
                <path key={k} className="ju-p-flap" style={{ animationDelay: `${-k * 0.15}s`, transformBox: "fill-box" }} d={`M${x},${y} q3.5,-4.5 7,0 q3.5,-4.5 7,0`} fill="none" stroke="rgba(15,10,23,.55)" strokeWidth="1.4" strokeLinecap="round" />
              ))}
            </svg>
          </span>
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" width="100%" height={f1(H * 0.78)} className="absolute inset-x-0 bottom-0 block" focusable="false">
            <path d={BACK_HILLS} fill={`color-mix(in oklab, ${c.fills[0]} 28%, #d9d1c5)`} opacity=".7" />
            <path d={MID_HILLS} fill={`color-mix(in oklab, ${c.fills[0]} 22%, #6b5a66)`} opacity=".55" />
          </svg>
          {items.map((name, i) => (
            <div key={name + i} className="absolute" style={{ left: `${xs[i]}%`, bottom: f1(H * 0.22), transform: "translateX(-50%)" }}>
              <Motif name={name} spec={sil} height={f1(H * (ITEM_SIZE[name] || 0.4))} mirror={i % 2 === 1 && !name.startsWith("px-")} still />
            </div>
          ))}
          {s.ground !== "water" && (
            <div className="ju-s-drive absolute inset-x-0" style={{ bottom: f1(H * 0.2) }}>
              <div className="ju-s-bump inline-block">
                <Motif name="jeep" spec={sil} height={f1(H * 0.22)} still />
              </div>
            </div>
          )}
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" width="100%" height={f1(H * 0.5)} className="absolute inset-x-0 bottom-0 block" focusable="false">
            <path d={GROUNDS[s.ground] || GROUNDS.hills} fill="#0f0a17" />
            {s.ground === "grass" && (
              <path
                d={Array.from({ length: 48 }, (_, i) => {
                  const x = 15 + i * 30 + rnd(i, 1) * 10;
                  const y = 70 - 2 + Math.sin(i) * 2;
                  return `M${f1(x)},${f1(y + 4)} L${f1(x + 3)},${f1(y - 7 - rnd(i, 2) * 6)} L${f1(x + 6)},${f1(y + 4)} Z`;
                }).join(" ")}
                fill="#0f0a17"
              />
            )}
            {s.ground === "water" && (
              <g className="ju-s-shimmer">
                <path d="M420,84 L560,84 M640,90 L820,90 M900,84 L1010,84 M500,94 L600,94 M760,96 L900,96" stroke={c.fills[1] === "#ffffff" ? "#93c5fd" : c.fills[1]} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".7" />
              </g>
            )}
          </svg>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------- home page sky & card

function Hero({ theme }) {
  const c = catalogOf(theme.preset);
  const [ref, { w }] = useSize();
  const spec = darkSpec(c);
  const sky = c.sky || [];
  const full = theme.decor === "full";
  // [left, top, height, which sketch, motion]: corners on phones, the margins beside the headline on wide screens
  let spots = [];
  if (w >= 1280) spots = [["3%", "12%", 64, 0, "ju-float"], ["9%", "38%", 48, 1, "ju-bob"], ["88%", "10%", 58, 2, "ju-bob"], ["93%", "34%", 44, 0, "ju-float"]];
  else if (w >= 640) spots = [["3%", "14px", 46, 0, "ju-float"], ["91%", "12px", 44, 2, "ju-bob"]];
  else if (w > 0) spots = [["2.5%", "8px", 34, 0, "ju-float"], ["86%", "8px", 32, 2, "ju-bob"]];
  return (
    <div ref={ref} aria-hidden className="ju-decor pointer-events-none absolute inset-0 z-[5]">
      {theme.effects && c.fx && <Particles type={c.fx} c={c} dark clear={900} className="absolute inset-0" />}
      {full && sky.length > 0 && spots.map(([left, top, h, k, anim], i) => (
        <div key={i} className={`absolute ${anim}`} style={{ left, top, animationDelay: `${-i * 1.7}s` }}>
          <div className="ju-in">
            <Motif name={sky[k % sky.length]} spec={spec} fit={h} draw />
          </div>
        </div>
      ))}
    </div>
  );
}

function CardArt({ theme }) {
  const c = catalogOf(theme.preset);
  const [ref, { w }] = useSize();
  if (theme.decor !== "full") return null;
  const name = c.side?.[0] || c.sky?.[0];
  if (!name) return null;
  const size = w && w < 520 ? 64 : 112;
  return (
    <div ref={ref} aria-hidden className="ju-decor pointer-events-none absolute inset-0">
      {w > 0 && (
        <div className="ju-float absolute right-4 top-4 @lg:right-8 @lg:top-7" style={{ "--r": "-6deg" }}>
          <Mounted name={name} c={c} size={size} draw={false} />
        </div>
      )}
    </div>
  );
}

export const PARTS = { garland: Garland, gutters: Gutters, fx: PageFx, scene: Scene, hero: Hero, card: CardArt };
