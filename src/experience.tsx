import {
  Children,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
} from "react";
import {
  type Size,
  type LayoutRule,
  type GridOptions,
  observeBox,
  bindViewport,
  chooseLayout,
  bindGrid,
} from "./runtime.js";
export {
  type Size,
  type LayoutRule,
  type GridOptions,
  fitGrid,
  planGrid,
} from "./runtime.js";
import { ImageFrame } from "./visual.js";
type Box = ComponentProps<"div">;
function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, set] = useState<Size>({ width: 0, height: 0, aspect: 1 });
  useLayoutEffect(() => {
    const el = ref.current!;
    return observeBox(el, set);
  }, []);
  return [ref, size] as const;
}

/** Use embedded for a bounded preview or a pane. Secondary chrome stays mounted. */
export function AppViewport({
  children,
  header,
  footer,
  immersive = false,
  embedded = false,
  className = "",
  ...props
}: Omit<Box, "ref"> & {
  immersive?: boolean;
  embedded?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    return bindViewport(root.current!, embedded);
  }, [embedded]);
  return (
    <div
      {...props}
      ref={root}
      className={"ply-viewport " + className}
      data-embedded={embedded}
      data-immersive={immersive}
    >
      {header != null && (
        <div className="ply-viewport-header" hidden={immersive}>
          {header}
        </div>
      )}
      {children}
      {footer != null && (
        <div className="ply-viewport-footer" hidden={immersive}>
          {footer}
        </div>
      )}
    </div>
  );
}

/** Place directly inside AppViewport. By default the dock reserves its own row. */
export function FloatingDock({
  position = "bottom",
  align = "center",
  overlay = false,
  expanded = false,
  className = "",
  ...props
}: Box & {
  position?: "top" | "bottom";
  align?: "start" | "center" | "end";
  overlay?: boolean;
  expanded?: boolean;
}) {
  return (
    <div
      {...props}
      className={"ply-dock " + className}
      data-position={position}
      data-align={align}
      data-overlay={overlay}
      data-expanded={expanded}
    />
  );
}

export function AdaptiveLayout({
  rules,
  children,
  className = "",
  ...props
}: Omit<Box, "children" | "ref"> & {
  rules: readonly LayoutRule[];
  children: ReactNode | ((space: Size & { layout: string }) => ReactNode);
}) {
  const [ref, space] = useBox();
  const layout = chooseLayout(space, rules);
  return (
    <div
      {...props}
      ref={ref}
      className={"ply-adaptive " + className}
      data-layout={layout}
    >
      {typeof children === "function"
        ? children({ ...space, layout })
        : children}
    </div>
  );
}

export function FitGrid({
  count,
  preference = "uniform",
  minTileWidth,
  maxTileWidth,
  ratio = 2 / 3,
  gap = 12,
  children,
  className = "",
  ...props
}: Omit<Box, "ref"> & GridOptions & { count?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children).slice(
    0,
    count == null ? undefined : Math.max(0, count),
  );
  useLayoutEffect(
    () =>
      bindGrid(ref.current!, {
        preference,
        ratio,
        gap,
        minTileWidth,
        maxTileWidth,
      }),
    [preference, ratio, gap, minTileWidth, maxTileWidth],
  );
  return (
    <div {...props} className={"ply-fit-grid " + className} ref={ref}>
      {items}
    </div>
  );
}

import { bindArtworkZoom } from "./artwork-zoom.js";
export function ArtworkCard({
  zoomLabel,
  src,
  alt,
  ratio,
  glow,
  caption,
  actions,
  onOpen,
  fallback,
  className = "",
  ...props
}: Omit<ComponentProps<typeof ImageFrame>, "onClick"> & {
  actions?: ReactNode;
  onOpen?: () => void;
  zoomLabel?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const inspect = !!zoomLabel && !onOpen;
  useLayoutEffect(() => {
    if (root.current && toggle.current)
      return bindArtworkZoom(root.current, toggle.current);
  }, [src, inspect]);
  return (
    <div ref={root} className={"ply-artwork " + className}>
      <ImageFrame
        {...props}
        src={src}
        alt={alt}
        ratio={ratio ?? "var(--ply-fit-ratio, 2 / 3)"}
        skeleton
        fallback={fallback}
        glow={glow === "ambient" ? true : glow}
      />
      {inspect && (
        <button ref={toggle} type="button" className="ply-btn ply-zoom-toggle">
          {zoomLabel}
        </button>
      )}
      {onOpen && (
        <button
          type="button"
          aria-label={alt}
          className="ply-artwork-open"
          onClick={onOpen}
        />
      )}
      {caption != null && (
        <span className="ply-artwork-caption">{caption}</span>
      )}
      {actions != null && <div className="ply-artwork-actions">{actions}</div>}
    </div>
  );
}
