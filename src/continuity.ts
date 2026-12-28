import { useRef, useLayoutEffect, useState, type SetStateAction } from "react";
import { viewStore, type Persistence } from "./collection-core.js";
/** State follows a view key. Supply a namespaced, validated storage policy only for durable preferences. */
export function useViewState<T>(
  key: string | number,
  initial: T,
  policy?: Persistence<T>,
) {
  const scope = JSON.stringify([policy?.namespace, policy?.storage, key]);
  const [values, store] = useState(() => new Map<string, T>());
  const disk = viewStore(key, policy);
  const value = values.has(scope) ? values.get(scope)! : disk.read(initial);
  useLayoutEffect(() => {
    if (policy && values.has(scope)) disk.write(value);
  }, [values, scope]);
  function update(change: SetStateAction<T>) {
    store((prev) => {
      const last = prev.has(scope) ? prev.get(scope)! : value;
      const next =
        typeof change === "function" ? (change as (v: T) => T)(last) : change;
      return new Map(prev).set(scope, next);
    });
  }
  function reset() {
    disk.clear();
    store((prev) => {
      const next = new Map(prev);
      next.delete(scope);
      return next;
    });
  }
  return [value, update, reset] as const;
}
export function useDraft(key: string | number) {
  const [value, onValueChange] = useViewState(key, "");
  return { value, onValueChange };
}
/** Render only current, including when a detail surface temporarily replaces search. */
export function useSurfaceStack<T>() {
  const [stack, set] = useState<T[]>([]);
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (stack.length || !opener.current) return;
    const target = opener.current;
    opener.current = null;
    if (target.isConnected && document.activeElement === document.body)
      target.focus({ preventScroll: true });
  }, [stack.length]);
  return {
    current: stack.at(-1),
    depth: stack.length,
    push: (item: T) => {
      if (!stack.length && document.activeElement instanceof HTMLElement)
        opener.current = document.activeElement;
      set((prev) => [...prev, item]);
    },
    back: () => set((prev) => prev.slice(0, -1)),
    replace: (item: T) => set((prev) => [...prev.slice(0, -1), item]),
    clear: () => set([]),
  };
}
