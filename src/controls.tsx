import { HeaderSearch as bindHeaderSearch } from "./structure.js";
import { Icon } from "./visual.js";
import { useScrollEdges } from "./scroll.js";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  core,
  disclosure,
  placeIndicator,
  flourish,
  reveal,
  stopEffects,
  asyncAction,
  numberDisplay,
  compare,
  type Transition,
  type Flourish,
} from "./core.js";
import {
  bars,
  fitComposer,
  player,
  microphone,
  extended,
  bindScrim,
  bindReorder,
  type Point,
} from "./extended.js";
import { LayoutGroup } from "./layout.js";
type Content = { children: ReactNode };
export type ControlSize = "sm" | "md" | "lg";
type Sized = { size?: ControlSize };
type SizedInput<T> = Omit<T, "size"> & { size?: number | ControlSize };
type Click = ComponentProps<"button"> & Sized;
type Input = SizedInput<ComponentProps<"input">>;
type Named = { label: string };
type Choice = Named & Omit<Input, "type">;
const cls = (name: string, extra?: string) =>
  [name, extra].filter(Boolean).join(" ");
export function Ply({
  size,
  theme,
  motion,
  children,
  style,
}: {
  size?: ControlSize;
  theme?: "light" | "dark";
  motion?: "on" | "off";
  style?: CSSProperties;
} & Content) {
  return (
    <div
      className="ply"
      data-ply-size={size}
      data-theme={theme}
      data-motion={motion}
      style={style}
    >
      {children}
    </div>
  );
}
export function Button({
  size,
  effect,
  onClick,
  kind,
  children,
  className,
  ...props
}: Click & {
  effect?: Flourish;
  kind?: "solid" | "quiet" | "accent" | "danger";
}) {
  return (
    <button
      type="button"
      data-ply-size={size}
      data-kind={kind}
      data-ply-fx={effect}
      onClick={(event) => {
        if (
          effect &&
          event.currentTarget.getAttribute("aria-disabled") !== "true"
        ) {
          const bounds = event.currentTarget.getBoundingClientRect();
          flourish(
            event.currentTarget,
            effect,
            event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5,
            event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5,
          );
        }
        onClick?.(event);
      }}
      className={cls("ply-btn", className)}
      {...props}
    >
      {effect && typeof children === "string" ? (
        <span>{children}</span>
      ) : (
        children
      )}
    </button>
  );
}
export function Chip({
  size,
  selected,
  ...props
}: Click & { selected?: boolean }) {
  return (
    <button
      type="button"
      data-ply-size={size}
      className="ply-chip"
      aria-pressed={selected}
      {...props}
    />
  );
}
export function Checkbox({ size, label, ...props }: Choice) {
  return (
    <label
      className="ply-choice"
      data-ply-size={typeof size === "string" ? size : undefined}
    >
      <input
        size={typeof size === "number" ? size : undefined}
        type="checkbox"
        {...props}
      />
      {label}
    </label>
  );
}
export function Switch({ size, label, ...props }: Choice) {
  return (
    <label
      className="ply-choice"
      data-ply-size={typeof size === "string" ? size : undefined}
    >
      {label}
      <input
        size={typeof size === "number" ? size : undefined}
        type="checkbox"
        role="switch"
        className="ply-switch"
        {...props}
      />
    </label>
  );
}
export function RadioGroup({
  size,
  label,
  options,
  value,
  onChange,
  segmented = false,
}: {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  segmented?: boolean;
} & Sized &
  Named) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => core(root.current!), [segmented]);
  useLayoutEffect(() => {
    root.current?.firstElementChild?.dispatchEvent(
      new Event("change", { bubbles: true }),
    );
  }, [value, options]);
  return (
    <div ref={root}>
      <div
        data-ply-size={size}
        role="radiogroup"
        aria-label={label}
        className={segmented ? "ply-segments" : "ply-toolbar"}
      >
        {options.map((o) => (
          <label className={segmented ? "" : "ply-choice"} key={o}>
            <input
              name={id}
              type="radio"
              checked={o === value}
              onChange={() => onChange(o)}
            />
            {o}
          </label>
        ))}
      </div>
    </div>
  );
}
export function Slider({
  size,
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
} & Sized &
  Named) {
  const fill =
    max > min
      ? Math.min(100, Math.max(0, ((value - min) * 100) / (max - min)))
      : 0;
  return (
    <label
      className="ply-field"
      data-ply-size={typeof size === "string" ? size : undefined}
    >
      {label} · {value}
      <input
        type="range"
        aria-label={label}
        className="ply-range"
        style={{ "--ply-fill": fill + "%" } as CSSProperties}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Field({
  size,
  label,
  hint,
  error,
  ...props
}: Named & Input & { hint?: string; error?: string }) {
  const id = useId();
  return (
    <label
      className="ply-field"
      data-ply-size={typeof size === "string" ? size : undefined}
    >
      {label}
      <input
        className="ply-input"
        size={typeof size === "number" ? size : undefined}
        aria-invalid={!!error}
        aria-describedby={error || hint ? id : undefined}
        {...props}
      />
      {(error || hint) && <small id={id}>{error || hint}</small>}
    </label>
  );
}
export function Select({
  size,
  label,
  ...props
}: Named & SizedInput<ComponentProps<"select">>) {
  return (
    <label
      className="ply-field"
      data-ply-size={typeof size === "string" ? size : undefined}
    >
      {label}
      <select
        size={typeof size === "number" ? size : undefined}
        className="ply-input"
        {...props}
      />
    </label>
  );
}
export function Badge({
  tone,
  children,
}: Content & { tone?: "good" | "active" | "error" }) {
  return (
    <span className="ply-badge" data-tone={tone}>
      {children}
    </span>
  );
}
export function Disclosure({
  label,
  children,
  defaultOpen = false,
}: Named & Content & { defaultOpen?: boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const initial = useRef(defaultOpen);
  useLayoutEffect(() => disclosure(ref.current!), []);
  return (
    <details className="ply-details" ref={ref} open={initial.current}>
      <summary>{label}</summary>
      <div className="ply-detail-body">{children}</div>
    </details>
  );
}
export function Accordion({
  children,
  single = false,
}: Content & { single?: boolean }) {
  return (
    <div className="ply-accordion" data-ply-single={single ? "" : undefined}>
      {children}
    </div>
  );
}
function Glyph({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
export function Progress({
  label,
  ...props
}: Named & ComponentProps<"progress">) {
  return <progress className="ply-progress" aria-label={label} {...props} />;
}
export function Skeleton({ label }: Named) {
  return <span className="ply-skeleton" role="status" aria-label={label} />;
}
export function Tabs({
  label,
  items,
  split = false,
}: Named & {
  items: readonly { name: string; content: ReactNode }[];
  split?: boolean;
}) {
  const id = useId(),
    ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const index = active < items.length ? active : 0;
  const keys = JSON.stringify(items.map((x) => x.name));
  useLayoutEffect(() => {
    const node = ref.current!;
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(place)
        : { observe: () => {}, disconnect: () => {} };
    window.addEventListener("resize", place);
    function place() {
      const selected = node.querySelector<HTMLElement>("[aria-selected=true]"),
        line = node.querySelector<HTMLElement>(".ply-indicator");
      if (line && selected) {
        placeIndicator(line, selected);
      }
    }
    node.querySelectorAll("[role=tab]").forEach((t) => observer.observe(t));
    place();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [index, keys, split]);
  return (
    <div className={split ? "ply-split" : ""}>
      <div ref={ref}>
        <div
          role="tablist"
          aria-label={label}
          className="ply-tabs"
          aria-orientation={split ? "vertical" : "horizontal"}
        >
          <span className="ply-indicator" aria-hidden="true" />
          {items.map((item, i) => (
            <button
              type="button"
              role="tab"
              key={item.name}
              id={id + "t" + i}
              aria-selected={index === i}
              aria-controls={id + "p" + i}
              tabIndex={index === i ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => {
                const n = items.length,
                  pos: Record<string, number> = {
                    Home: 0,
                    End: n - 1,
                    [split ? "ArrowUp" : "ArrowLeft"]: (i + n - 1) % n,
                    [split ? "ArrowDown" : "ArrowRight"]: (i + 1) % n,
                  };
                if (Object.hasOwn(pos, e.key)) {
                  e.preventDefault();
                  setActive(pos[e.key]);
                  document.getElementById(id + "t" + pos[e.key])?.focus();
                }
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
        {items.map((item, i) => (
          <div
            key={item.name}
            id={id + "p" + i}
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={id + "t" + i}
            hidden={index !== i}
          >
            {item.content}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DialogClose({ onClick }: { onClick: () => void }) {
  return (
    <Button
      className="ply-dismiss"
      kind="quiet"
      data-icon
      aria-label="Close"
      onClick={onClick}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="19"
        height="19"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.85"
        strokeLinecap="round"
      >
        <path d="M6 6l12 12M6 18L18 6" />
      </svg>
    </Button>
  );
}
type SurfaceProps = Content & {
  onBack?: () => void;
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  sheet?: boolean | "bottom";
  /** Ascending fractions of viewport height. Starts at the lowest point. */
  snapPoints?: readonly number[];
  onClose?: () => void;
};
export function DialogSurface({
  node,
  title,
  description,
  footer,
  sheet,
  snapPoints,
  onBack,
  onClose,
  children,
  panel,
  id,
}: SurfaceProps & {
  node: import("react").RefObject<HTMLDialogElement | null>;
  panel?: "start" | "end";
  id?: string;
}) {
  const titleId = useId(),
    detailId = useId();
  const stops = [
    ...new Set(
      snapPoints?.filter((x) => Number.isFinite(x) && x >= 0.25 && x <= 0.88),
    ),
  ].sort((a, b) => a - b);
  const [snap, setSnap] = useState(0);
  const current = stops[Math.min(snap, stops.length - 1)];
  const drag = useRef<{
    id: number;
    y: number;
    last: number;
    time: number;
    velocity: number;
    start: number;
    unit: number;
  } | null>(null);
  function dismiss() {
    const el = node.current;
    if (!el) return;
    if (el.close) el.close();
    else {
      el.removeAttribute("open");
      el.dispatchEvent(new Event("close"));
    }
  }
  const scrollBody = useRef<HTMLDivElement>(null);
  useScrollEdges(scrollBody);
  useLayoutEffect(() => bindScrim(node.current!, dismiss), [node]);
  function release(pointer?: number, y?: number, time = 0) {
    const d = drag.current,
      el = node.current;
    if (!d || !el || (pointer !== undefined && pointer !== d.id)) return;
    drag.current = null;
    delete el.dataset.dragging;
    el.style.removeProperty("--pull");
    el.style.removeProperty("--drag-height");
    if (y === undefined) return;
    const delta = y - d.y;
    const speed = time - d.time < 100 ? d.velocity : 0;
    const flick =
      Math.abs(delta) > 20 &&
      Math.abs(speed) > 0.65 &&
      Math.sign(delta) === Math.sign(speed);
    if (!current) {
      if (delta > Math.min(100, d.start * 0.28) || (flick && delta > 0))
        dismiss();
      return;
    }
    const desired = (d.start - delta) / d.unit;
    if (desired < stops[0] - 0.12 || (snap === 0 && flick && delta > 0)) {
      dismiss();
      return;
    }
    const nearest = stops.reduce(
      (best, v, i) =>
        Math.abs(v - desired) < Math.abs(stops[best] - desired) ? i : best,
      0,
    );
    setSnap(
      flick && nearest === snap
        ? Math.max(0, Math.min(stops.length - 1, snap - Math.sign(delta)))
        : nearest,
    );
  }

  return (
    <dialog
      id={id}
      ref={node}
      className={
        "ply-dialog ply-surface" + (panel ? " ply-workspace-sheet" : "")
      }
      data-panel={panel}
      style={
        sheet === "bottom" && current
          ? {
              height:
                "var(--drag-height," +
                current * 100 +
                (typeof CSS !== "undefined" && CSS.supports("height", "1dvh")
                  ? "dvh"
                  : "vh") +
                ")",
            }
          : undefined
      }
      aria-labelledby={titleId}
      aria-describedby={description ? detailId : undefined}
      data-side={sheet === "bottom" ? "bottom" : sheet ? "end" : undefined}
      onClose={() => {
        release();
        setSnap(0);
        onClose?.();
      }}
    >
      {sheet === "bottom" && (
        <div
          className="ply-grip"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || drag.current) return;
            const el = node.current!;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              id: e.pointerId,
              y: e.clientY,
              last: e.clientY,
              time: e.timeStamp,
              velocity: 0,
              start: el.getBoundingClientRect().height,
              unit: window.innerHeight,
            };
            el.dataset.dragging = "";
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const elapsed = e.timeStamp - d.time;
            if (elapsed > 0) d.velocity = (e.clientY - d.last) / elapsed;
            d.last = e.clientY;
            d.time = e.timeStamp;
            const delta = e.clientY - d.y;
            const style = node.current!.style;
            if (current) {
              const h = Math.max(
                stops[0] * d.unit,
                Math.min(stops[stops.length - 1] * d.unit, d.start - delta),
              );
              style.setProperty("--drag-height", h + "px");
              style.setProperty(
                "--pull",
                Math.max(0, h - d.start + delta) + "px",
              );
            } else style.setProperty("--pull", Math.max(0, delta) + "px");
          }}
          onPointerUp={(e) => release(e.pointerId, e.clientY, e.timeStamp)}
          onPointerCancel={(e) => release(e.pointerId)}
          onLostPointerCapture={(e) => release(e.pointerId)}
        />
      )}

      <div className="ply-dialog-head">
        {onBack && (
          <Button data-icon kind="quiet" aria-label="Back" onClick={onBack}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m15 5-7 7 7 7" />
            </svg>
          </Button>
        )}
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && (
            <div className="ply-help" id={detailId}>
              {description}
            </div>
          )}
        </div>
        {sheet === "bottom" && stops.length > 1 && (
          <Button
            size="sm"
            kind="quiet"
            onClick={() => setSnap(snap >= stops.length - 1 ? 0 : snap + 1)}
          >
            {snap >= stops.length - 1 ? "Collapse" : "Expand"}
          </Button>
        )}
        <DialogClose onClick={dismiss} />
      </div>
      <div
        ref={scrollBody}
        className="ply-dialog-body ply-scroll-native"
        role="region"
        aria-labelledby={titleId}
        tabIndex={0}
      >
        {children}
      </div>
      {footer != null && <div className="ply-dialog-foot">{footer}</div>}
    </dialog>
  );
}
/** Conditionally mount for a programmatic action, unmount in onClose. */
export function OpenDialog(props: SurfaceProps & { onClose: () => void }) {
  const node = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = node.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    dialog.querySelector<HTMLElement>("[data-ply-autofocus]")?.focus();
    return () => {
      if (dialog.open) dialog.close?.();
    };
  }, []);
  return (
    <DialogSurface
      {...props}
      node={node}
      onClose={() => {
        if (node.current && !node.current.open) props.onClose();
      }}
    />
  );
}
export function Dialog({
  trigger,
  triggerProps,
  onOpen,
  fallbackFocus,
  ...surface
}: SurfaceProps & {
  trigger: ReactNode;
  triggerProps?: Omit<ComponentProps<typeof Button>, "onClick" | "children">;
  onOpen?: () => void;
  fallbackFocus?: import("react").RefObject<HTMLElement | null>;
}) {
  const node = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = node.current!;
    return () => {
      if (dialog.open && fallbackFocus)
        requestAnimationFrame(() => {
          if (document.activeElement === document.body)
            fallbackFocus.current?.focus({ preventScroll: true });
        });
    };
  }, [fallbackFocus]);
  return (
    <>
      <Button
        {...triggerProps}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.currentTarget.focus();
          if (node.current?.showModal) node.current.showModal();
          else if (node.current) node.current.open = true;
          onOpen?.();
        }}
      >
        {trigger}
      </Button>

      <DialogSurface node={node} {...surface} />
    </>
  );
}
/** Mount expensive details only for the active trigger. A closed record owns no form or dialog DOM. */
export function RecordDialog({
  trigger,
  triggerProps,
  onOpen,
  onClose,
  fallbackFocus,
  children,
  ...surface
}: Omit<ComponentProps<typeof Dialog>, "children"> & {
  children: ReactNode | (() => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open) return;
    return () => {
      if (fallbackFocus)
        requestAnimationFrame(() => {
          if (document.activeElement === document.body)
            fallbackFocus.current?.focus({ preventScroll: true });
        });
    };
  }, [open, fallbackFocus]);
  return (
    <>
      <Button
        {...triggerProps}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.currentTarget.focus();
          setOpen(true);
          onOpen?.();
        }}
      >
        {trigger}
      </Button>
      {open && (
        <OpenDialog
          {...surface}
          onClose={() => {
            setOpen(false);
            onClose?.();
          }}
        >
          {typeof children === "function" ? children() : children}
        </OpenDialog>
      )}
    </>
  );
}
export function Popover({ trigger, children }: Content & { trigger: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  if (
    typeof HTMLElement !== "undefined" &&
    !("showPopover" in HTMLElement.prototype)
  )
    return (
      <>
        <Button aria-expanded={open} onClick={() => setOpen(!open)}>
          {trigger}
        </Button>
        {open && <div>{children}</div>}
      </>
    );
  return (
    <>
      <Button popoverTarget={id}>{trigger}</Button>
      <div className="ply-popover" popover="auto" id={id}>
        {children}
      </div>
    </>
  );
}
export function Commands({
  items,
  onChoose,
}: {
  items: string[];
  onChoose: (s: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null),
    key = JSON.stringify(items);
  useEffect(() => extended(ref.current!), [key]);
  return (
    <div ref={ref}>
      <div className="ply-command">
        <input
          className="ply-input"
          aria-label="Search commands"
          placeholder="Search commands"
          type="search"
        />
        {items.map((s) => (
          <button
            type="button"
            key={s}
            data-item=""
            onClick={() => onChoose(s)}
          >
            {s}
          </button>
        ))}
        <p hidden data-empty="">
          No matches
        </p>
      </div>
    </div>
  );
}
export function Toast({ children }: Content) {
  return (
    <div role="status" className="ply-toast">
      {children}
    </div>
  );
}
export function TaskSteps({
  steps,
}: {
  steps: { name: string; state: string; current?: boolean }[];
}) {
  return (
    <ol className="ply-steps">
      {steps.map((s) => (
        <li key={s.name} aria-current={s.current ? "step" : undefined}>
          <span>{s.name}</span>
          <Badge tone={s.current ? "active" : undefined}>{s.state}</Badge>
        </li>
      ))}
    </ol>
  );
}
export function Empty({ title, children }: Content & { title: string }) {
  return (
    <div className="ply-empty">
      <strong>{title}</strong>
      {children}
    </div>
  );
}
export function HeaderSearch({
  children,
  minWidth = 184,
  label = "Search",
  closeLabel = "Close search",
  onDismiss,
}: Content & {
  minWidth?: number;
  label?: string;
  closeLabel?: string;
  onDismiss?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useLayoutEffect(() => bindHeaderSearch(ref.current!), [minWidth]);
  useLayoutEffect(() => {
    const root = ref.current!;
    if (!onDismiss) return;
    root.addEventListener("ply:search-dismiss", onDismiss);
    return () => root.removeEventListener("ply:search-dismiss", onDismiss);
  }, [onDismiss]);
  return (
    <div className="ply-header-search" ref={ref} data-min-width={minWidth}>
      <button type="button" className="ply-btn" data-kind="quiet" data-icon=""
        data-search-open="" hidden aria-label={label} aria-controls={id}>
        <Icon name="Search" />
      </button>
      <div data-search-field="" id={id}>
        {children}
        <button type="button" className="ply-btn" data-kind="quiet" data-icon=""
          data-search-close="" hidden aria-label={closeLabel}>
          <Icon name="X" />
        </button>
      </div>
    </div>
  );
}
export function PageHeader({
  title,
  search,
  subtitle,
  children,
  primaryAction,
  leading,
}: {
  title?: string;
  search?: ReactNode;
  subtitle?: string;
  children?: ReactNode;
  primaryAction?: ReactNode;
  leading?: ReactNode;
}) {
  return (
    <div
      className="ply-pagehead"
      data-priority-header={primaryAction != null ? "" : undefined}
    >
      {leading}
      {search ?? (
        <div className="ply-pagehead-title">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      )}
      <div className="ply-toolbar">
        {children}
        {primaryAction != null && (
          <div data-primary-action="">{primaryAction}</div>
        )}
      </div>
    </div>
  );
}
export function SettingsForm({ children, ...props }: ComponentProps<"form">) {
  return (
    <form className="ply-form" {...props}>
      <div>{children}</div>
    </form>
  );
}
export function Table({ children, ...props }: ComponentProps<"table">) {
  return (
    <div className="ply-scroll">
      <table className="ply-table" {...props}>
        {children}
      </table>
    </div>
  );
}
export function BarChart({
  label,
  points,
  format,
}: Named & { points: readonly Point[]; format?: (n: number) => string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => bars(ref.current!, points, format), [points, format]);
  return (
    <div className="ply-chart" ref={ref} role="group" aria-label={label} />
  );
}
export function MediaPlayer({
  src,
  title,
  artist,
  cover,
}: {
  src: string;
  title: string;
  artist: string;
  cover: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => player(ref.current!), [src]);
  return (
    <div className="ply-player" ref={ref}>
      <span
        className="ply-art"
        style={{ backgroundImage: "url(" + JSON.stringify(cover) + ")" }}
      />
      <div>
        <strong>{title}</strong>
        <small>{artist}</small>
        <div className="ply-toolbar">
          <Button
            data-skip="-5"
            data-icon=""
            kind="quiet"
            aria-label="Back five seconds"
          >
            <Glyph path="M3 10a9 9 0 1 1 1.5 7M3 4v6h6" />
          </Button>
          <Button
            kind="solid"
            effect="pulse"
            data-play=""
            data-icon=""
            aria-label="Play"
          >
            <span data-state="play">
              <Glyph path="M6 4l13 8-13 8Z" />
            </span>
            <span data-state="pause" hidden>
              <Glyph path="M6 4h3v16H6ZM15 4h3v16h-3Z" />
            </span>
          </Button>
          <Button
            data-skip="5"
            data-icon=""
            kind="quiet"
            aria-label="Forward five seconds"
          >
            <Glyph path="M21 10a9 9 0 1 0-1.5 7M21 4v6h-6" />
          </Button>
        </div>
      </div>
      <footer>
        <output data-elapsed="" aria-live="off" />
        <input
          className="ply-range"
          type="range"
          step=".1"
          aria-label="Position"
        />
        <output data-duration="" aria-live="off" />
      </footer>
      <audio src={src} preload="metadata" />
      <span role="status" />
    </div>
  );
}
export function ReorderList({
  items,
  onChange,
}: {
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const ref = useRef<HTMLOListElement>(null),
    focus = useRef<HTMLButtonElement | null>(null);
  const [notice, announce] = useState("");
  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const copy = items.slice();
    copy.splice(to, 0, ...copy.splice(from, 1));
    onChange(copy);
    announce(items[from] + " moved to " + (to + 1) + " of " + items.length);
  }
  const moveRef = useRef(move);
  useLayoutEffect(() => {
    moveRef.current = move;
    focus.current?.focus({ preventScroll: true });
    focus.current = null;
  });
  useLayoutEffect(
    () => bindReorder(ref.current!, (from, to) => moveRef.current(from, to)),
    [],
  );
  return (
    <LayoutGroup>
      <ol className="ply-queue" ref={ref}>
        {items.map((x, i) => (
          <li key={x} data-ply-layout={x}>
            <span>
              <span data-grab="" aria-hidden="true">
                <Glyph path="M9 6h.2M9 12h.2M9 18h.2M15 6h.2M15 12h.2M15 18h.2" />
              </span>
              {x}
            </span>
            {[-1, 1].map((d) => (
              <Button
                kind="quiet"
                data-icon=""
                key={d}
                aria-label={"Move " + x + (d < 0 ? " up" : " down")}
                aria-disabled={!items[i + d]}
                onClick={(e) => {
                  if (i + d < 0 || i + d >= items.length) return;
                  focus.current = e.currentTarget;
                  move(i, i + d);
                }}
              >
                <Glyph
                  path={
                    d < 0 ? "M12 20V4m-7 7 7-7 7 7" : "M12 4v16m-7-7 7 7 7-7"
                  }
                />
              </Button>
            ))}
          </li>
        ))}
      </ol>
      <span className="ply-sr" role="status">
        {notice}
      </span>
    </LayoutGroup>
  );
}
export function Conversation({ children, label }: Content & Named) {
  const log = useRef<HTMLDivElement>(null);
  useScrollEdges(log);
  return (
    <div
      ref={log}
      className="ply-chat ply-scroll-native"
      role="log"
      aria-label={label}
      tabIndex={0}
    >
      {children}
    </div>
  );
}
export function Message({
  author,
  name,
  children,
}: Content & { author: "human" | "assistant" | "system"; name?: string }) {
  return (
    <div className="ply-message" data-author={author}>
      <strong>
        {name ??
          { human: "You", assistant: "Assistant", system: "System" }[author]}
      </strong>
      <div>{children}</div>
    </div>
  );
}
export function Pill({ children }: Content) {
  return <span className="ply-pill">{children}</span>;
}
export function InlineCard({ children }: Content) {
  return <div className="ply-inline">{children}</div>;
}
export function Composer({
  value: controlled,
  onValueChange,
  onSend,
  suggestions = [],
  busy = false,
  expandable = false,
  trigger,
  placeholder = "Write a message",
  label = "Message",
  listening = false,
  onListeningChange,
  onExpandedChange,
}: {
  value?: string;
  onValueChange?: (value: string) => void;
  expandable?: boolean;
  trigger?: ReactNode;
  placeholder?: string;
  label?: string;
  listening?: boolean;
  onListeningChange?: (active: boolean) => void;
  onExpandedChange?: (expanded: boolean) => void;
  busy?: boolean;
  onSend: (value: string) => void;
  suggestions?: string[];
}) {
  const [local, setLocal] = useState(""),
    value = controlled ?? local;
  function setValue(text: string) {
    if (controlled === undefined) setLocal(text);
    onValueChange?.(text);
  }
  const field = useRef<HTMLTextAreaElement>(null);
  const [open, expand] = useState(false);
  const opener = useRef<HTMLSpanElement>(null);
  function change(next: boolean) {
    if (!next && listening) onListeningChange?.(false);
    expand(next);
    onExpandedChange?.(next);
  }
  useLayoutEffect(() => {
    if (open) field.current?.focus({ preventScroll: true });
  }, [open]);
  useLayoutEffect(() => {
    if (field.current) fitComposer(field.current);
  }, [value, open]);
  if (expandable && !open)
    return (
      <span ref={opener} className="ply-compose-launch">
        <Button
          kind="quiet"
          aria-expanded={false}
          disabled={busy}
          onClick={() => change(true)}
        >
          {busy ? "Sending…" : (trigger ?? label)}
        </Button>
      </span>
    );
  function collapse() {
    change(false);
    requestAnimationFrame(() =>
      opener.current?.querySelector("button")?.focus({ preventScroll: true }),
    );
  }
  return (
    <>
      {suggestions.map((x) => (
        <Chip
          key={x}
          onClick={() => {
            setValue(x);
            field.current?.focus();
          }}
        >
          {x}
        </Chip>
      ))}
      <form
        className="ply-composer"
        data-expandable={expandable || undefined}
        data-listening={listening || undefined}
        aria-busy={busy}
        onKeyDown={(e) => {
          if (expandable && e.key === "Escape" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            collapse();
          }
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && value.trim()) {
            onSend(value.trim());
            setValue("");
            if (expandable) collapse();
            else field.current?.focus();
          }
        }}
      >
        <textarea
          ref={field}
          rows={1}
          placeholder={listening ? "Listening…" : placeholder}
          aria-label={label}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              !matchMedia("(pointer: coarse)").matches
            ) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {onListeningChange && (
          <Button
            type="button"
            data-icon=""
            aria-label="Voice input"
            aria-pressed={listening}
            kind="quiet"
            onClick={() => onListeningChange(!listening)}
          >
            <Icon name="Mic" />
          </Button>
        )}
        <Button
          type="submit"
          kind="solid"
          aria-label="Send"
          disabled={busy || !value.trim()}
        >
          {expandable ? <Icon name="ArrowUp" /> : "Send"}
        </Button>
        {expandable && (
          <Button
            type="button"
            kind="quiet"
            data-icon=""
            aria-label="Collapse composer"
            onClick={collapse}
          >
            <Icon name="X" />
          </Button>
        )}
      </form>
    </>
  );
}
export function Waveform({ samples }: { samples: readonly number[] }) {
  return (
    <div className="ply-wave" aria-hidden="true">
      {samples.map((v, i) => (
        <span
          key={i}
          style={{
            transform:
              "scaleY(" + (0.09 + 0.91 * Math.min(1, Math.abs(v))) + ")",
          }}
        />
      ))}
    </div>
  );
}
export function Microphone() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mic = microphone(ref.current!);
    return () => mic.destroy();
  }, []);
  return (
    <div className="ply-mic" ref={ref}>
      <div className="ply-wave" aria-hidden="true" />
      <Button data-mic="" aria-pressed="false">
        Use microphone
      </Button>{" "}
      <span role="status">Microphone off</span>
    </div>
  );
}

