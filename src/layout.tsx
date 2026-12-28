import {
  Component,
  createRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motionAllowed } from "./core.js";

import { measureLayout, animateLayout } from "./reflow.js";
type Boxes = Map<string, DOMRect>;
/** Give each untransformed surface a unique data-ply-layout key within its group. */
export class LayoutGroup extends Component<
  { children: ReactNode; disabled?: boolean },
  {},
  Boxes
> {
  private root = createRef<HTMLDivElement>();
  private running = new Set<Animation>();
  getSnapshotBeforeUpdate() {
    return this.props.disabled ? new Map() : measureLayout(this.root.current!);
  }
  componentWillUnmount() {
    this.cancelMotion();
  }
  private cancelMotion() {
    for (const animation of this.running) animation.cancel();
    this.running.clear();
  }
  componentDidUpdate(_: unknown, __: unknown, before: Boxes) {
    this.cancelMotion();
    animateLayout(this.root.current!, before, this.running);
  }
  render() {
    return (
      <div data-ply-group="" style={{ display: "contents" }} ref={this.root}>
        {this.props.children}
      </div>
    );
  }
}

type Row = { id: string; content: ReactNode; exiting?: boolean };
function Presence({ row, forget }: { row: Row; forget: (id: string) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!row.exiting) return;
    if (!motionAllowed(ref.current!)) {
      forget(row.id);
      return;
    }
    const timer = setTimeout(() => forget(row.id), 320);
    return () => clearTimeout(timer);
  }, [row.exiting, row.id, forget]);
  return (
    <li
      ref={ref}
      data-ply-layout={row.id}
      inert={row.exiting}
      data-exit={row.exiting}
      onTransitionEnd={(e) => {
        if (
          row.exiting &&
          e.target === e.currentTarget &&
          e.propertyName === "grid-template-rows"
        )
          forget(row.id);
      }}
    >
      <div>
        <div>{row.content}</div>
      </div>
    </li>
  );
}

/** Stable keys allow undo while a row is collapsing. */
export function MotionList<T>({
  items,
  itemKey,
  children,
  label,
}: {
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: T, index: number) => ReactNode;
  label: string;
}) {
  const live: Row[] = items.map((item, i) => ({
    id: itemKey(item),
    content: children(item, i),
  }));
  const [previous, remember] = useState(live);
  const latest = useRef(previous);
  useLayoutEffect(() => {
    latest.current = rows;
  });
  const ids = new Set(live.map((r) => r.id));
  const rows = live.slice();
  previous.forEach((r, i) => {
    if (!ids.has(r.id))
      rows.splice(i, 0, {
        ...r,
        content:
          latest.current.find((x) => x.id === r.id)?.content ?? r.content,
        exiting: true,
      });
  });
  if (
    rows.length !== previous.length ||
    rows.some(
      (r, i) => r.id !== previous[i].id || r.exiting !== previous[i].exiting,
    )
  )
    remember(rows);
  const [forget] = useState(
    () => (id: string) =>
      remember((old) => old.filter((r) => r.id !== id || !r.exiting)),
  );
  return (
    <LayoutGroup>
      <ul className="ply-motion-list" aria-label={label}>
        {rows.map((row) => (
          <Presence key={row.id} row={row} forget={forget} />
        ))}
      </ul>
    </LayoutGroup>
  );
}

export type PageDirection = "forward" | "back" | "replace";
type PageProps = {
  pageKey: string;
  direction?: PageDirection;
  effect?: "slide" | "fade" | "none";
  focus?: boolean;
  children: ReactNode;
};
/** Key the outlet by navigation, never by a loading state. The router owns scroll and history. */
export function PageTransition({
  pageKey,
  direction = "replace",
  effect = "slide",
  focus = true,
  children,
}: PageProps) {
  const ref = useRef<HTMLDivElement>(null),
    previous = useRef(pageKey);
  useLayoutEffect(() => {
    const el = ref.current!,
      changed = previous.current !== pageKey;
    previous.current = pageKey;
    if (changed && focus)
      (el.querySelector<HTMLElement>("[data-page-focus]") ?? el).focus({
        preventScroll: true,
      });
    if (
      !changed ||
      effect === "none" ||
      !motionAllowed(el) ||
      el.closest("[data-ply-navigating]")
    )
      return;
    const sign =
      (getComputedStyle(el).direction === "rtl" ? -1 : 1) *
      (direction === "back" ? -1 : 1);
    const distance =
      effect === "fade" || direction === "replace"
        ? 0
        : Math.min(54, el.clientWidth * 0.12) * sign;
    const a = el.animate(
      [
        { opacity: 0.18, transform: "translateX(" + distance + "px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: distance ? 280 : 175, easing: "cubic-bezier(.18,.78,.18,1)" },
    );

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const cancel = () => a.cancel();
    reduce.addEventListener("change", cancel);
    return () => {
      cancel();
      reduce.removeEventListener("change", cancel);
    };
  }, [pageKey, effect]);
  return (
    <div className="ply-page" ref={ref} tabIndex={-1} data-page-key={pageKey}>
      <LayoutGroup disabled={effect === "none"}>{children}</LayoutGroup>
    </div>
  );
}
