import {profileData,type ProfileOptions} from "./chart-core.js";
import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import { motionAllowed } from "./core.js";

type Series = {
  label: string;
  values: readonly number[];
  labels?: readonly string[];
  color?: string;
  className?: string;
};
import { clamp, radarGeometry, type RadarOptions } from "./chart-core.js";
function describe({ label, labels, values }: Series) {
  return (
    label +
    " · " +
    values.map((v, i) => (labels?.[i] ? labels[i] + " " : "") + v).join(", ")
  );
}
function usePlot(points: string) {
  const ref = useRef<SVGPolygonElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const start = el
        .getAttribute("points")
        ?.split(" ")
        .map((s) => s.split(",").map(Number)),
      end = points.split(" ").map((s) => s.split(",").map(Number));
    if (!start || start.length !== end.length || !motionAllowed(el)) {
      el.setAttribute("points", points);
      return;
    }
    const t = performance.now();
    let id = 0;
    function tick(now: number) {
      const progress =
        1 - Math.pow(1 - Math.min(1, Math.max(0, (now - t) / 700)), 3);
      if (progress >= 1 || !motionAllowed(el!)) {
        el!.setAttribute("points", points);
        return;
      }
      el!.setAttribute(
        "points",
        end
          .map((p, i) =>
            p
              .map((v, j) => start![i][j] + progress * (v - start![i][j]))
              .join(","),
          )
          .join(" "),
      );
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [points]);
  return ref;
}
export function RadarChart(p: RadarOptions) {
  const { values, max, labels, compact } = p;
  const { n, radius, xy, points, levels, viewBox } = radarGeometry(p);
  const plot = usePlot(points()),
    id = useId();
  if (n < 3 || !(max > 0)) return <span>{p.label} · Insufficient data</span>;
  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label={describe(p)}
      className={"ply-chart ply-radar " + (p.className ?? "")}
      style={{ color: p.color }}
    >
      <defs>
        <marker
          id={id}
          markerUnits="userSpaceOnUse"
          viewBox="0 0 8 8"
          refX="4"
          refY="4"
          markerWidth={compact ? 9 : 6}
          markerHeight={compact ? 9 : 6}
        >
          <circle cx="4" cy="4" r="3" fill={p.vertex ?? "currentColor"} />
        </marker>
      </defs>
      <g stroke="var(--ply-line)" fill="none">
        {Array.from({ length: levels }, (_, i) => (
          <polygon key={i} points={points((i + 1) / levels)} />
        ))}
        {values.map((_, i) => {
          const [x, y] = xy(i, radius);
          return <line key={i} x1={190} y1={160} x2={x} y2={y} />;
        })}
      </g>
      {!compact &&
        labels?.slice(0, n).map((s, i) => {
          const [x, y] = xy(i, radius + 15);
          return (
            <text
              key={i}
              x={x}
              y={y}
              dy=".34em"
              textAnchor={
                Math.abs(x - 190) < 1 ? "middle" : x < 190 ? "end" : "start"
              }
            >
              {s}
            </text>
          );
        })}
      <polygon
        ref={plot}
        points={points(0)}
        stroke="currentColor"
        fill="currentColor"
        fillOpacity=".19"
        strokeWidth={compact ? 4 : 2}
        strokeLinejoin="round"
        markerStart={"url(#" + id + ")"}
        markerMid={"url(#" + id + ")"}
      />
    </svg>
  );
}
function Trace(p: Series & { area?: boolean; small?: boolean }) {
  const id = useId(),
    values = p.values.filter(Number.isFinite);
  if (!values.length) return <span>{p.label} · No data</span>;
  const min = Math.min(...values),
    max = Math.max(...values),
    h = p.small ? 54 : 122;
  const line = values.map((v, i) => [
    4 + (i * 312) / Math.max(1, values.length - 1),
    max === min ? h / 2 : h - 5 - ((v - min) / (max - min)) * (h - 10),
  ]);
  const path = line.map(([x, y]) => x + "," + y).join(" ");
  return (
    <svg
      className={"ply-chart " + (p.className ?? "")}
      style={{ color: p.color }}
      role="img"
      aria-label={describe(p)}
      viewBox={"0 0 320 " + (h + (p.small ? 0 : 24))}
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".34" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
        </linearGradient>
      </defs>
      {!p.small &&
        [5, h / 2, h - 5].map((y) => (
          <path key={y} d={"M4 " + y + "h312"} stroke="var(--ply-line)" />
        ))}
      {p.area && (
        <polygon
          points={"4," + h + " " + path + " 316," + h}
          fill={"url(#" + id + ")"}
        />
      )}
      <polyline
        className="ply-trace"
        key={path}
        pathLength="1"
        points={path}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
        fill="none"
      />
      {(!p.small || values.length === 1) &&
        line.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill="currentColor">
            <title>{(p.labels?.[i] ?? i + 1) + " · " + values[i]}</title>
          </circle>
        ))}
      {!p.small && (
        <>
          <text x="4" y={h + 17}>
            {p.labels?.[0] ?? "Start"} · {values[0]}
          </text>
          <text textAnchor="end" x="316" y={h + 17}>
            {p.labels?.at(-1) ?? "End"} · {values.at(-1)}
          </text>
        </>
      )}
    </svg>
  );
}
export function Sparkline(p: Series) {
  return <Trace {...p} small />;
}
export function LineChart(p: Series) {
  return <Trace {...p} />;
}
export function AreaChart(p: Series) {
  return <Trace {...p} area />;
}
export function DonutChart(p: Series & { colors?: readonly string[] }) {
  const values = p.values.map((v) => (Number.isFinite(v) ? Math.max(0, v) : 0)),
    total = values.reduce((a, b) => a + b, 0);
  const colors = p.colors?.length
    ? p.colors
    : [
        p.color ?? "var(--ply-accent)",
        "var(--ply-good)",
        "var(--ply-muted)",
        "var(--ply-bright)",
      ];
  let offset = 0;
  return (
    <div className={"ply-donut " + (p.className ?? "")}>
      <svg
        viewBox="0 0 128 128"
        role="img"
        aria-label={describe(p)}
        className="ply-chart"
      >
        <circle
          cx={64}
          cy={64}
          r={52}
          stroke="var(--ply-line)"
          fill="none"
          strokeWidth={13}
        />
        {total > 0 &&
          values.map((v, i) => {
            const n = (v / total) * 100,
              from = offset;
            offset += n;
            return (
              <circle
                key={i}
                transform="rotate(-90 64 64)"
                cx={64}
                cy={64}
                r={52}
                fill="none"
                strokeWidth={13}
                stroke={colors[i % colors.length]}
                pathLength="100"
                strokeDasharray={Math.max(0, n - 0.45) + " 100"}
                strokeDashoffset={-from}
              />
            );
          })}
        <text x="64" y="69" textAnchor="middle">
          {total}
        </text>
      </svg>
      <div>
        {values.map((v, i) => (
          <div key={i}>
            <i style={{ background: colors[i % colors.length] }} />
            {p.labels?.[i] ?? i + 1} <b>{v}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
export function Meter({
  label,
  value,
  max = 100,
  precision = 0,
}: {
  label: string;
  value: number;
  max?: number;
  precision?: number;
}) {
  return (
    <div
      className="ply-meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuenow={clamp(value / max) * max}
      aria-valuemax={max}
    >
      <span>{label}</span>
      <i>
        <b style={{ transform: "scaleX(" + clamp(value / max) + ")" }} />
      </i>
      <span>{value.toFixed(precision)}</span>
    </div>
  );
}
export function ProfileChart(options:ProfileOptions){
  const {rows,points}=profileData(options);
  return <div className="ply-profile" role="group" aria-label={options.label}>
    {points&&<RadarChart {...options} values={points}/>}
    <div>{rows.map((row,i)=>row.value==null?<span key={i}>{row.label} · Not recorded</span>:<Meter key={i} {...row} value={row.value}/>)}</div>
  </div>;
}