export function TransitionImage({
  images,
  index,
  effect = "ripple",
}: {
  images: readonly { src: string; alt: string }[];
  index: number;
  effect?: Transition;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const initial = useRef(index);
  useLayoutEffect(() => {
    const el = ref.current!;
    return () => stopEffects(el);
  }, []);
  useLayoutEffect(() => {
    reveal(ref.current!, index, effect);
  }, [index, effect, images]);
  return (
    <div className="ply-transition" ref={ref}>
      {images.map((image, i) => (
        <img
          key={i}
          src={image.src}
          alt={image.alt}
          hidden={initial.current !== i}
        />
      ))}
    </div>
  );
}

export function AsyncButton({
  size,
  label,
  action,
}: Named & Sized & { action: (signal: AbortSignal) => Promise<void> }) {
  const ref = useRef<HTMLButtonElement>(null),
    fn = useRef(action);
  useLayoutEffect(() => {
    fn.current = action;
  });
  useLayoutEffect(
    () => asyncAction(ref.current!, (signal) => fn.current(signal)),
    [label],
  );
  return (
    <button
      ref={ref}
      type="button"
      className="ply-btn ply-async"
      data-ply-size={size}
      data-kind="solid"
      aria-live="polite"
    >
      {label}
    </button>
  );
}
export function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format?: (n: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null),
    controller = useRef<ReturnType<typeof numberDisplay> | null>(null);
  const fmt = useRef(format);
  useLayoutEffect(() => {
    fmt.current = format;
  });
  useLayoutEffect(() => {
    const display = numberDisplay(
      ref.current!,
      value,
      (n) => fmt.current?.(n) ?? Math.round(n).toLocaleString(),
    );
    controller.current = display;
    return display.destroy;
  }, []);
  useLayoutEffect(() => controller.current?.update(value), [value, format]);
  return <span className="ply-number" ref={ref} aria-live="polite" />;
}
export function Compare({
  before,
  after,
  label,
}: Named & {
  before: { src: string; alt: string };
  after: { src: string; alt: string };
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => compare(ref.current!), []);
  return (
    <div ref={ref} className="ply-compare">
      <img {...after} />
      <img {...before} />
      <input
        aria-label={label}
        type="range"
        min={0}
        max={100}
        defaultValue={50}
      />
    </div>
  );
}

/** Bounded integer control for guest counts, servings and item quantities. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  label,
  size,
}: Named &
  Sized & {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
  }) {
  if (
    ![min, max, value, step].every(Number.isSafeInteger) ||
    min > max ||
    step < 1 ||
    value < min ||
    value > max
  )
    throw new RangeError("Expected an integer in bounds and a positive step");
  const move = (direction: number) =>
    onChange(Math.max(min, Math.min(max, value + direction * step)));
  return (
    <div
      role="group"
      aria-label={label}
      className="ply-stepper"
      data-ply-size={size}
    >
      <Button
        kind="quiet"
        data-icon
        aria-label={"Decrease " + label}
        disabled={value === min}
        onClick={() => move(-1)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M3 8h10"
            strokeWidth="1.6"
            stroke="currentColor"
            strokeLinecap="round"
          />
        </svg>
      </Button>
      <AnimatedNumber value={value} />
      <Button
        kind="quiet"
        data-icon
        aria-label={"Increase " + label}
        disabled={value === max}
        onClick={() => move(1)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M3 8h10M8 3v10"
            strokeWidth="1.6"
            stroke="currentColor"
            strokeLinecap="round"
          />
        </svg>
      </Button>
    </div>
  );
}
