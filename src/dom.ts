import {
  bindGrid,
  bindScrollEdges,
  bindViewport,
  chooseLayout,
  observeBox,
  runSearch,
  sample,
  initials,
  type GridOptions,
  type LayoutRule,
} from "./runtime.js";
import { composer } from "./extended.js";
export {
  fitGrid,
  planGrid,
  type GridOptions,
  type LayoutRule,
} from "./runtime.js";

type Dispose = () => void;
const noop = () => {};
const flag = (v: string | undefined) => v != null && v !== "false";
const num = (v?: string) => (v?.trim() && Number.isFinite(+v) ? +v : undefined);
function emit(el: HTMLElement, type: string, detail: unknown) {
  el.dispatchEvent(new CustomEvent("ply:" + type, { bubbles: true, detail }));
}
function part(
  el: HTMLElement,
  name: string,
  setup: () => Dispose | void = noop,
) {
  const added = !el.classList.contains(name);
  el.classList.add(name);
  const stop = setup();
  return () => {
    stop?.();
    if (added) el.classList.remove(name);
  };
}
export function AppViewport(el: HTMLElement) {
  return part(el, "ply-viewport", () =>
    bindViewport(el, flag(el.dataset.embedded)),
  );
}
export function FloatingDock(el: HTMLElement) {
  return part(el, "ply-dock", () => {
    const old = el.dataset.position;
    el.dataset.position = el.dataset.plyDock || old || "bottom";
    return () => {
      if (old === undefined) delete el.dataset.position;
      else el.dataset.position = old;
    };
  });
}
export function AdaptiveLayout(el: HTMLElement, rules?: readonly LayoutRule[]) {
  if (!rules) {
    try {
      const value = JSON.parse(el.dataset.plyAdaptive || "[]");
      if (Array.isArray(value))
        rules = value.filter((r) => typeof r?.name === "string");
    } catch {
      /* Unknown rules use the default layout. */
    }
  }
  return part(el, "ply-adaptive", () => {
    const stop = observeBox(el, (size) => {
      const layout = chooseLayout(size, rules ?? []);
      if (layout !== el.dataset.layout) {
        el.dataset.layout = layout;
        emit(el, "layout", { ...size, layout });
      }
    });
    return () => {
      stop();
      delete el.dataset.layout;
    };
  });
}
export function FitGrid(
  el: HTMLElement,
  options: GridOptions & { count?: number } = {},
) {
  const d = el.dataset;
  return part(el, "ply-fit-grid", () =>
    bindGrid(el, {
      count: num(d.count),
      ratio: num(d.ratio),
      gap: num(d.gap),
      preference: d.fit as GridOptions["preference"],
      minTileWidth: num(d.minTileWidth),
      maxTileWidth: num(d.maxTileWidth),
      ...options,
    }),
  );
}
export function ScrollArea(el: HTMLElement) {
  const axis =
    el.dataset.plyScroll === "horizontal" ? "horizontal" : "vertical";
  return part(el, "ply-scroll-native", () => {
    const old = el.getAttribute("tabindex");
    const stop = bindScrollEdges(el, axis, num(el.dataset.ramp) ?? 36, el);
    return () => {
      stop();
      if (old == null) el.removeAttribute("tabindex");
      else el.setAttribute("tabindex", old);
      for (const prop of ["start", "end", "progress"])
        el.style.removeProperty("--ply-scroll-" + prop);
      delete el.dataset.overflow;
    };
  });
}
import { bindArtworkZoom } from "./artwork-zoom.js";
export function ArtworkCard(el: HTMLElement) {
  return part(el, "ply-artwork", () => {
    const img = el.querySelector("img");
    if (!img) return;
    const fig = document.createElement("figure"),
      art = document.createElement("div"),
      placeholder = document.createElement("span"),
      glow = document.createElement("div");
    fig.className = "ply-image-frame";
    art.className = "ply-art";
    art.style.aspectRatio = el.dataset.ratio || "var(--ply-fit-ratio, 2 / 3)";
    const anchor = document.createComment("image");
    img.before(anchor, fig);
    fig.append(art);
    art.append(glow, placeholder, img);
    const hidden = img.hidden,
      fit = img.style.objectFit;
    if (!fit)
      img.style.objectFit =
        el.dataset.imageFit === "contain" ? "contain" : "cover";
    glow.className = "ply-atmosphere";
    glow.setAttribute("aria-hidden", "true");
    glow.style.opacity = ".4";
    const sync = () => {
      const failed = img.complete && !img.naturalWidth;
      img.hidden = failed;
      placeholder.hidden = img.complete && !failed;
      placeholder.className = failed
        ? "ply-image-error"
        : "ply-skeleton ply-art-loading";
      placeholder.textContent = failed
        ? el.dataset.fallback || img.alt || "Image unavailable"
        : "";
      glow.hidden = el.dataset.glow !== "ambient" || !img.naturalWidth;
      if (!glow.hidden)
        glow.style.background =
          "radial-gradient(ellipse 62% 100% at center," +
          (sample(img) || "var(--ply-accent)") +
          ", transparent 95%)";
    };
    img.addEventListener("load", sync);
    img.addEventListener("error", sync);
    const observer = new MutationObserver(sync);
    observer.observe(img, { attributeFilter: ["src", "srcset", "alt"] });
    sync();
    const label = el.dataset.zoomLabel;
    let stopZoom: (() => void) | undefined;
    if (label && !el.querySelector(".ply-artwork-open")) {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "ply-btn ply-zoom-toggle";
      toggle.textContent = label;
      fig.append(toggle);
      stopZoom = bindArtworkZoom(el, toggle);
    }
    return () => {
      stopZoom?.();
      observer.disconnect();
      img.removeEventListener("load", sync);
      img.removeEventListener("error", sync);
      img.hidden = hidden;
      img.style.objectFit = fit;
      anchor.replaceWith(img);
      fig.remove();
    };
  });
}
export function Composer(el: HTMLElement) {
  const form = el.querySelector("form"),
    trigger = el.querySelector<HTMLButtonElement>("[data-open]"),
    field = form?.querySelector("textarea");
  if (!form || !field || !trigger || !form.querySelector("[type=submit]"))
    return noop;
  const life = new AbortController(),
    { signal } = life;
  const wasHidden = form.hidden,
    wasOpen = trigger.hidden;
  function expand(open: boolean, focus = true) {
    form!.hidden = !open;
    trigger!.hidden = open;
    trigger!.setAttribute("aria-expanded", String(open));
    el.dataset.open = String(open);
    if (focus) (open ? field : trigger)!.focus({ preventScroll: true });
  }
  const stop = part(form, "ply-composer", () =>
    composer(form, (text) => {
      emit(el, "send", text);
      queueMicrotask(() => {
        if (!signal.aborted) expand(false);
      });
    }),
  );
  form.setAttribute("data-expandable", "");
  expand(false, false);
  trigger.addEventListener("click", () => expand(true), { signal });
  form
    .querySelector("[data-close]")
    ?.addEventListener("click", () => expand(false), { signal });
  form.addEventListener(
    "keydown",
    (e) => {
      if (!e.isComposing && e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        expand(false);
      }
    },
    { signal },
  );
  return () => {
    life.abort();
    stop();
    form.hidden = wasHidden;
    trigger.hidden = wasOpen;
    trigger.removeAttribute("aria-expanded");
    form.removeAttribute("data-expandable");
    delete el.dataset.open;
  };
}
export function AsyncSearchPicker<T>(
  el: HTMLElement,
  options: {
    search: (q: string, signal: AbortSignal) => Promise<readonly T[]>;
    label: (item: T) => string;
    render?: (item: T) => Node;
    onSelect?: (item: T) => void;
    debounce?: number;
    minLength?: number;
  },
) {
  const field = el.querySelector("input");
  if (!field) return noop;
  const status = document.createElement("div"),
    list = document.createElement("div");
  status.setAttribute("role", "status");
  status.className = "ply-picker-empty";
  el.append(status, list);
  const life = new AbortController(),
    { signal } = life;
  let cancel: Dispose = noop;
  const change = () => {
    cancel();
    list.replaceChildren();
    const q = field.value.trim();
    const enabled = q.length >= (options.minLength ?? 1);
    list.setAttribute("aria-busy", String(enabled));
    status.hidden = false;
    status.textContent = enabled ? "Searching…" : "Type to search";
    if (!enabled) return;
    cancel = runSearch(
      q,
      options.debounce ?? 240,
      options.search,
      ({ items, failed }) => {
        list.setAttribute("aria-busy", "false");
        status.hidden = !!items.length;
        status.textContent = failed
          ? "Search failed"
          : items.length
            ? ""
            : "No matches";
        if (failed) {
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "ply-btn";
          retry.textContent = "Retry";
          retry.onclick = () => {
            field.focus();
            change();
          };
          list.append(retry);
        }
        for (const item of items) {
          const option = document.createElement("button");
          option.type = "button";
          option.className = "ply-search-result";
          option.setAttribute("aria-label", options.label(item));
          option.append(options.render?.(item) ?? options.label(item));
          option.onclick = () => {
            options.onSelect?.(item);
            emit(el, "select", item);
          };
          list.append(option);
        }
      },
    );
  };
  field.addEventListener("input", change, { signal });
  el.addEventListener(
    "keydown",
    (e) => {
      if (e.isComposing) return;
      const buttons = Array.from(list.querySelectorAll("button")),
        i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === "Escape" && i >= 0) {
        e.preventDefault();
        e.stopPropagation();
        field.focus();
        return;
      }
      if (e.key === "Enter" && e.target === field && buttons.length) {
        e.preventDefault();
        buttons[0].click();
        return;
      }
      if (!buttons.length || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      const next = i + (e.key === "ArrowDown" ? 1 : -1);
      (next < 0 || next >= buttons.length ? field : buttons[next]).focus();
    },
    { signal },
  );
  change();
  return part(el, "ply-picker", () => () => {
    cancel();
    life.abort();
    list.remove();
    status.remove();
  });
}
export function NavigationRail(el: HTMLElement) {
  return part(el, "ply-navigation", () => {
    const select = (e: Event) => {
      const target = (e.target as Element).closest<HTMLElement>(
        "[data-destination]",
      );
      if (!target || target.matches(":disabled")) return;
      el.querySelectorAll("[data-destination]").forEach((btn) =>
        btn.removeAttribute("aria-current"),
      );
      target.setAttribute("aria-current", "page");
      emit(el, "navigate", target.dataset.destination);
    };
    el.addEventListener("click", select);
    return () => el.removeEventListener("click", select);
  });
}
export function SelectionBoard(el: HTMLElement) {
  return part(el, "ply-selection-board", () => {
    const sync = () => {
      const selected: string[] = [];
      const totals = Array.from(
        el.querySelectorAll<HTMLElement>("[data-selection-group]"),
        (group) => {
          let total = 0;
          for (const input of group.querySelectorAll<HTMLInputElement>(
            "input[type=checkbox]:checked",
          )) {
            total += num(input.dataset.amount) ?? 0;
            selected.push(input.value);
          }
          const out = group.querySelector("output");
          if (out)
            out.value = String(
              +total.toFixed(
                Math.max(0, Math.min(12, num(el.dataset.precision) ?? 2)),
              ),
            );
          return total;
        },
      );
      emit(el, "selection", { selected, totals });
    };
    sync();
    el.addEventListener("change", sync);
    return () => el.removeEventListener("change", sync);
  });
}
export function Avatar(el: HTMLElement) {
  return part(el, "ply-avatar", () => {
    const img = el.querySelector("img"),
      wasHidden = img?.hidden,
      fallback = document.createElement("span");
    fallback.textContent = initials(el.dataset.plyAvatar ?? "");
    el.append(fallback);
    const update = () => {
      fallback.hidden = !!img?.naturalWidth;
      if (img) img.hidden = !fallback.hidden;
    };
    update();
    img?.addEventListener("load", update);
    img?.addEventListener("error", update);
    return () => {
      fallback.remove();
      img?.removeEventListener("load", update);
      img?.removeEventListener("error", update);
      if (img) img.hidden = !!wasHidden;
    };
  });
}
export function Entity(el: HTMLElement) {
  return part(el, "ply-entity");
}

