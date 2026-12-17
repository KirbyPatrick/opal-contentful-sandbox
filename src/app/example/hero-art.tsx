/**
 * Hero artwork for the two hero_banner variations. The demo has no photos, so each variation gets a hand-drawn
 * stand-in that is structurally different, the way the real test would be:
 * - lifestyle: a wide neighborhood scene behind the text (people, storefront, evening light).
 * - product: a still life of the menu (jar, pre-rolls, gummies, cartridge) in a panel next to the text.
 * Both are decorative. The headline and copy carry the meaning, so they are hidden from assistive tech.
 */

const PEOPLE = [
  { x: 790, body: "#1f4d3a", skin: "#c98f68", hair: "#2b1d16" },
  { x: 870, body: "#e8a33d", skin: "#8a5a3c", hair: "#1a1210" },
  { x: 960, body: "#b9a4e8", skin: "#f0c7a0", hair: "#7a4a22" },
] as const;

const STRIPES = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const LIGHTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function LifestyleScene() {
  return (
    <svg className="jr-hero-scene" viewBox="0 0 1200 520" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="jr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7dca8" />
          <stop offset="1" stopColor="#f2b58a" />
        </linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#jr-sky)" />
      <circle cx="930" cy="120" r="64" fill="#fcebbd" />
      <path d="M0 360 C150 300 280 330 420 300 C560 270 640 330 800 300 C960 270 1080 320 1200 290 L1200 440 L0 440 Z" fill="#9cc2a2" />
      <path d="M0 400 C180 350 320 380 520 350 C720 320 900 380 1200 340 L1200 460 L0 460 Z" fill="#7fa98a" />
      <rect y="430" width="1200" height="90" fill="#6f9b78" />
      <path d="M0 462 L1200 462 L1200 520 L0 520 Z" fill="#d9cbb4" />
      {/* storefront */}
      <rect x="660" y="200" width="420" height="232" fill="#f4eee2" />
      <rect x="650" y="180" width="440" height="30" fill="#1f4d3a" />
      <rect x="715" y="150" width="310" height="40" rx="8" fill="#163a2b" />
      <text x="870" y="179" textAnchor="middle" fontSize="24" fontWeight="700" fill="#f4eee2" fontFamily="system-ui, sans-serif">Juniper Row</text>
      <g transform="translate(675 215)">
        {STRIPES.map((i) => (
          <path key={i} d={`M${i * 51} 0 h51 l-6 42 h-51 z`} fill={i % 2 === 0 ? "#e8a33d" : "#fbf5e6"} />
        ))}
      </g>
      <rect x="690" y="275" width="150" height="120" rx="6" fill="#ffe7a8" />
      <rect x="900" y="275" width="150" height="120" rx="6" fill="#ffe7a8" />
      <rect x="845" y="290" width="50" height="142" rx="6" fill="#1f4d3a" />
      <circle cx="884" cy="365" r="4" fill="#e8a33d" />
      <rect x="700" y="395" width="130" height="10" fill="#d4c7a8" />
      <path d="M700 395 c4 -22 14 -22 18 0 M760 395 c4 -30 16 -30 20 0 M800 395 c4 -18 14 -18 18 0" stroke="#4a8a64" strokeWidth="6" fill="none" strokeLinecap="round" />
      {/* string lights */}
      <path d="M560 120 C700 190 860 90 1160 150" stroke="#6b5a45" strokeWidth="2" fill="none" />
      {LIGHTS.map((i) => (
        <circle key={i} cx={600 + i * 56} cy={130 + Math.sin(i * 0.9) * 28 + i * 3} r="6" fill="#fff0b8" />
      ))}
      {/* trees */}
      <rect x="578" y="330" width="14" height="110" fill="#6b4a32" />
      <circle cx="585" cy="320" r="58" fill="#4a8a64" />
      <rect x="1124" y="340" width="14" height="100" fill="#6b4a32" />
      <circle cx="1131" cy="330" r="52" fill="#5a9a74" />
      {/* neighbors chatting out front */}
      {PEOPLE.map((p, i) => (
        <g key={p.x} transform={`translate(${p.x} 0)`}>
          <ellipse cx="0" cy="472" rx="34" ry="8" fill="#000" opacity="0.12" />
          <rect x="-20" y="376" width="40" height="92" rx="16" fill={p.body} />
          <circle cx="0" cy="356" r="19" fill={p.skin} />
          <path d="M-19 354 C-19 332 19 332 19 354 C10 344 -10 344 -19 354 Z" fill={p.hair} />
          {i === 1 && <rect x="14" y="412" width="22" height="28" rx="3" fill="#fbf5e6" stroke="#1f4d3a" strokeWidth="2" />}
        </g>
      ))}
    </svg>
  );
}

