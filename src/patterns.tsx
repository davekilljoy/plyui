import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Key,
  type ComponentProps,
} from "react";
import { Button, AnimatedNumber, type ControlSize } from "./controls.js";
import { ScrollArea, StickyHeader } from "./scroll.js";

/** Decorative image paired with a visible name. Fall back to initials if the asset fails. */
export function Avatar({
  name,
  src,
  size,
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  name: string;
  src?: string;
  size?: ControlSize;
}) {
  const [failed, fail] = useState<string>();
  const letters = initials(name);
  return (
    <span
      {...props}
      className={"ply-avatar " + (props.className ?? "")}
      data-ply-size={size}
      aria-hidden="true"
    >
      {src && failed !== src ? (
        <img alt="" src={src} onError={() => fail(src)} />
      ) : (
        letters
      )}
    </span>
  );
}

/** Inline markup works inside links, buttons and cells without nesting controls. */
export function Entity({
  name,
  detail,
  leading,
  trailing,
  size,
  className = "",
}: {
  name: ReactNode;
  detail?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  size?: ControlSize;
  className?: string;
}) {
  return (
    <span className={"ply-entity " + className} data-ply-size={size}>
      {leading}
      <span className="ply-entity-text">
        <span>{name}</span>
        {detail != null && <small>{detail}</small>}
      </span>
      {trailing}
    </span>
  );
}

type Destination = {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: ReactNode;
};
export function NavigationRail({
  label,
  groups,
  current,
  onSelect,
  compact = false,
}: {
  label: string;
  groups: readonly { label: string; items: readonly Destination[] }[];
  current: string;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <nav className="ply-navigation" aria-label={label} data-compact={compact}>
      {groups.map((group) => (
        <div key={group.label} role="group" aria-label={group.label}>
          {!compact && (
            <div aria-hidden="true" className="ply-nav-heading">
              {group.label}
            </div>
          )}
          {group.items.map((item) => (
            <Button
              key={item.id}
              kind="quiet"
              aria-current={item.id === current ? "page" : undefined}
              aria-label={compact ? item.label : undefined}
              title={item.label}
              onClick={() => onSelect(item.id)}
            >
              {item.icon}
              {!compact && (
                <>
                  <span>{item.label}</span>
                  {item.badge != null && <small>{item.badge}</small>}
                </>
              )}
            </Button>
          ))}
        </div>
      ))}
    </nav>
  );
}

/** Native result buttons keep links, input editing and IME handling separate. */
export function SearchPicker<T>({
  query: external,
  label,
  placeholder,
  items,
  itemKey,
  searchText,
  onQueryChange,
  busy,
  renderItem,
  onChoose,
  empty = "No matches",
  autoFocus = false,
  height = "min(56dvh,420px)",
}: {
  label: string;
  placeholder?: string;
  items: readonly T[];
  itemKey: (item: T) => Key;
  searchText?: (item: T) => string;
  query?: string;
  onQueryChange?: (query: string) => void;
  busy?: boolean;
  renderItem: (item: T) => ReactNode;
  onChoose: (item: T) => void;
  empty?: ReactNode;
  autoFocus?: boolean;
  height?: CSSProperties["height"];
}) {
  const [local, set] = useState(""),
    query = external ?? local;
  const viewport = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null);
  const needle = query.trim().toLowerCase();
  const matches = searchText
    ? items.filter((item) => searchText(item).toLowerCase().includes(needle))
    : items;
  function focus(index: number) {
    if (index < 0) input.current?.focus();
    else
      viewport.current
        ?.querySelectorAll<HTMLButtonElement>(".ply-search-result")
        [index]?.focus();
  }
  return (
    <div className="ply-picker" aria-busy={busy}>
      <input
        ref={input}
        type="search"
        autoFocus={autoFocus}
        data-ply-autofocus={autoFocus || undefined}
        aria-label={label}
        placeholder={placeholder}
        className="ply-input"
        value={query}
        onChange={(e) => {
          set(e.currentTarget.value);
          onQueryChange?.(e.currentTarget.value);
          if (viewport.current) viewport.current.scrollTop = 0;
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !matches.length) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            focus(e.key === "ArrowDown" ? 0 : matches.length - 1);
          }
          if (e.key === "Enter") {
            e.preventDefault();
            onChoose(matches[0]);
          }
        }}
      />
      <span className="ply-sr" role="status">
        {busy ? "Searching…" : matches.length + " results"}
      </span>
      <ScrollArea
        label={label + " results"}
        viewportRef={viewport}
        fade="both"
        fadeSize="sm"
        style={{ height }}
      >
        {matches.map((item, i) => (
          <Button
            key={itemKey(item)}
            className="ply-search-result"
            kind="quiet"
            onClick={() => onChoose(item)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                focus(
                  e.key === "ArrowUp"
                    ? i - 1
                    : Math.min(i + 1, matches.length - 1),
                );
              }
            }}
          >
            {renderItem(item)}
          </Button>
        ))}
        {!matches.length && <div className="ply-picker-empty">{empty}</div>}
      </ScrollArea>
    </div>
  );
}

