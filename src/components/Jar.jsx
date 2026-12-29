import { useId } from "react";

const [WIDTH, HEIGHT, TOP, BOTTOM, GAP] = [180, 214, 48, 205, 2];
const GLASS =
  "M26 36H154Q174 42 174 66V180Q174 208 146 208H34Q6 208 6 180V66Q6 42 26 36Z";

/** A jar holding this month's money. Each band is as tall as its share. */
function Jar({ bands, label }) {
  const clip = useId();
  const total = bands.reduce((sum, band) => sum + Math.max(0, band.amount), 0);
  let filled = 0;

  return (
    <svg className="jar" role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      <clipPath id={clip}>
        <path d={GLASS} />
      </clipPath>
      <path d={GLASS} className="jar-glass" />
      <g clipPath={`url(#${clip})`}>
        {total > 0 &&
          bands
            .filter((band) => band.amount > 0)
            .map((band, i) => {
              const height = ((BOTTOM - TOP) * band.amount) / total;
              filled += height;
              return (
                <rect
                  key={band.name}
                  className={`band-${band.name}`}
                  y={BOTTOM - filled}
                  width={WIDTH}
                  height={Math.max(1, height - (i ? GAP : -9))}
                />
              );
            })}
      </g>
      <rect className="jar-shine" x="20" y="62" width="9" height="96" rx="4.5" />
      <path d={GLASS} className="jar-edge" />
      <rect className="jar-lid" x="18" y="8" width="144" height="28" rx="8" />
    </svg>
  );
}

export default Jar;
