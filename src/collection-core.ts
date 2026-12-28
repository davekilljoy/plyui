/** Framework-independent collection and recovery policies. */
export type ItemKey = string | number;
export type CollectionOptions<T> = {
  query?: string;
  text?: (row: T) => string;
  filter?: (row: T) => boolean;
  compare?: (a: T, b: T) => number;
};
export function collectionRows<T>(
  source: readonly T[],
  options: CollectionOptions<T> = {},
) {
  const q = options.query?.trim().toLowerCase() ?? "";
  const items = source.filter(
    (row) =>
      (!options.filter || options.filter(row)) &&
      (!q || (options.text?.(row) ?? String(row)).toLowerCase().includes(q)),
  );
  if (options.compare) items.sort(options.compare);
  return {
    items,
    total: source.length,
    count: items.length,
    filtered: !!q || !!options.filter,
  };
}
/** Count each alternative with the other facets held fixed. Pass search results
 * before applying facets. Omit inactive keys from selected. A row may match
 * multiple values of a facet, such as several tags. */
export function facetCounts<T>(
  rows: readonly T[],
  choices: Readonly<Record<string, readonly string[]>>,
  selected: Readonly<Record<string, string>>,
  matches: (row: T, key: string, value: string) => boolean,
): Record<string, Record<string, number>> {
  const active = Object.entries(selected);
  const counts = Object.fromEntries(
    Object.entries(choices).map(([key, values]) => [
      key,
      Object.fromEntries(values.map((value) => [value, 0])),
    ]),
  );
  const groups = Object.entries(counts);
  for (const row of rows) {
    // A row missing exactly one selection can still contribute alternatives there.
    const missed = active.filter(([k, v]) => !matches(row, k, v));
    if (missed.length > 1) continue;
    for (const [key, totals] of groups) {
      if (missed.length && missed[0][0] !== key) continue;
      for (const value of Object.keys(totals))
        if (matches(row, key, value)) totals[value]++;
    }
  }
  return counts;
}
export function groupRows<T, K extends ItemKey>(
  items: readonly T[],
  by: (item: T) => K,
) {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const id = by(item),
      group = groups.get(id);
    if (group) group.push(item);
    else groups.set(id, [item]);
  }
  return Array.from(groups, ([id, rows]) => ({ id, rows }));
}
/** Scope is the set of eligible, visible keys. Hidden selections survive a bulk change. */
export function selectionState<K extends ItemKey>(
  selected: readonly K[],
  scope: readonly K[],
) {
  const ids = new Set(selected),
    keys = new Set(scope);
  const visible = [...keys].filter((k) => ids.has(k));
  function change(values: Iterable<K>, on: boolean) {
    const result = new Set(ids);
    for (const id of values)
      if (on) result.add(id);
      else result.delete(id);
    return [...result];
  }
  return {
    selected: [...ids],
    visible,
    count: ids.size,
    all: keys.size > 0 && visible.length === keys.size,
    partial: visible.length > 0 && visible.length < keys.size,
    has: (id: K) => ids.has(id),
    toggle: (id: K) => change([id], !ids.has(id)),
    setVisible: (on: boolean) => change(keys, on),
  };
}

export type Persistence<T> = {
  namespace: string;
  storage: "session" | "local";
  validate: (value: unknown) => value is T;
};
/** Storage may be blocked, full or contain an older value. In-memory state remains usable. */
export function viewStore<T>(key: ItemKey, options?: Persistence<T>) {
  const id = "ply:view:1:" + JSON.stringify([options?.namespace, key]);
  function storage() {
    return options?.storage === "local"
      ? window.localStorage
      : window.sessionStorage;
  }
  return {
    read(initial: T) {
      if (!options || typeof window === "undefined") return initial;
      try {
        const raw = storage().getItem(id);
        if (raw !== null) {
          const stored: unknown = JSON.parse(raw);
          if (options.validate(stored)) return stored;
        }
      } catch {}
      return initial;
    },
    write(value: T) {
      if (!options || typeof window === "undefined") return false;
      try {
        if (!options.validate(value)) return false;
        storage().setItem(id, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      try {
        if (options && typeof window !== "undefined") storage().removeItem(id);
      } catch {}
    },
  };
}

type Step = { label: string; reverse: () => void; scope?: ItemKey };
export function createUndo(limit = 1) {
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("Undo limit must be a positive integer");
  const pending: Step[] = [];
  const listeners = new Set<() => void>();
  const current = () => pending.at(-1);
  function notify() {
    listeners.forEach((fn) => fn());
  }
  function remove(step: Step) {
    const index = pending.indexOf(step);
    if (index < 0) return;
    pending.splice(index, 1);
    notify();
  }
  return {
    current,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    invalidate(scope: ItemKey) {
      for (const step of [...pending]) if (step.scope === scope) remove(step);
    },
    offer(label: string, reverse: () => void, scope?: ItemKey) {
      const step = { label, reverse, scope };
      pending.push(step);
      if (pending.length > limit) pending.shift();
      notify();
      return () => remove(step);
    },
    undo() {
      const step = current();
      if (step) {
        step.reverse();
        remove(step);
      }
    },
    dismiss() {
      const step = current();
      if (step) remove(step);
    },
    clear() {
      pending.length = 0;
      notify();
    },
  };
}
export type UndoHistory = ReturnType<typeof createUndo>;
/** Capture before navigation, restore after the destination has committed. */
export function createFocusRestore() {
  let record:
    | {
        node: HTMLElement;
        key?: string;
        scroll: Window | HTMLElement;
        left: number;
        top: number;
      }
    | undefined;
  return {
    capture(node: HTMLElement, scroll: Window | HTMLElement = window) {
      const [left, top] =
        scroll instanceof HTMLElement
          ? [scroll.scrollLeft, scroll.scrollTop]
          : [scroll.scrollX, scroll.scrollY];
      record = { node, key: node.dataset.plyKey, scroll, left, top };
    },
    restore(
      root: ParentNode = document,
      fallback?: HTMLElement | null,
      scroll?: Window | HTMLElement,
    ) {
      if (!record) return false;
      const r = record;
      record = undefined;
      const target =
        r.node.isConnected && root.contains(r.node)
          ? r.node
          : r.key === undefined
            ? undefined
            : Array.from(
                root.querySelectorAll<HTMLElement>("[data-ply-key]"),
              ).find((el) => el.dataset.plyKey === r.key);
      (scroll ?? r.scroll).scrollTo({
        top: r.top,
        left: r.left,
        behavior: "instant",
      });
      target?.focus({ preventScroll: true });
      if (!target || target !== document.activeElement)
        fallback?.focus({ preventScroll: true });
      return !!target && target === document.activeElement;
    },
    clear() {
      record = undefined;
    },
  };
}
export type CollectionPhase =
  "ready" | "loading" | "refreshing" | "empty" | "filtered" | "error" | "stale";
export function collectionPhase({
  count,
  total,
  filtered,
  loading,
  error,
}: {
  count: number;
  total?: number;
  filtered?: boolean;
  loading?: boolean;
  error?: boolean;
}): CollectionPhase {
  if (loading) return count ? "refreshing" : "loading";
  if (error) return count ? "stale" : "error";
  if (count) return "ready";
  return filtered && total !== 0 ? "filtered" : "empty";
}
