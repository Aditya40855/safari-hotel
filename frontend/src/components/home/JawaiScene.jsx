import React from "react";

/**
 * JawaiScene
 * Original, hand-built SVG of Jawai at dusk: granite hills, the dam,
 * a hilltop temple, a leopard resting on a rock and a safari gypsy
 * driving in along the shore. Pure SVG + CSS animations (see index.css),
 * no images, so it is light and sharp on every screen.
 */
const LANTERNS = [
  [640, 250, 0], [760, 210, 2.5], [980, 240, 5], [520, 200, 7.5], [1080, 190, 10], [860, 260, 12.5],
];

export default function JawaiScene({ className = "", viewBox = "0 0 1600 600", festive = false }) {
  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio="xMaxYMax slice"
      role="img"
      aria-label="Illustration of a leopard resting on a granite hill above Jawai dam at sunset while a safari jeep arrives"
    >
      <defs>
        <linearGradient id="ju-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3448" stopOpacity="0" />
          <stop offset="0.45" stopColor="#c55a45" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f6aa5e" stopOpacity="0.95" />
        </linearGradient>
        <radialGradient id="ju-sunglow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd59a" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#f99a4f" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f99a4f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ju-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0c9" />
          <stop offset="1" stopColor="#f8a24c" />
        </linearGradient>
        <linearGradient id="ju-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e99a5c" />
          <stop offset="0.35" stopColor="#a8524b" />
          <stop offset="1" stopColor="#3b1d2c" />
        </linearGradient>
        <linearGradient id="ju-farhill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a4552" />
          <stop offset="1" stopColor="#6b3446" />
        </linearGradient>
        <linearGradient id="ju-midhill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f2130" />
          <stop offset="1" stopColor="#24121c" />
        </linearGradient>
        <linearGradient id="ju-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="ju-lampglow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>


      {/* sun */}
      <circle className="ju-sun" cx="880" cy="290" r="260" fill="url(#ju-sunglow)" />
      <circle cx="880" cy="296" r="56" fill="url(#ju-sun)" />

      {/* sky lanterns for celebrations */}
      {festive && (
        <g>
          {LANTERNS.map(([x, y, d], i) => (
            <g key={i} className="ju-lantern" style={{ animationDelay: `${d * 0.6}s` }}>
              <circle cx={x} cy={y} r="22" fill="url(#ju-lampglow)" />
              <path d={`M${x - 7},${y - 9} h14 l-2,18 h-10 Z`} fill="#ffc46b" />
              <rect x={x - 4} y={y + 9} width="8" height="2" fill="#ffefc4" />
            </g>
          ))}
        </g>
      )}

      {/* birds */}
      <g className="ju-birds" fill="none" stroke="#2a1520" strokeWidth="2.2" strokeLinecap="round">
        <path className="ju-bird" d="M0,120 q8,-8 16,0 q8,-8 16,0" />
        <path className="ju-bird" style={{ animationDelay: "0.2s" }} d="M40,100 q6,-6 12,0 q6,-6 12,0" />
        <path className="ju-bird" style={{ animationDelay: "0.4s" }} d="M70,132 q5,-5 10,0 q5,-5 10,0" />
      </g>

      {/* far granite hills */}
      <path
        fill="url(#ju-farhill)"
        d="M0,330 L0,262 C40,236 90,226 130,248 C160,212 220,198 262,234 C292,256 318,276 350,272 C380,238 430,226 470,258 C500,282 540,298 590,296 C620,292 640,290 660,298 L960,304 C990,280 1030,266 1070,282 C1090,268 1130,258 1170,286 C1210,262 1270,250 1320,278 C1360,240 1430,228 1480,262 C1520,250 1570,252 1600,268 L1600,330 Z"
      />

      {/* hilltop temple with a lamp */}
      <g fill="#5a2a3b">
        <path d="M204,214 L204,202 L208,202 L215,186 L222,202 L226,202 L226,214 Z" />
        <path d="M215,186 L215,176" stroke="#5a2a3b" strokeWidth="1.5" />
        <path d="M215,176 L223,179 L215,182 Z" fill="#e0703c" />
      </g>
      <circle className="ju-lamp" cx="215" cy="207" r="16" fill="url(#ju-lampglow)" />
      <circle className="ju-lamp" cx="215" cy="207" r="2.2" fill="#ffe0a0" />

      {/* Jawai dam water */}
      <rect x="0" y="296" width="1600" height="160" fill="url(#ju-water)" />
      <g fill="#ffd79a">
        <ellipse className="ju-shimmer" cx="880" cy="318" rx="70" ry="2.4" />
        <ellipse className="ju-shimmer" style={{ animationDelay: "0.8s" }} cx="870" cy="334" rx="52" ry="2" />
        <ellipse className="ju-shimmer" style={{ animationDelay: "1.6s" }} cx="890" cy="350" rx="38" ry="1.8" />
        <ellipse className="ju-shimmer" style={{ animationDelay: "2.4s" }} cx="875" cy="368" rx="26" ry="1.6" />
        <ellipse className="ju-shimmer" style={{ animationDelay: "3.2s" }} cx="885" cy="388" rx="16" ry="1.4" />
      </g>

      {/* near granite: small outcrop left, leopard hill right */}
      <path
        fill="url(#ju-midhill)"
        d="M0,450 L0,330 C40,312 92,316 122,338 C146,326 176,330 196,352 C214,368 226,400 232,450 Z"
      />
      <path
        fill="url(#ju-midhill)"
        d="M1000,450 C1020,380 1060,300 1110,252 C1130,234 1152,226 1180,224 C1250,216 1320,216 1384,224 C1420,230 1440,244 1460,266 C1490,298 1510,330 1530,360 C1560,350 1590,352 1600,356 L1600,450 Z"
      />
      {/* granite rim-light & cracks */}
      <g fill="none" strokeLinecap="round">
        <path d="M1080,296 C1110,254 1140,232 1180,224" stroke="#f0a060" strokeOpacity="0.4" strokeWidth="2" />
        <path d="M1150,280 C1170,320 1160,370 1180,420" stroke="#5a3344" strokeWidth="1.6" />
        <path d="M1300,236 C1290,290 1312,340 1300,410" stroke="#5a3344" strokeWidth="1.4" />
        <path d="M1470,300 C1480,330 1470,370 1490,420" stroke="#5a3344" strokeWidth="1.2" />
      </g>

      {/* leopard resting on the rock, head up, watching the valley */}
      <g transform="translate(1146,143) scale(1.5)">
        <path
          className="ju-tail"
          d="M155,46 C170,52 176,70 172,86 C171,92 174,96 180,95"
          fill="none"
          stroke="#120a10"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          fill="#120a10"
          d="M0,52 L4,47 C10,46 22,46 30,45 C32,40 32,34 30,30 C28,26 25,24 22,23 C18,23 13,22 10,20 C6,19 3,17 3,14 C3,11 4,9 6,8 C8,5 11,3 14,2 C18,0 24,0 28,2 C34,4 38,8 40,13 C44,17 48,18 54,17 C70,13 88,12 104,13 C120,14 134,16 144,22 C154,28 160,36 160,44 C160,49 157,52 152,52 Z"
        />
        <path fill="#120a10" d="M15,3 C14,-2 19,-5 22,0 Z" />
        <path className="ju-ear" fill="#120a10" d="M24,2 C24,-4 31,-6 33,0 Z" />
        <path
          d="M6,8 C8,5 11,3 14,2 C18,0 24,0 28,2 C34,4 38,8 40,13 C44,17 48,18 54,17 C70,13 88,12 104,13 C120,14 134,16 144,22 C154,28 160,36 160,44"
          fill="none"
          stroke="#f6aa5e"
          strokeOpacity="0.6"
          strokeWidth="1"
        />
        <circle cx="12" cy="9" r="1.1" fill="#f6c46a" />
      </g>

      {/* shoreline ground */}
      <path
        fill="#150b12"
        d="M0,600 L0,446 C180,436 380,452 600,446 C820,440 1020,452 1240,444 C1400,438 1500,446 1600,440 L1600,600 Z"
      />

      {/* acacia trees */}
      <g fill="#150b12" stroke="#150b12" strokeLinecap="round">
        <path d="M120,448 C122,420 118,400 126,378 M124,404 C110,392 96,386 84,380 M126,392 C140,384 152,378 168,374" fill="none" strokeWidth="5" />
        <path d="M60,382 C80,360 120,352 160,356 C190,358 214,366 222,376 C190,384 110,388 60,382 Z" stroke="none" />
        <path d="M1478,446 C1476,420 1482,404 1474,386 M1476,402 C1490,394 1502,390 1514,386 M1474,394 C1462,388 1450,384 1438,382" fill="none" strokeWidth="4.5" />
        <path d="M1420,388 C1440,368 1480,362 1516,366 C1540,368 1556,376 1562,384 C1530,392 1460,394 1420,388 Z" stroke="none" />
      </g>

      {/* grass tufts */}
      <g stroke="#150b12" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M300,450 l-6,-14 M304,450 l0,-18 M308,450 l7,-13" />
        <path d="M820,448 l-5,-12 M824,448 l1,-16 M828,448 l6,-11" />
        <path d="M1110,452 l-6,-13 M1114,452 l0,-17 M1118,452 l6,-12" />
        <path d="M1330,446 l-5,-12 M1334,446 l1,-15 M1338,446 l6,-11" />
      </g>

      {/* safari gypsy arriving along the shore */}
      <g className="ju-jeep">
        <g transform="translate(800,367)">
          <polygon className="ju-beam" points="168,38 360,10 360,80" fill="url(#ju-beam)" />
          <g className="ju-dust-wrap" fill="#c98a62">
            <circle className="ju-dust" cx="-6" cy="70" r="9" />
            <circle className="ju-dust" style={{ animationDelay: "0.35s" }} cx="4" cy="74" r="7" />
            <circle className="ju-dust" style={{ animationDelay: "0.7s" }} cx="-14" cy="66" r="6" />
          </g>
          <g className="ju-jeep-body" fill="#100810">
            {/* roll bar */}
            <path d="M14,30 L18,2 L96,2 L100,30" fill="none" stroke="#100810" strokeWidth="4" strokeLinejoin="round" />
            {/* guests */}
            <circle cx="36" cy="14" r="6.5" />
            <path d="M27,30 C27,22 45,22 45,30 Z" />
            <circle cx="60" cy="12" r="6.5" />
            <path d="M51,30 C51,20 69,20 69,30 Z" />
            <circle cx="84" cy="15" r="6" />
            <path d="M76,30 C76,23 92,23 92,30 Z" />
            {/* spare tyre */}
            <circle cx="-2" cy="44" r="11" />
            {/* body */}
            <path d="M2,60 L2,30 L106,30 L116,10 L121,10 L114,32 L158,34 Q168,35 168,42 L168,58 Q168,62 162,62 L150,62 A18,18 0 0 0 114,62 L56,62 A18,18 0 0 0 20,62 L6,62 Q2,62 2,60 Z" />
            <rect x="160" y="38" width="8" height="5" rx="2" fill="#ffd98a" />
          </g>
          {[38, 132].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="64" r="15" fill="#100810" />
              <g className="ju-wheel">
                <circle cx={cx} cy="64" r="8" fill="none" stroke="#3b2430" strokeWidth="2" />
                <path d={`M${cx - 8},64 H${cx + 8} M${cx},56 V72`} stroke="#3b2430" strokeWidth="2" />
              </g>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
