import {
  Children,
  isValidElement,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type HTMLAttributes,
  type RefObject,
} from "react";

import { bindScrollEdges } from "./runtime.js";
type Axis = "vertical" | "horizontal";
type Edge = "start" | "end" | "both";
type Treatment = "mask" | "gradient" | "blur";
type Depth = "sm" | "md" | "lg" | number;
type Style = CSSProperties & Record<`--${string}`, string | number>;
type Box = HTMLAttributes<HTMLDivElement>;
const clamp = (v: number) => Math.max(0, Math.min(v, 1));
const depth = (size: Depth) =>
  typeof size === "number"
    ? Math.max(0, size)
    : { sm: 12, md: 24, lg: 44 }[size];

// Write only to this surface. Nested scroll areas own their own measurements.
export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  axis: Axis = "vertical",
  ramp = 36,
  container?: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return bindScrollEdges(el, axis, ramp, container?.current);
  }, [ref, axis, ramp, container]);
}

type Bar = Box & {
  treatment?: "gradient" | "blur" | "solid";
  intensity?: number;
};
function Dock({
  treatment = "solid",
  intensity = 1,
  className = "",
  style,
  side,
  ...props
}: Bar & { side: "start" | "end" }) {
  return (
    <div
      {...props}
      className={`ply-scroll-dock ${className}`}
      data-side={side}
      data-treatment={treatment}
      style={{ "--ply-dock-strength": clamp(intensity), ...style } as Style}
    />
  );
}
export function StickyHeader(props: Bar) {
  return <Dock {...props} side="start" />;
}
export function StickyFooter(props: Bar) {
  return <Dock {...props} side="end" />;
}
export function CollapsingHeader({
  title,
  children,
  ...props
}: Omit<Bar, "title"> & { title: string }) {
  return (
    <StickyHeader {...props}>
      <span aria-hidden="true" className="ply-scroll-compact">
        {title}
      </span>
      {children}
    </StickyHeader>
  );
}
export function ScrollProgress({
  label = "Scroll progress",
}: {
  label?: string;
}) {
  return (
    <div
      className="ply-scroll-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    />
  );
}
type Effect = { direction?: Edge; size?: Depth; intensity?: number };
function effectStyle({
  direction = "both",
  size = "md",
  intensity = 1,
}: Effect): Style {
  return {
    "--ply-edge-size": depth(size) + "px",
    "--ply-edge-start": direction === "end" ? 0 : clamp(intensity),
    "--ply-edge-end": direction === "start" ? 0 : clamp(intensity),
  };
}
export function ScrollFade({
  treatment = "gradient",
  ...props
}: Effect & { treatment?: Treatment }) {
  return (
    <div
      aria-hidden="true"
      className="ply-scroll-effect"
      data-treatment={treatment}
      style={effectStyle(props)}
    />
  );
}
export function ScrollShadow(props: Effect) {
  return (
    <div
      aria-hidden="true"
      className="ply-scroll-effect"
      data-treatment="shadow"
      style={effectStyle({ size: "sm", ...props })}
    />
  );
}
export type ScrollAreaProps = Box & {
  label: string;
  axis?: Axis;
  fade?: Edge | false;
  fadeSize?: Depth;
  treatment?: Treatment;
  intensity?: number;
  shadow?: boolean;
  ramp?: number;
  viewportRef?: RefObject<HTMLDivElement | null>;
  viewportProps?: Box;
};
export function ScrollArea({
  children,
  className = "",
  label,
  axis = "vertical",
  fade = false,
  fadeSize = "md",
  treatment = "mask",
  intensity = 1,
  shadow = false,
  ramp = 36,
  viewportRef,
  viewportProps,
  ...props
}: ScrollAreaProps) {
  const root = useRef<HTMLDivElement>(null),
    local = useRef<HTMLDivElement>(null),
    viewport = viewportRef ?? local;
  useScrollEdges(viewport, axis, ramp, root);
  const top: ReactNode[] = [],
    bottom: ReactNode[] = [],
    body: ReactNode[] = [],
    effects: ReactNode[] = [];
  let mask: Style | undefined;
  for (const child of Children.toArray(children)) {
    if (isValidElement(child)) {
      if (child.type === StickyHeader || child.type === ScrollProgress) {
        top.push(child);
        continue;
      }
      if (child.type === CollapsingHeader) {
        top.push(child);
        body.push(
          <div className="ply-scroll-title" key="large-title">
            {(child.props as { title: string }).title}
          </div>,
        );
        continue;
      }
      if (child.type === StickyFooter) {
        bottom.push(child);
        continue;
      }
      if (child.type === ScrollShadow) {
        effects.push(child);
        continue;
      }
      if (child.type === ScrollFade) {
        const options = child.props as Effect & { treatment?: Treatment };
        if (options.treatment === "mask") mask = effectStyle(options);
        else effects.push(child);
        continue;
      }
    }
    body.push(child);
  }
  if (fade && treatment === "mask")
    mask = effectStyle({ direction: fade, size: fadeSize, intensity });
  return (
    <div
      ref={root}
      {...props}
      className={`ply-scroll-area ${className}`}
      data-axis={axis}
    >
      {top}
      <div className="ply-scroll-window">
        <div
          role="region"
          aria-label={label}
          {...viewportProps}
          ref={viewport}
          className={`ply-scroll-viewport ${viewportProps?.className ?? ""}`}
          data-mask={mask ? "true" : undefined}
          style={{ ...mask, ...viewportProps?.style }}
        >
          <div className="ply-scroll-content">{body}</div>
        </div>
        {fade && treatment !== "mask" && (
          <ScrollFade
            direction={fade}
            size={fadeSize}
            intensity={intensity}
            treatment={treatment}
          />
        )}
        {effects}
        {shadow && <ScrollShadow />}
      </div>
      {bottom}
    </div>
  );
}
