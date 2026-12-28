import {
  useState,
  useLayoutEffect,
  useRef,
  useId,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Button, DialogSurface } from "./controls.js";

/** Responsive to the available region even when embedded in a larger page. */
export function useContainerWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, set] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    function update() {
      set(el.clientWidth);
    }
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export type WorkspacePanel = {
  title: string;
  content:
    ReactNode | ((state: { compact: boolean; close: () => void }) => ReactNode);
  /** Leave a narrow rail in place when collapsed on a wide screen. */
  railWidth?: CSSProperties["width"];
  sheetTrigger?: ReactNode;
  toggleLabel?: string;
  openLabel?: string;
  trigger?: ReactNode;
  width?: CSSProperties["width"];
  collapseAt?: number;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
};
type Slots = { startToggle: ReactNode; endToggle: ReactNode };
export function usePanel(
  side: "start" | "end",
  panel: WorkspacePanel | undefined,
  width: number,
) {
  const id = useId(),
    sheet = useRef<HTMLDialogElement>(null);
  const [hidden, setHidden] = useState(!!panel?.defaultCollapsed);
  const narrow =
    width <= (panel?.collapseAt ?? (side === "start" ? 760 : 1100));
  const collapsed = panel?.collapsible && hidden;
  const rail = !narrow && collapsed && panel?.railWidth != null;
  const icon = narrow
    ? (panel?.sheetTrigger ?? panel?.trigger)
    : panel?.trigger;
  const el = panel && (
    <div className="ply-workspace-inner" data-rail={rail || undefined}>
      {typeof panel.content === "function"
        ? panel.content({
            compact: !!rail,
            close: () => sheet.current?.close(),
          })
        : panel.content}
    </div>
  );
  const trigger =
    panel && (narrow || panel.collapsible) ? (
      <Button
        data-icon={icon != null ? true : undefined}
        kind="quiet"
        aria-label={
          (narrow ? panel.openLabel : panel.toggleLabel) ?? panel.title
        }
        aria-controls={id}
        aria-expanded={narrow ? undefined : !collapsed}
        aria-haspopup={narrow ? "dialog" : undefined}
        onClick={(e) => {
          if (!narrow) {
            setHidden(!hidden);
            return;
          }
          e.currentTarget.focus();
          const dialog = sheet.current!;
          if (dialog.showModal) dialog.showModal();
          else dialog.open = true;
        }}
      >
        {icon ?? panel.title}
      </Button>
    ) : null;
  const content =
    panel &&
    (narrow ? (
      <DialogSurface
        node={sheet}
        id={id}
        panel={side}
        title={panel.title}
        sheet
      >
        {el}
      </DialogSurface>
    ) : (
      <div
        role="region"
        id={id}
        aria-label={panel.title}
        className="ply-workspace-panel"
        data-panel={side}
        hidden={!!collapsed && !rail}
        data-rail-panel={panel.railWidth != null || undefined}
        style={{
          width: rail
            ? panel.railWidth
            : (panel.width ?? (side === "start" ? 240 : 340)),
        }}
      >
        {el}
      </div>
    ));
  return { trigger, content };
}
/** Panels have one active copy. Hoist durable state above a change in presentation. */
export function Workspace({
  start,
  end,
  children,
  className,
}: {
  start?: WorkspacePanel;
  end?: WorkspacePanel;
  children: (slots: Slots) => ReactNode;
  className?: string;
}) {
  const [ref, width] = useContainerWidth();
  const left = usePanel("start", start, width),
    right = usePanel("end", end, width);
  return (
    <div className={"ply-workspace " + (className ?? "")} ref={ref}>
      {left.content}
      <div className="ply-workspace-main">
        {children({ startToggle: left.trigger, endToggle: right.trigger })}
      </div>
      {right.content}
    </div>
  );
}
