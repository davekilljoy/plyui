import {
  createElement,
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type CSSProperties,
  type ComponentProps,
} from "react";
import { glyphs } from "./glyphs.js";

export type IconName = keyof typeof glyphs;
export const iconNames = Object.keys(glyphs) as IconName[];
const custom = new Map<string, string>();
export function registerIcon(name: string, path: string) {
  if (!name || Object.hasOwn(glyphs, name) || !path.trim())
    throw Error("Provide a unique icon name and SVG path");
  custom.set(name, path);
  return () => {
    if (custom.get(name) === path) custom.delete(name);
  };
}
export function Icon({
  name,
  size = 18,
  label,
  stroke = 1.75,
  className = "",
}: {
  name: IconName | (string & {});
  size?: number;
  label?: string;
  stroke?: number;
  className?: string;
}) {
  const nodes = Object.hasOwn(glyphs, name) ? glyphs[name as IconName] : null;
  return (
    <svg
      className={"ply-icon " + className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden={!label || undefined}
      aria-label={label}
      role={label ? "img" : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g key={name}>
        {nodes ? (
          nodes.map(([tag, attrs], i) =>
            createElement(tag, { ...attrs, key: i }),
          )
        ) : (
          <path d={custom.get(name)} />
        )}
      </g>
    </svg>
  );
}

type Vars = CSSProperties & Record<string, string | number | undefined>;
type Recipe = {
  background: string;
  ink: string;
  accent: string;
  panel?: string;
  muted?: string;
  line?: string;
  solid?: string;
  display?: string;
  reading?: string;
  data?: string;
  overrides?: Record<string, string>;
};
function rgb(s: string) {
  if (!/^#[0-9a-f]{6}$/i.test(s))
    throw Error("Use six-digit hex palette seeds");
  return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
}
function mix(a: string, b: string, f: number) {
  const end = rgb(b);
  return (
    "#" +
    rgb(a)
      .map((v, i) =>
        Math.round(v * (1 - f) + end[i] * f)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function luminance(s: string) {
  return rgb(s).reduce((n, v, i) => {
    const f = v / 255;
    return (
      n +
      [0.2126, 0.7152, 0.0722][i] *
        (f <= 0.04045 ? f / 12.92 : ((f + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
export function contrastRatio(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function createPalette(p: Recipe): Vars {
  const bg = p.background,
    dark = luminance(bg) < 0.18;
  const panel = p.panel ?? mix(bg, p.ink, 0.05);
  const readable = (fill: string) =>
    luminance(fill) > 0.179 ? "#000000" : "#ffffff";
  function text(s: string, min = 4.5) {
    for (let i = 0; i <= 100; i++) {
      const c = mix(s, readable(bg), i / 100);
      if (Math.min(contrastRatio(c, bg), contrastRatio(c, panel)) >= min)
        return c;
    }
    throw Error("Surface colors require different foregrounds");
  }
  const ink = text(p.ink),
    accent = text(p.accent),
    solid = p.solid ?? accent;
  return {
    colorScheme: dark ? "dark" : "light",
    "--ply-bg": bg,
    "--ply-panel": panel,
    "--ply-fg": ink,
    "--ply-muted": text(p.muted ?? mix(bg, ink, 0.62)),
    "--ply-line": p.line ?? mix(bg, ink, 0.17),
    "--ply-edge": text(mix(bg, ink, 0.45), 3),
    "--ply-inset": mix(bg, ink, 0.085),
    "--ply-tint": mix(bg, accent, 0.14),
    "--ply-accent": accent,
    "--ply-bright": p.accent,
    "--ply-solid": solid,
    "--ply-on-solid": readable(solid),
    "--ply-on-accent": readable(accent),
    "--ply-good": text(dark ? "#8bd9ae" : "#226548"),
    "--ply-bad": text(dark ? "#ff9584" : "#ae3245"),
    "--ply-display": p.display,
    "--ply-reading": p.reading,
    "--ply-data": p.data,
    ...p.overrides,
  };
}
type Box = ComponentProps<"div">;
export function Palette({ recipe, ...props }: Box & { recipe: Recipe }) {
  return (
    <div
      {...props}
      className={"ply-palette " + (props.className ?? "")}
      style={{ ...createPalette(recipe), ...props.style }}
    />
  );
}
type TextProps = ComponentProps<"span"> & {
  as?:
    | "h1"
    | "h2"
    | "h3"
    | "h4"
    | "p"
    | "span"
    | "div"
    | "strong"
    | "small"
    | "em"
    | "label";
};
function role(name: string, tag: TextProps["as"]) {
  return function Text({ as = tag, className = "", ...props }: TextProps) {
    return createElement(as!, {
      ...props,
      className: "ply-type ply-" + name + " " + className,
    });
  };
}
export const Display = role("display", "h1"),
  Heading = role("heading", "h2"),
  Prose = role("prose", "p"),
  Overline = role("overline", "span"),
  DataText = role("data-text", "span"),
  Caption = role("caption", "small");
export type Depth = 0 | 1 | 2 | 3;
export function Elevation({ level = 1, ...p }: Box & { level?: Depth }) {
  return <div {...p} data-ply-depth={level} />;
}
export function Surface({ level = 0, ...p }: Box & { level?: Depth }) {
  return (
    <Elevation
      {...p}
      level={level}
      className={"ply-surface-box " + (p.className ?? "")}
    />
  );
}
export function Divider({ double = false }: { double?: boolean }) {
  return <hr className="ply-rule" data-double={double} />;
}
export function Ornament({ children }: { children?: ReactNode }) {
  return (
    <div className="ply-ornament">
      <Divider />
      {children ?? <span aria-hidden="true">◆</span>}
      <Divider />
    </div>
  );
}
export function Spotlight({
  color = "var(--ply-accent)",
  at = "50% 0%",
  strength = 0.12,
}: {
  color?: string;
  at?: string;
  strength?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className="ply-atmosphere"
      style={{
        background: `radial-gradient(ellipse 62% 100% at ${at}, ${color}, transparent 95%)`,
        opacity: strength,
      }}
    />
  );
}
export function Vignette({ strength = 0.45 }: { strength?: number }) {
  return (
    <div
      aria-hidden="true"
      className="ply-atmosphere ply-vignette"
      style={{ opacity: strength }}
    />
  );
}
export function AmbientGlow({
  color = "var(--ply-accent)",
  strength = 0.4,
}: {
  color?: string;
  strength?: number;
}) {
  return <Spotlight color={color} at="50% 50%" strength={strength} />;
}
export function EdgeFade({
  edge = "bottom",
  ...p
}: Box & { edge?: "top" | "bottom" | "both" | "all" }) {
  return (
    <div
      {...p}
      className={"ply-edge-fade " + (p.className ?? "")}
      data-edge={edge}
    />
  );
}
export function Hero(p: Box) {
  return <div {...p} className={"ply-hero " + (p.className ?? "")} />;
}
import {sample} from "./runtime.js";
export function ImageFrame({
  src,
  alt,
  ratio = "16 / 9",
  fit = "cover",
  fade,
  glow = false,
  skeleton = false,
  fallback,
  caption,
  position = "center",
  ...p
}: Omit<ComponentProps<"figure">, "children"> & {
  src: string;
  alt: string;
  ratio?: string;
  fit?: "contain" | "cover";
  fade?: "top" | "bottom" | "both" | "all";
  glow?: boolean | string;
  skeleton?: boolean;
  fallback?: ReactNode;
  caption?: ReactNode;
  position?: string;
}) {
  const [loaded, ready] = useState<string>();
  const [tone, set] = useState<{ src: string; color?: string }>(),
    [failed, fail] = useState("");
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (skeleton && el?.complete && el.naturalWidth) ready(src);
    if (glow === true && el?.complete && el.naturalWidth)
      set({ src, color: sample(el) });
  }, [glow, src, skeleton]);
  const photo =
    failed === src ? (
      <span className="ply-image-error">
        {fallback ?? (alt || "Image unavailable")}
      </span>
    ) : (
      <img
        ref={img}
        key={src}
        src={src}
        alt={alt}
        style={{ objectFit: fit, objectPosition: position }}
        onLoad={(e) => {
          if (skeleton) ready(src);
          if (glow === true) set({ src, color: sample(e.currentTarget) });
        }}
        onError={() => fail(src)}
      />
    );
  return (
    <figure {...p} className={"ply-image-frame " + (p.className ?? "")}>
      <div className="ply-art" style={{ aspectRatio: ratio }}>
        {glow && (
          <AmbientGlow
            color={
              typeof glow === "string"
                ? glow
                : tone?.src === src
                  ? tone.color
                  : undefined
            }
          />
        )}
        {skeleton && failed !== src && loaded !== src && (
          <span className="ply-skeleton ply-art-loading" aria-hidden="true" />
        )}
        {fade ? <EdgeFade edge={fade}>{photo}</EdgeFade> : photo}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
export function MediaList({ children, ...p }: Box) {
  return (
    <div role="list" {...p} className={"ply-media-list " + (p.className ?? "")}>
      {children}
    </div>
  );
}
type RowProps = Box & {
  leading?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  order?: number;
};
export function MediaRow({
  leading,
  meta,
  action,
  children,
  order = 0,
  ...p
}: RowProps) {
  return (
    <div
      role="listitem"
      {...p}
      className={"ply-media-row " + (p.className ?? "")}
      style={{ "--order": Math.min(16, order), ...p.style } as CSSProperties}
    >
      {leading != null && <div className="ply-media-leading">{leading}</div>}
      <div className="ply-media-content">{children}</div>
      {meta != null && <div className="ply-media-meta">{meta}</div>}
      {action && <div className="ply-media-action">{action}</div>}
    </div>
  );
}
export function LedgerRow({
  number,
  leading,
  ...p
}: RowProps & { number: ReactNode }) {
  return (
    <MediaRow
      {...p}
      className={"ply-ledger " + (p.className ?? "")}
      leading={
        <>
          <DataText>{number}</DataText>
          {leading}
        </>
      }
    />
  );
}
export function Metadata(p: Box) {
  return <div {...p} className={"ply-metadata " + (p.className ?? "")} />;
}
