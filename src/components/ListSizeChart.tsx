import { formatAsOf, formatCount, formatDay } from "../lib/format";
import { etDate, type SeriesPoint } from "../lib/lists";

export function ListSizeChart({ allPoints, aiPoints }: { allPoints: SeriesPoint[]; aiPoints: SeriesPoint[] }) {
  const times = [...allPoints, ...aiPoints].map((point) => Date.parse(point.asOf));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const width = 720;
  const height = 150;
  const pad = { left: 48, right: 12, top: 16, bottom: 28 };

  return (
    <div className="series-chart">
      <Plot
        label="Full list"
        points={allPoints}
        color="#f0b36a"
        connect={false}
        t0={t0}
        t1={t1}
        width={width}
        height={height}
        pad={pad}
      />
      <Plot
        label="AI-flagged"
        points={aiPoints}
        color="#8fd9cf"
        connect
        t0={t0}
        t1={t1}
        width={width}
        height={height}
        pad={pad}
      />
      <ul aria-label="Full list observations">
        {allPoints.map((point) => (
          <li key={point.asOf}>
            {formatDay(etDate(point.asOf), "long")}: {formatCount(point.value)} at {formatAsOf(point.asOf)}
          </li>
        ))}
      </ul>
      <p className="caption">
        {aiPoints.length} AI-flagged observations are drawn from the reads we have. The full list was not
        tracked daily until now: only the Nov 8 and Dec 3 measurements are shown, with the gap left empty.
        Nov 7 has no observation. Missing days are not filled in.
      </p>
    </div>
  );
}

function Plot({
  label,
  points,
  color,
  connect,
  t0,
  t1,
  width,
  height,
  pad,
}: {
  label: string;
  points: SeriesPoint[];
  color: string;
  connect: boolean;
  t0: number;
  t1: number;
  width: number;
  height: number;
  pad: { left: number; right: number; top: number; bottom: number };
}) {
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (asOf: string) => pad.left + ((Date.parse(asOf) - t0) / Math.max(t1 - t0, 1)) * innerW;
  const y = (value: number) => pad.top + (1 - (value - min) / span) * innerH;
  const line = points.map((point) => `${x(point.asOf)},${y(point.value)}`).join(" ");

  return (
    <figure>
      <figcaption>
        {label} · {formatCount(min)}–{formatCount(max)}
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label} size over time`}>
        <line x1={pad.left} y1={pad.top + innerH} x2={width - pad.right} y2={pad.top + innerH} stroke="#3a443c" />
        {connect ? (
          <polyline data-series="ai" points={line} fill="none" stroke={color} strokeWidth="2" />
        ) : null}
        {points.map((point) => (
          <circle
            key={point.asOf}
            data-series={connect ? "ai-point" : "all"}
            cx={x(point.asOf)}
            cy={y(point.value)}
            r={connect ? 3.5 : 6}
            fill={color}
          >
            <title>
              {formatDay(etDate(point.asOf), "long")}: {formatCount(point.value)}
            </title>
          </circle>
        ))}
        <text x="4" y={pad.top + 8} fill="#c8c1b4" fontSize="11">
          {formatCount(max)}
        </text>
        <text x="4" y={pad.top + innerH} fill="#c8c1b4" fontSize="11">
          {formatCount(min)}
        </text>
      </svg>
    </figure>
  );
}