const BUDS = [
  [0, 0, 16], [-14, 8, 13], [14, 8, 13], [-6, -12, 12], [8, -10, 12],
] as const;

export function ProductStill() {
  return (
    <svg className="jr-hero-still" viewBox="0 0 480 400" aria-hidden="true" focusable="false">
      <rect width="480" height="400" rx="22" fill="#f6f1e6" />
      <rect x="0" y="300" width="480" height="100" rx="0" fill="#e8dcc0" />
      <rect x="0" y="296" width="480" height="10" fill="#c9b48a" />
      {/* flower jar */}
      <rect x="40" y="170" width="120" height="126" rx="14" fill="#eef5ee" stroke="#b9cfbf" strokeWidth="3" />
      <rect x="34" y="144" width="132" height="34" rx="9" fill="#1f4d3a" />
      <g transform="translate(100 240)">
        {BUDS.map(([cx, cy, r]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} fill="#6fae6a" stroke="#4a8a64" strokeWidth="2" />)}
      </g>
      <rect x="62" y="262" width="76" height="22" rx="4" fill="#fbf5e6" />
      <rect x="70" y="270" width="60" height="5" rx="2" fill="#1f4d3a" />
      {/* pre-rolls */}
      <g transform="translate(200 300)">
        <rect x="0" y="-128" width="20" height="128" rx="9" fill="#f7f0dc" stroke="#d4c7a8" strokeWidth="2" transform="rotate(-8 10 -64)" />
        <rect x="26" y="-146" width="20" height="146" rx="9" fill="#f7f0dc" stroke="#d4c7a8" strokeWidth="2" />
        <rect x="52" y="-122" width="20" height="122" rx="9" fill="#f7f0dc" stroke="#d4c7a8" strokeWidth="2" transform="rotate(8 62 -61)" />
        <rect x="26" y="-146" width="20" height="14" rx="7" fill="#b9742b" />
      </g>
      {/* gummies jar */}
      <rect x="296" y="196" width="92" height="100" rx="12" fill="#fbeaf0" stroke="#e5c1c9" strokeWidth="3" />
      <rect x="290" y="174" width="104" height="28" rx="8" fill="#e8a33d" />
      <circle cx="322" cy="262" r="13" fill="#f2a7c3" />
      <circle cx="354" cy="268" r="13" fill="#f7d56b" />
      <circle cx="338" cy="240" r="13" fill="#b9a4e8" />
      <circle cx="366" cy="242" r="11" fill="#6fae6a" />
      {/* cartridge */}
      <rect x="414" y="176" width="34" height="120" rx="10" fill="#2b2f2d" />
      <rect x="420" y="150" width="22" height="30" rx="6" fill="#e8a33d" />
      <rect x="420" y="210" width="22" height="46" rx="5" fill="#f7d56b" opacity="0.85" />
      {/* price tags */}
      <g fontFamily="system-ui, sans-serif" fontWeight="700" fontSize="18" fill="#1d2421">
        <rect x="58" y="320" width="84" height="38" rx="10" fill="#e8a33d" />
        <text x="100" y="346" textAnchor="middle">$35</text>
        <rect x="196" y="320" width="84" height="38" rx="10" fill="#e8a33d" />
        <text x="238" y="346" textAnchor="middle">$12</text>
        <rect x="298" y="320" width="84" height="38" rx="10" fill="#e8a33d" />
        <text x="340" y="346" textAnchor="middle">$28</text>
      </g>
    </svg>
  );
}