/** Adjacent text supplies exact values. An empty pair has no colored segments. */
export function ComparisonBar({ start, end }: { start: number; end: number }) {
  const a = Number.isFinite(start) ? Math.max(start, 0) : 0,
    b = Number.isFinite(end) ? Math.max(end, 0) : 0;
  return (
    <div className="ply-comparison" aria-hidden="true" data-empty={a + b === 0}>
      <div style={{ width: (a + b ? (a / (a + b)) * 100 : 0) + "%" }} />
    </div>
  );
}

export type SelectionGroup<K extends string | number> = {
  label: string;
  title?: string;
  items: readonly {
    id: K;
    label: string;
    amount: number;
    leading?: ReactNode;
    disabled?: boolean;
  }[];
};
/** Option IDs are unique across the board. The caller owns selection and business rules. */
export function SelectionBoard<K extends string | number>({
  groups,
  selected,
  onChange,
  header,
  format,
  precision = groups.every((group) =>
    group.items.every((item) => Number.isInteger(item.amount)),
  )
    ? 0
    : 2,
  height = "min(58dvh,570px)",
  stickyOffset = 0,
}: {
  groups: readonly SelectionGroup<K>[];
  selected: readonly K[];
  onChange: (selection: K[]) => void;
  header?: (totals: number[]) => ReactNode;
  format?: (amount: number) => string;
  /** Display precision for item values and every frame of a running total. */
  precision?: number;
  height?: CSSProperties["height"];
  stickyOffset?: CSSProperties["top"];
}) {
  const active = new Set(selected);
  const totals = groups.map((group) =>
    group.items.reduce(
      (sum, row) => sum + (active.has(row.id) ? row.amount : 0),
      0,
    ),
  );
  const display = (value: number) =>
    (format ?? String)(Number(value.toFixed(precision)));
  return (
    <div className="ply-selection-board">
      {header?.(totals)}
      <div className="ply-selection-summary" style={{ top: stickyOffset }}>
        <div
          className="ply-selection-totals"
          aria-live="polite"
          aria-atomic="true"
        >
          {groups.map((group, i) => (
            <strong key={group.label}>
              {group.label} · {display(totals[i])}
            </strong>
          ))}
        </div>
        {groups.length === 2 && (
          <ComparisonBar start={totals[0]} end={totals[1]} />
        )}
      </div>
      <div className="ply-selection-columns">
        {groups.map((group, i) => (
          <ScrollArea
            key={group.label}
            label={group.title ?? group.label}
            style={{ height }}
            fade="both"
            fadeSize="sm"
          >
            <StickyHeader>
              <strong>{group.title ?? group.label}</strong>
              <span aria-hidden="true">
                <AnimatedNumber value={totals[i]} format={display} />
              </span>
            </StickyHeader>
            {group.items.map((item) => (
              <label key={item.id} className="ply-choice ply-selection-option">
                {item.leading}
                <input
                  type="checkbox"
                  disabled={item.disabled}
                  checked={active.has(item.id)}
                  aria-label={item.label}
                  aria-description={display(item.amount)}
                  onChange={(e) =>
                    onChange(
                      e.currentTarget.checked
                        ? [...selected, item.id]
                        : selected.filter((id) => id !== item.id),
                    )
                  }
                />
                <span>{item.label}</span>
                <b aria-hidden="true">{display(item.amount)}</b>
              </label>
            ))}
          </ScrollArea>
        ))}
      </div>
    </div>
  );
}

import { runSearch, initials } from "./runtime.js";
export function AsyncSearchPicker<T>({
  search,
  debounce = 240,
  minLength = 1,
  empty = "No matches",
  prompt = "Type to search",
  ...props
}: Omit<
  ComponentProps<typeof SearchPicker<T>>,
  "items" | "searchText" | "busy"
> & {
  search: (query: string, signal: AbortSignal) => Promise<readonly T[]>;
  debounce?: number;
  minLength?: number;
  prompt?: ReactNode;
}) {
  const [local, set] = useState(""),
    query = props.query ?? local,
    [retry, again] = useState(0);
  const [result, show] = useState<{
    query: string;
    items: readonly T[];
    failed?: boolean;
  }>();
  const q = query.trim(),
    enabled = q.length >= minLength;
  useEffect(() => {
    if (!enabled) return;
    return runSearch(q, debounce, search, show);
  }, [q, enabled, search, debounce, retry]);
  const current = enabled && result?.query === q ? result : undefined;
  return (
    <SearchPicker<T>
      {...props}
      items={current?.items ?? []}
      query={query}
      onQueryChange={(value) => {
        props.onQueryChange?.(value);
        if (value.trim() !== q) show(undefined);
        set(value);
      }}
      busy={enabled && !current}
      empty={
        !enabled ? (
          prompt
        ) : !current ? (
          "Searching…"
        ) : current.failed ? (
          <span role="alert">
            Search failed.{" "}
            <Button
              onClick={() => {
                show(undefined);
                again((n) => n + 1);
              }}
            >
              Retry
            </Button>
          </span>
        ) : (
          empty
        )
      }
    />
  );
}
