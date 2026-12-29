import { useId } from "react";

const BELLY = { cx: 112, cy: 112, rx: 92, ry: 70 };

/**
 * The height in the round belly below which `percent` of its area lies, so 60%
 * full really covers 60% of the pig and not 60% of its height.
 */
const fillTop = (percent) => {
  if (percent >= 100) return BELLY.cy - BELLY.ry;
  let [low, high] = [-1, 1];
  for (let i = 0; i < 30; i += 1) {
    const middle = (low + high) / 2;
    const area = (middle * Math.sqrt(1 - middle * middle) + Math.asin(middle) + Math.PI / 2) / Math.PI;
    if (area < percent / 100) low = middle;
    else high = middle;
  }
  return BELLY.cy - BELLY.ry * low;
};

/** A piggy bank that fills up as a goal gets closer. */
function PiggyBank({ percent, label }) {
  const clip = useId();
  const full = Math.max(0, Math.min(100, percent));

  return (
    <svg className="pig" role="img" aria-label={label} viewBox="0 0 250 212">
      <clipPath id={clip}>
        <ellipse {...BELLY} />
      </clipPath>
      <g className="pig-line" fill="none">
        <path d="M22 104C2 104 4 80 16 82S20 100 6 98" />
        <path
          className="pig-skin"
          d="M52 158v34q0 8 8 8h18q8 0 8-8v-22M138 172v20q0 8 8 8h18q8 0 8-8v-38"
        />
      </g>
      <ellipse {...BELLY} className="pig-empty" />
      <g clipPath={`url(#${clip})`}>
        <rect
          className="pig-fill"
          width="250"
          height="212"
          style={{ transform: `translateY(${full ? fillTop(full) : 212}px)` }}
        />
      </g>
      <text className="pig-percent" x={BELLY.cx} y={BELLY.cy + 15}>
        {Math.floor(full)}%
      </text>
      <g className="pig-line" fill="none">
        <ellipse {...BELLY} />
        <path className="pig-skin" d="M140 52C142 34 156 24 174 26C178 42 176 58 168 70Z" />
        <rect className="pig-skin" x="190" y="94" width="38" height="44" rx="17" />
        <circle className="pig-coin" cx="102" cy="19" r="15" />
      </g>
      <g className="pig-face">
        <ellipse cx="203" cy="116" rx="3.5" ry="6" />
        <ellipse cx="216" cy="116" rx="3.5" ry="6" />
        <circle cx="178" cy="92" r="6.5" />
        <path
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M96 12h12M96 18h12M97 12c10 0 10 10 0 10l8 6"
        />
      </g>
      <path className="pig-slot" d="M82 46h40" />
    </svg>
  );
}

export default PiggyBank;
