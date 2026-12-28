import {profileData,type ProfileOptions} from "./chart-core.js";
import { clamp, radarGeometry, type RadarOptions } from "./chart-core.js";
function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>,
) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs))
    el.setAttribute(key, String(value));
  return el;
}
/** Return a detached accessible chart. All user labels are text. */
export function RadarChart(options: RadarOptions) {
  const { labels, values, label, compact, color, vertex, className } = options;
  const { xy, points, radius, n, levels, viewBox } = radarGeometry(options);
  if (n < 3 || !(options.max > 0)) {
    const el = document.createElement("span");
    el.textContent = label + " · Insufficient data";
    return el;
  }
  const description = values
    .map((v, i) => (labels?.[i] ? labels[i] + " " : "") + v)
    .join(", ");
  const chart = svg("svg", {
    viewBox,
    role: "img",
    "aria-label": label + " · " + description,
    class: "ply-chart ply-radar " + (className ?? ""),
  });
  if (color) chart.style.color = color;
  const grid = svg("g", { stroke: "var(--ply-line)", fill: "none" });
  for (let i = 1; i <= levels; i++)
    grid.append(svg("polygon", { points: points(i / levels) }));
  chart.append(grid);
  for (let i = 0; i < n; i++) {
    const [x2, y2] = xy(i, radius);
    grid.append(svg("line", { x1: 190, y1: 160, x2, y2 }));
    if (!compact && labels?.[i]) {
      const [x, y] = xy(i, radius + 15);
      const text = svg("text", {
        x,
        y,
        dy: ".34em",
        "text-anchor":
          Math.abs(x - 190) < 1 ? "middle" : x < 190 ? "end" : "start",
      });
      text.textContent = labels[i];
      chart.append(text);
    }
  }
  chart.append(
    svg("polygon", {
      points: points(),
      stroke: "currentColor",
      fill: "currentColor",
      "fill-opacity": ".19",
      "stroke-width": compact ? 4 : 2,
      "stroke-linejoin": "round",
    }),
  );
  values.forEach((v, i) => {
    const [cx, cy] = xy(i, radius * clamp(v / options.max));
    chart.append(
      svg("circle", {
        cx,
        cy,
        r: compact ? 3.4 : 2.3,
        fill: vertex ?? "currentColor",
      }),
    );
  });
  return chart;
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
  const row = document.createElement("div"),
    caption = document.createElement("span"),
    track = document.createElement("i"),
    fill = document.createElement("b"),
    out = document.createElement("span");
  const ratio = clamp(value / max);
  row.className = "ply-meter";
  row.setAttribute("role", "meter");
  row.setAttribute("aria-label", label);
  row.setAttribute("aria-valuemin", "0");
  row.setAttribute("aria-valuemax", String(max));
  row.setAttribute("aria-valuenow", String(ratio * max));
  caption.textContent = label;
  out.textContent = value.toFixed(precision);
  fill.style.transform = "scaleX(" + ratio + ")";
  track.append(fill);
  row.append(caption, track, out);
  return row;
}
export function ProfileChart(options:ProfileOptions){
  const {rows,points}=profileData(options);
  const group=document.createElement("div");
  group.className="ply-profile";
  group.setAttribute("role","group");
  group.setAttribute("aria-label",options.label);
  if(points)group.append(RadarChart({...options,values:points}));
  const list=document.createElement("div");
  for(const row of rows){
    if(row.value==null){
      const gap=document.createElement("span");
      gap.textContent=row.label+" · Not recorded";
      list.append(gap);
    }else list.append(Meter({...row,value:row.value}));
  }
  group.append(list);
  return group;
}
