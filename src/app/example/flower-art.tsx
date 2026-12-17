/**
 * A tiny hand-drawn flower for the product cards. Every product gets one on purpose: the demo has no
 * product photos, so a bloom stands in for all of them. Four variants, picked by position, keep the grid lively.
 * Decorative only (the card text names the product), so it is hidden from assistive tech.
 */
const VARIANTS = [
  { petal: "#f2a7c3", center: "#e8a33d", bg: "#e7f0ea" },
  { petal: "#f7d56b", center: "#b9742b", bg: "#f7ebd6" },
  { petal: "#b9a4e8", center: "#f7d56b", bg: "#e9ecf3" },
  { petal: "#f4a38b", center: "#7a3b1d", bg: "#f3e3e6" },
] as const;

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300] as const;

export function FlowerArt({ index }: { index: number }) {
  const v = VARIANTS[index % VARIANTS.length] ?? VARIANTS[0];
  return (
    <svg className="jr-product-art" viewBox="0 0 200 150" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="150" fill={v.bg} />
      <path d="M100 150 C100 125 98 105 100 82" stroke="#3f7a57" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M100 124 C84 122 74 112 72 100 C88 100 98 108 100 124 Z" fill="#5a9a74" />
      <path d="M100 114 C116 112 126 102 128 90 C112 90 102 98 100 114 Z" fill="#4a8a64" />
      <g transform="translate(100 62)">
        {PETAL_ANGLES.map((angle) => (
          <ellipse key={angle} cx="0" cy="-24" rx="13" ry="22" fill={v.petal} transform={`rotate(${angle})`} />
        ))}
        <circle r="12" fill={v.center} />
      </g>
    </svg>
  );
}
