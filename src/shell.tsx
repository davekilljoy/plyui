import {
  useLayoutEffect,
  useRef,
  useId,
  type ReactNode,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { Button, OpenDialog, DialogClose } from "./controls.js";
import {
  useContainerWidth,
  usePanel,
  type WorkspacePanel,
} from "./workspace.js";
import {
  AdaptiveToolbar as bindToolbar,
  DetailPane as bindPane,
} from "./structure.js";
import { useScrollEdges } from "./scroll.js";

type Box = Omit<ComponentProps<"div">, "ref">;
type Action = ComponentProps<typeof Button>;
type Bar = Omit<Box, "role" | "aria-label"> & { label: string };
export function ActionBar({
  label,
  className = "",
  children,
  sticky = false,
  ...props
}: Bar & { sticky?: boolean }) {
  return (
    <div
      {...props}
      className={"ply-action-bar " + className}
      role="group"
      aria-label={label}
      data-sticky={sticky || undefined}
    >
      {children}
    </div>
  );
}
/** Direct children are buttons. Higher data-priority values stay visible longer. */
export function AdaptiveToolbar({
  label,
  moreLabel,
  className = "",
  ...props
}: Bar & { moreLabel?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => bindToolbar(root.current!), [moreLabel]);
  return (
    <div
      {...props}
      ref={root}
      role="group"
      aria-label={label}
      data-more-label={moreLabel}
      className={"ply-adaptive-toolbar " + className}
    />
  );
}
export function ContextPill({
  onDismiss,
  className = "",
  children,
  ...props
}: Omit<Action, "onClick"> & { onDismiss: () => void; "aria-label": string }) {
  return (
    <Button
      {...props}
      onClick={(event) => {
        const pill = event.currentTarget,
          group = pill.parentElement;
        const focused = document.activeElement === pill;
        onDismiss();
        if (focused)
          requestAnimationFrame(() => {
            if (document.activeElement !== document.body || !group?.isConnected)
              return;
            const target = Array.from(
              group.querySelectorAll<HTMLElement>(
                "input:not(:disabled),button:not(:disabled),a[href]",
              ),
            ).find(
              (el) =>
                el !== pill &&
                el.getClientRects().length &&
                getComputedStyle(el).visibility === "visible",
            );
            target?.focus({ preventScroll: true });
          });
      }}
      className={"ply-context-pill " + className}
    >
      <span>{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        width="14"
        height="14"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="m4 4 8 8m0-8-8 8" />
      </svg>
    </Button>
  );
}
export function OverlayAction({
  className = "",
  ...props
}: Action & { "aria-label": string }) {
  return (
    <Button
      data-icon=""
      {...props}
      className={"ply-overlay-action " + className}
    />
  );
}
export function DockGroup({
  position = "bottom",
  className = "",
  overlay = false,
  label,
  ...props
}: Bar & { position?: "top" | "bottom"; overlay?: boolean }) {
  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      className={"ply-dock-group " + className}
      data-position={position}
      data-overlay={overlay}
    />
  );
}

type PaneProps = {
  id: string;
  title: string;
  children: ReactNode;
  collapseAt?: number;
  compact?: "sheet" | "page";
  width?: CSSProperties["width"];
  collapsible?: boolean;
  defaultCollapsed?: boolean;
};
/** Pair with a data-pane-toggle button in the same flex container, or use AppShell. */
export function DetailPane({
  id,
  title,
  children,
  collapseAt = 900,
  compact = "sheet",
  width = 340,
  collapsible = true,
  defaultCollapsed = false,
}: PaneProps) {
  const pane = useRef<HTMLDialogElement>(null),
    body = useRef<HTMLDivElement>(null);
  useLayoutEffect(
    () =>
      bindPane(pane.current!, { collapseAt, startHidden: defaultCollapsed }),
    [id, collapseAt, defaultCollapsed, compact, collapsible],
  );
  useScrollEdges(body);
  return (
    <dialog
      id={id}
      ref={pane}
      aria-label={title}
      className="ply-detail"
      data-side="end"
      data-panel="end"
      data-compact={compact}
      data-collapsible={collapsible || undefined}
      style={
        {
          "--ply-detail-width":
            typeof width === "number" ? width + "px" : width,
        } as CSSProperties
      }
    >
      <div className="ply-dialog-head">
        <h2>{title}</h2>
        <DialogClose onClick={() => pane.current?.close()} />
      </div>
      <div
        ref={body}
        tabIndex={0}
        role="region"
        aria-label={title}
        className="ply-dialog-body ply-scroll-native"
      >
        <div className="ply-workspace-inner">{children}</div>
      </div>
    </dialog>
  );
}
type Detail = Omit<PaneProps, "id" | "children"> & {
  content: ReactNode;
  trigger?: ReactNode;
};
type Slots = { navigationToggle: ReactNode; detailToggle: ReactNode };
export function AppShell({
  navigation,
  detail,
  children,
  header,
  footer,
  className = "",
  ...props
}: Omit<Box, "children"> & {
  navigation?: WorkspacePanel;
  detail?: Detail;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode | ((slots: Slots) => ReactNode);
}) {
  const [ref, width] = useContainerWidth(),
    id = useId();
  const nav = usePanel("start", navigation, width);
  const detailToggle = detail && (
    <Button
      data-pane-toggle=""
      aria-controls={id}
      kind="quiet"
      data-icon={detail.trigger ? true : undefined}
      aria-label={detail.title}
    >
      {detail.trigger ?? detail.title}
    </Button>
  );
  const slots = { navigationToggle: nav.trigger, detailToggle };
  return (
    <div
      {...props}
      className={"ply-app-shell ply-workspace " + className}
      ref={ref}
    >
      {nav.content}
      <div
        className="ply-workspace-main"
        data-bands={header != null || footer != null || undefined}
      >
        {typeof children !== "function" && (navigation || detail) && (
          <ActionBar label="Panels">
            {nav.trigger}
            {detailToggle}
          </ActionBar>
        )}
        {header}
        {typeof children === "function" ? children(slots) : children}
        {footer}
      </div>
      {detail && (
        <DetailPane
          id={id}
          title={detail.title}
          width={detail.width}
          compact={detail.compact}
          collapseAt={detail.collapseAt}
          collapsible={detail.collapsible}
          defaultCollapsed={detail.defaultCollapsed}
        >
          {detail.content}
        </DetailPane>
      )}
    </div>
  );
}

/** Render the current entry. Back and Escape step out one level. */
export function SurfaceStack({
  stack,
  ...props
}: Omit<ComponentProps<typeof OpenDialog>, "onClose" | "onBack"> & {
  stack: { depth: number; back: () => void };
}) {
  if (!stack.depth) return null;
  return (
    <OpenDialog
      key={stack.depth}
      {...props}
      onBack={stack.depth > 1 ? stack.back : undefined}
      onClose={stack.back}
    />
  );
}
