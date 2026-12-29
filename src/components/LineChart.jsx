import { useState } from "react";

import { useMoney } from "../hooks/useMoney";
import { monthName, monthYear } from "../utils/days";

const [WIDTH, HEIGHT, PAD] = [320, 130, 12];

/** Net worth month by month. Point at it, or use the arrow keys, to read a month. */
function LineChart({ points }) {
  const money = useMoney();
  const [picked, setPicked] = useState(null);

  const values = points.map((point) => point.netWorth);
  const low = Math.min(...values);
  const spread = Math.max(...values) - low || 1;
  const x = (i) => PAD + (i * (WIDTH - 2 * PAD)) / (points.length - 1);
  const y = (value) => HEIGHT - PAD - ((value - low) * (HEIGHT - 2 * PAD)) / spread;

  const last = points.length - 1;
  const change = values[last] - values[0];
  const shown = Math.min(picked ?? last, last);
  const line = points.map((point, i) => `${i ? "L" : "M"}${x(i)} ${y(point.netWorth)}`).join("");

  const follow = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * WIDTH;
    setPicked(Math.max(0, Math.min(last, Math.round(((at - PAD) / (WIDTH - 2 * PAD)) * last))));
  };

  return (
    <figure className="chart">
      <figcaption>
        {picked === null ? (
          `${money(Math.abs(change))} ${change < 0 ? "less" : "more"} than in ${monthYear(points[0].month)}`
        ) : (
          <>
            <b>{money(points[shown].netWorth)}</b> in {monthYear(points[shown].month)}
          </>
        )}
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="slider"
        tabIndex={0}
        aria-label="Net worth by month"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={shown}
        aria-valuetext={`${monthYear(points[shown].month)}: ${money(points[shown].netWorth)}`}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={(event) => event.pointerType === "mouse" && setPicked(null)}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (!step) return;
          event.preventDefault();
          setPicked(Math.max(0, Math.min(last, shown + step)));
        }}
      >
        <path className="chart-guide" d={`M${x(shown)} 0V${HEIGHT}`} />
        <path className="chart-line" d={line} />
        <circle className="chart-dot" cx={x(shown)} cy={y(points[shown].netWorth)} r="6" />
      </svg>
      <div className="row chart-ends">
        <span>{monthName(points[0].month)}</span>
        <span>{monthName(points[last].month)}</span>
      </div>
    </figure>
  );
}

export default LineChart;
