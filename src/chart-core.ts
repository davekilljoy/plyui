/** Shared by the React and HTML radar renderers. */
export const clamp = (v: number) =>
  Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
export type RadarOptions = {
  label: string;
  values: readonly number[];
  labels?: readonly string[];
  color?: string;
  className?: string;
  max: number;
  levels?: number;
  compact?: boolean;
  vertex?: string;
};
export function radarGeometry({
  values,
  max,
  compact,
  levels = 4,
}: RadarOptions) {
  const n = values.length,
    radius = compact ? 152 : 115;
  function xy(i: number, r: number) {
    const angle = (i * 2 * Math.PI) / n;
    return [190 + Math.sin(angle) * r, 160 - Math.cos(angle) * r];
  }
  function points(level?: number) {
    return values
      .map((v, i) => xy(i, radius * (level ?? clamp(v / max))).join(","))
      .join(" ");
  }
  return {
    n,
    radius,
    xy,
    points,
    levels,
    viewBox: compact ? "30 0 320 320" : "0 0 380 320",
  };
}
export type ProfileOptions = {
  label: string;
  labels: readonly string[];
  values: readonly (number | null | undefined)[];
  max: number;
  precision?: number;
  color?: string;
};
export function profileData({values,labels,max,precision=1}: ProfileOptions){
  if (!Number.isFinite(max)||max<=0||values.length!==labels.length||!Number.isInteger(precision)||precision<0||precision>6)
    throw new RangeError("Check the profile scale, precision and labels.");
  const rows = labels.map((label,i)=>{
    const value=values[i];
    if(value==null||!Number.isFinite(value))return {label};
    if(value<0||value>max)throw new RangeError("Value outside profile scale.");
    return {label,value,max,precision};
  });
  const complete=rows.length>=3&&rows.every(row=>row.value!=null);
  return {rows,points:complete?rows.map(row=>row.value!):null};
}