// Only explicitly attributed elements opt in. Framework-managed trees use the
// named binders directly, never both paths on the same element.
import {
  AppShell,
  HeaderSearch,
  DetailPane,
  AdaptiveToolbar,
  SurfaceStack,
  ActionBar,
  DockGroup,
  OverlayAction,
  ContextPill,
} from "./structure.js";
export * from "./structure.js";
export * from "./collection-dom.js";
export * from "./interaction.js";
export * from "./interaction-dom.js";
import {
  FilterBar,
  SortMenu,
  ActiveFilters,
  ResponsiveShelf,
  GroupedList,
  SelectionToolbar,
  CollectionView,
  AsyncBoundary,
} from "./collection-dom.js";
const bindings: Record<string, (el: HTMLElement) => Dispose> = {
  "filter-bar": FilterBar,
  sort: SortMenu,
  "active-filters": ActiveFilters,
  shelf: ResponsiveShelf,
  grouped: GroupedList,
  selection: SelectionToolbar,
  collection: CollectionView,
  "async-boundary": AsyncBoundary,
  shell: AppShell,
  "header-search": HeaderSearch,
  detail: DetailPane,
  toolbar: AdaptiveToolbar,
  stack: SurfaceStack,
  actions: ActionBar,
  "dock-group": DockGroup,
  overlay: OverlayAction,
  "context-pill": ContextPill,
  viewport: AppViewport,
  dock: FloatingDock,
  adaptive: AdaptiveLayout,
  grid: FitGrid,
  artwork: ArtworkCard,
  scroll: ScrollArea,
  composer: Composer,
  rail: NavigationRail,
  board: SelectionBoard,
  avatar: Avatar,
  entity: Entity,
};
const mounted = new WeakMap<ParentNode, Dispose>();
export function mountExperience(root: ParentNode = document) {
  mounted.get(root)?.();
  const attrs = Object.keys(bindings).map((k) => "data-ply-" + k),
    selector = attrs.map((a) => "[" + a + "]").join(",");
  const active = new Map<HTMLElement, Dispose>();
  function release(el: HTMLElement) {
    active.get(el)?.();
    active.delete(el);
  }
  function bind(el: HTMLElement) {
    if (active.has(el) || !root.contains(el)) return;
    const keys = Object.keys(bindings).filter((k) =>
      el.hasAttribute("data-ply-" + k),
    );
    if (!keys.length) return;
    const clean = keys.map((k) => bindings[k](el));
    active.set(el, () => clean.reverse().forEach((f) => f()));
  }
  function scan(node: ParentNode) {
    if (node instanceof HTMLElement && node.matches(selector)) bind(node);
    node.querySelectorAll<HTMLElement>(selector).forEach(bind);
  }
  scan(root);
  const observer = new MutationObserver((records) => {
    const refresh = new Set<HTMLElement>();
    let removed = false;
    for (const r of records) {
      if (r.type === "attributes") {
        const el = r.target as HTMLElement;
        if (
          r.attributeName !== "data-count" ||
          el.hasAttribute("data-ply-grid")
        )
          refresh.add(el);
      } else {
        removed ||= !!r.removedNodes.length;
        for (const child of r.addedNodes)
          if (child instanceof HTMLElement) scan(child);
      }
    }
    if (removed)
      for (const el of active.keys()) if (!root.contains(el)) release(el);
    for (const el of refresh) {
      release(el);
      bind(el);
    }
  });
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: [
      ...attrs,
      "data-ratio",
      "data-fit",
      "data-count",
      "data-gap",
      "data-min-tile-width",
      "data-max-tile-width",
      "data-ramp",
      "data-glow",
      "data-image-fit",
      "data-fallback",
      "data-precision",
      "data-embedded",
    ],
  });
  const dispose = () => {
    observer.disconnect();
    for (const el of active.keys()) release(el);
    if (mounted.get(root) === dispose) mounted.delete(root);
  };
  mounted.set(root, dispose);
  return dispose;
}
