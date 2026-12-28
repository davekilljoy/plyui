import {
  collectionPhase,
  createFocusRestore,
  type UndoHistory,
} from "./collection-core.js";
export * from "./collection-core.js";
export const FocusRestore = createFocusRestore;
type Stop = () => void;
function enhance(el: HTMLElement, name: string, setup?: () => Stop) {
  const added = !el.classList.contains(name);
  el.classList.add(name);
  const stop = setup?.();
  return () => {
    stop?.();
    if (added) el.classList.remove(name);
  };
}
function emit(el: HTMLElement, type: string, detail?: unknown) {
  el.dispatchEvent(new CustomEvent("ply:" + type, { bubbles: true, detail }));
}
function observe(el: HTMLElement, attrs: string[], update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(el, { attributeFilter: attrs, childList: true });
  update();
  return () => observer.disconnect();
}
export function SortMenu(el: HTMLElement) {
  return enhance(el, "ply-sort", () => {
    const change = () => emit(el, "sort", (el as HTMLSelectElement).value);
    el.addEventListener("change", change);
    return () => el.removeEventListener("change", change);
  });
}
import { DetailPane } from "./structure.js";
/** An optional secondary group can change presentation without remounting fields. */
export function bindFilterPanel(el: HTMLElement, collapseAt?: number) {
  const panel = el.querySelector<HTMLDialogElement>(
    ":scope > dialog[data-filter-panel]",
  );
  const trigger = el.querySelector<HTMLElement>(
    ":scope > [data-filter-trigger]",
  );
  if (!panel || !trigger) return () => {};
  return DetailPane(panel, {
    trigger,
    collapseAt: collapseAt ?? Number(el.dataset.collapseAt || 640),
  });
}
export function FilterBar(el: HTMLElement) {
  return enhance(el, "ply-filter-bar", () => bindFilterPanel(el));
}
export function ResponsiveShelf(el: HTMLElement) {
  return enhance(el, "ply-shelf", () => {
    const tab = el.getAttribute("tabindex");
    const reset = () => {
      if (tab === null) el.removeAttribute("tabindex");
      else el.setAttribute("tabindex", tab);
    };
    const stop = observe(el, ["data-mode"], () => {
      if (el.dataset.mode === "rail") el.tabIndex = 0;
      else reset();
    });
    return () => {
      stop();
      reset();
    };
  });
}
export function GroupedList(el: HTMLElement) {
  return enhance(el, "ply-grouped-list");
}
export function ActiveFilters(el: HTMLElement) {
  return enhance(el, "ply-active-filters", () => {
    const click = (e: Event) => {
      const button = (e.target as Element).closest<HTMLElement>(
        "[data-remove-filter]",
      );
      if (!button) return;
      const list = Array.from(
          el.querySelectorAll<HTMLElement>("[data-remove-filter]"),
        ),
        i = list.indexOf(button);
      emit(el, "remove-filter", button.dataset.removeFilter);
      if (!button.isConnected || button.hidden)
        [...list.slice(i + 1), ...list.slice(0, i).reverse()]
          .find((b) => b.isConnected && !b.hidden && !b.matches(":disabled"))
          ?.focus({ preventScroll: true });
    };
    el.addEventListener("click", click);
    return () => el.removeEventListener("click", click);
  });
}
export function SelectionToolbar(el: HTMLElement) {
  return enhance(el, "ply-selection-toolbar", () => {
    const hidden = el.hidden;
    const stop = observe(el, ["data-selected", "data-visible"], () => {
      const n = Number(el.dataset.selected) || 0,
        visible = Number(el.dataset.visible ?? n);
      el.hidden = n <= 0;
      const label = el.querySelector("[data-count-label]");
      if (label)
        label.textContent =
          n +
          " selected" +
          (visible < n ? " · " + (n - visible) + " hidden" : "");
    });
    const click = (e: Event) => {
      if ((e.target as Element).closest("[data-clear-selection]"))
        emit(el, "clear-selection");
    };
    el.addEventListener("click", click);
    return () => {
      el.removeEventListener("click", click);
      el.hidden = hidden;
      stop();
    };
  });
}
function boundary(el: HTMLElement, collection: boolean) {
  const original = new Map<HTMLElement, boolean>();
  const initial = el.getAttribute("aria-busy");
  const stop = observe(
    el,
    [
      "data-count",
      "data-total",
      "data-filtered",
      "data-loading",
      "data-error",
      "data-retain",
    ],
    () => {
      const d = el.dataset,
        loading = d.loading != null && d.loading !== "false",
        error = d.error != null && d.error !== "false";
      const phase = collectionPhase({
        count: collection
          ? Number(d.count) || 0
          : d.retain !== undefined && d.retain !== "false"
            ? 1
            : 0,
        total: d.total === undefined ? undefined : Number(d.total),
        filtered: d.filtered != null && d.filtered !== "false",
        loading,
        error,
      });
      const ready = collection
        ? ["ready", "stale", "refreshing"].includes(phase)
        : (!loading && !error) ||
          (d.retain !== undefined && d.retain !== "false");
      el.setAttribute("aria-busy", String(loading));
      const children = el.querySelectorAll<HTMLElement>(
        ":scope > [data-state]",
      );
      for (const node of original.keys())
        if (node.parentElement !== el) original.delete(node);
      for (const child of children) {
        if (!original.has(child)) original.set(child, child.hidden);
        const state = child.dataset.state;
        child.hidden = !(state === "ready"
          ? ready
          : state === "loading"
            ? loading
            : state === "error"
              ? error && !loading
              : collection && phase === state);
      }
    },
  );
  const click = (e: Event) => {
    const target = e.target as Element;
    if (target.closest("[data-retry]")) emit(el, "retry");
    else if (target.closest("[data-reset-filters]")) emit(el, "reset-filters");
  };
  el.addEventListener("click", click);
  return () => {
    stop();
    el.removeEventListener("click", click);
    original.forEach((hidden, node) => (node.hidden = hidden));
    if (initial === null) el.removeAttribute("aria-busy");
    else el.setAttribute("aria-busy", initial);
  };
}
export function CollectionView(el: HTMLElement) {
  return boundary(el, true);
}
export function AsyncBoundary(el: HTMLElement) {
  return boundary(el, false);
}
export function UndoAction(el: HTMLElement, history: UndoHistory) {
  return enhance(el, "ply-undo", () => {
    const label = document.createElement("span");
    label.setAttribute("role", "status");
    const undo = document.createElement("button"),
      dismiss = document.createElement("button");
    for (const b of [undo, dismiss]) {
      b.type = "button";
      b.className = "ply-btn";
      b.dataset.plySize = "sm";
    }
    undo.textContent = "Undo";
    dismiss.textContent = "×";
    dismiss.dataset.kind = "quiet";
    dismiss.setAttribute("aria-label", "Dismiss undo");
    el.append(label, undo, dismiss);
    let previous: HTMLElement | null = null;
    const enter = (e: FocusEvent) => {
      if (
        e.relatedTarget instanceof HTMLElement &&
        !el.contains(e.relatedTarget)
      )
        previous = e.relatedTarget;
    };
    el.addEventListener("focusin", enter);
    function render() {
      const step = history.current();
      label.textContent = step?.label ?? "";
      if (!step && el.contains(document.activeElement) && previous?.isConnected)
        previous.focus({ preventScroll: true });
      undo.hidden = dismiss.hidden = !step;
      el.toggleAttribute("data-pending", !!step);
    }
    undo.onclick = history.undo;
    dismiss.onclick = history.dismiss;
    const stop = history.subscribe(render);
    render();
    return () => {
      stop();
      label.remove();
      undo.remove();
      dismiss.remove();
      el.removeEventListener("focusin", enter);
      delete el.dataset.pending;
    };
  });
}
