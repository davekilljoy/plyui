import { observeBox } from "./runtime.js";
import { bindScrim } from "./extended.js";
import { motionAllowed } from "./core.js";
type Stop = () => void;
function decorate(
  el: HTMLElement,
  classes: string,
  setup: () => Stop | void = () => {},
) {
  const names = classes.split(" ").filter((c) => !el.classList.contains(c));
  el.classList.add(...names);
  const stop = setup();
  return () => {
    stop?.();
    el.classList.remove(...names);
  };
}
function focus(el?: HTMLElement | null) {
  if (el?.isConnected) el.focus({ preventScroll: true });
}
function show(el: HTMLDialogElement) {
  if (el.showModal) el.showModal();
  else el.open = true;
}
function hide(el: HTMLDialogElement) {
  if (el.close) el.close();
  else {
    el.open = false;
    el.dispatchEvent(new Event("close"));
  }
}
function fire(el: HTMLElement, name: string, detail?: unknown) {
  el.dispatchEvent(new CustomEvent("ply:" + name, { bubbles: true, detail }));
}
export function AppShell(el: HTMLElement) {
  return decorate(el, "ply-app-shell ply-workspace");
}
/** Measure the space left by the other header actions. Keep that space
 * reserved while search temporarily covers the header. */
export function HeaderSearch(root: HTMLElement) {
  return decorate(root, "ply-header-search", () => {
    const open = root.querySelector<HTMLButtonElement>("[data-search-open]");
    const field = root.querySelector<HTMLElement>("[data-search-field]");
    const close = field?.querySelector<HTMLButtonElement>("[data-search-close]");
    const input = field?.querySelector("input");
    if (!open || !field || !close || !input) return;
    const min = Number(root.dataset.minWidth) || 184;
    let compact = false;
    let expanded = false;
    const sync = () => {
      open.hidden = !compact || expanded;
      field.hidden = compact && !expanded;
      close.hidden = !expanded;
      root.toggleAttribute("data-expanded", expanded);
      open.setAttribute("aria-expanded", String(!field.hidden));
    };
    const reveal = () => {
      compact = root.clientWidth < min;
      expanded = compact || expanded;
      sync();
      focus(input);
    };
    const collapse = () => {
      expanded = false;
      sync();
    };
    const dismiss = () => {
      collapse();
      fire(root, "search-dismiss");
      // Clearing a query may restore a longer primary action.
      compact = root.clientWidth < min;
      sync();
      focus(compact ? open : input);
    };
    const key = (event: KeyboardEvent) => {
      if (!expanded || event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    let frame = 0;
    const measure = () => {
      const width = root.clientWidth;
      const shrinking = !compact && width < min;
      compact = width < min;
      if (shrinking && (input.value || document.activeElement === input))
        expanded = true;
      const transfer = !compact && document.activeElement === open;
      sync();
      if (transfer) focus(input);
    };
    measure();
    const stop = observeBox(root, ({ width }) => {
      cancelAnimationFrame(frame);
      if ((width < min) !== compact) frame = requestAnimationFrame(measure);
    });
    open.addEventListener("click", reveal);
    close.addEventListener("click", dismiss);
    root.addEventListener("keydown", key);
    root.addEventListener("ply:search-open", reveal);
    root.addEventListener("ply:search-collapse", collapse);
    return () => {
      stop();
      cancelAnimationFrame(frame);
      open.removeEventListener("click", reveal);
      close.removeEventListener("click", dismiss);
      root.removeEventListener("keydown", key);
      root.removeEventListener("ply:search-open", reveal);
      root.removeEventListener("ply:search-collapse", collapse);
      open.hidden = close.hidden = true;
      field.hidden = false;
      open.removeAttribute("aria-expanded");
      root.removeAttribute("data-expanded");
    };
  });
}
export function ActionBar(el: HTMLElement) {
  return decorate(el, "ply-action-bar");
}
export function DockGroup(el: HTMLElement) {
  return decorate(el, "ply-dock-group");
}
export function OverlayAction(el: HTMLElement) {
  return decorate(el, "ply-btn ply-overlay-action");
}
export function ContextPill(el: HTMLElement) {
  return decorate(el, "ply-btn ply-context-pill", () => {
    const click = () => fire(el, "dismiss", el.dataset.plyContextPill);
    el.addEventListener("click", click);
    return () => el.removeEventListener("click", click);
  });
}

/** Higher priority values stay visible longer. Keep source order for equal priorities. */
export function visibleActions(
  widths: number[],
  priorities: number[],
  room: number,
  gap: number,
  more: number,
) {
  const keep = new Set(widths.map((_, i) => i));
  let total =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, widths.length - 1) * gap;
  if (total <= room + 0.25) return keep;
  total += gap + more;
  for (const i of [...keep].sort(
    (a, b) => priorities[a] - priorities[b] || b - a,
  )) {
    keep.delete(i);
    total -= widths[i] + gap;
    if (total <= room + 0.25) break;
  }
  return keep;
}

/** Keep the original buttons as the only owners of actions. The overflow popover
 * uses their current accessible label and forwards activation to the original. */
export function AdaptiveToolbar(el: HTMLElement) {
  return decorate(el, "ply-adaptive-toolbar", () => {
    const life = new AbortController(),
      opts = { signal: life.signal };
    const more = document.createElement("button"),
      popup = document.createElement("div");
    more.className = "ply-btn ply-more";
    more.type = "button";
    more.dataset.icon = "";
    more.setAttribute("aria-label", el.dataset.moreLabel || "More actions");
    more.textContent = "•••";
    more.setAttribute("aria-expanded", "false");
    popup.className = "ply-overflow";
    popup.setAttribute("role", "group");
    popup.setAttribute("aria-label", more.getAttribute("aria-label")!);
    const native = typeof popup.showPopover === "function";
    if (native) popup.setAttribute("popover", "manual");
    popup.hidden = true;
    el.append(more, popup);
    let items: HTMLButtonElement[] = [],
      extra: HTMLButtonElement[] = [],
      frame = 0;
    const buttons = () =>
      Array.from(
        popup.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
      );
    function close(restore = false) {
      if (popup.hidden) return;
      if (native && popup.matches(":popover-open")) popup.hidePopover();
      popup.hidden = true;
      more.setAttribute("aria-expanded", "false");
      if (restore) focus(more);
    }
    function place() {
      if (popup.hidden || !native) return;
      const rect = more.getBoundingClientRect(),
        w = popup.offsetWidth,
        h = popup.offsetHeight;
      const x =
        getComputedStyle(el).direction === "rtl" ? rect.left : rect.right - w;
      popup.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + "px";
      popup.style.top =
        Math.max(
          6,
          Math.min(
            innerHeight - h - 6,
            rect.bottom + h + 6 <= innerHeight
              ? rect.bottom + 5
              : rect.top - h - 5,
          ),
        ) + "px";
    }
    function open(last = false) {
      if (!extra.length) return;
      popup.replaceChildren(
        ...extra.map((original) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "ply-btn";
          button.dataset.kind = "quiet";
          button.textContent =
            original.getAttribute("aria-label") ||
            original.textContent?.trim() ||
            original.title;
          button.disabled = original.disabled;
          if (original.hasAttribute("aria-pressed"))
            button.setAttribute(
              "aria-pressed",
              original.getAttribute("aria-pressed")!,
            );
          button.onclick = () => {
            close(true);
            original.click();
          };
          return button;
        }),
      );
      popup.hidden = false;
      if (native) popup.showPopover();
      more.setAttribute("aria-expanded", "true");
      place();
      focus(buttons().at(last ? -1 : 0) ?? more);
    }
    function measure() {
      frame = 0;
      const style = getComputedStyle(el),
        gap = parseFloat(style.columnGap) || 0;
      const room =
        el.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      if (room <= 0) return;
      const widths = items.map((i) => i.offsetWidth);
      el.style.setProperty(
        "--ply-toolbar-ideal",
        Math.ceil(
          widths.reduce((a, b) => a + b, 0) +
            gap * Math.max(0, items.length - 1),
        ) + "px",
      );
      const keep = visibleActions(
        widths,
        items.map((i) => Number(i.dataset.priority) || 0),
        room,
        gap,
        more.getBoundingClientRect().width,
      );
      const next = items.filter((_, i) => !keep.has(i));
      const changed =
        extra.length !== next.length || extra.some((b, i) => b !== next[i]);
      const active = document.activeElement;
      if (changed) close(popup.contains(active));
      extra = next;
      more.toggleAttribute("data-stowed", !extra.length);
      items.forEach((b, i) => b.toggleAttribute("data-stowed", !keep.has(i)));
      if (extra.includes(active as HTMLButtonElement)) focus(more);
      if (!extra.length && (active === more || popup.contains(active)))
        focus(items.find((i) => !i.disabled));
      place();
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);
    function refresh() {
      ro?.disconnect();
      for (const b of items)
        if (b.parentElement !== el || b.hidden)
          b.removeAttribute("data-stowed");
      items = Array.from(el.children).filter(
        (b): b is HTMLButtonElement =>
          b instanceof HTMLButtonElement && b !== more && !b.hidden,
      );
      ro?.observe(el);
      ro?.observe(more);
      items.forEach((i) => ro?.observe(i));
      measure();
    }
    const mo = new MutationObserver((records) => {
      if (
        records.every(
          (r) => popup.contains(r.target) || more.contains(r.target),
        )
      )
        return;
      if (!popup.hidden) close(true);
      refresh();
    });
    mo.observe(el, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        "data-priority",
        "disabled",
        "aria-label",
        "aria-pressed",
        "hidden",
      ],
    });
    more.addEventListener(
      "click",
      () => (popup.hidden ? open() : close(true)),
      opts,
    );
    el.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && !popup.hidden) {
          e.preventDefault();
          e.stopPropagation();
          close(true);
          return;
        }
        if (e.target === more && ["ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          open(e.key === "ArrowUp");
          return;
        }
        if (!popup.contains(e.target as Node)) return;
        const list = buttons();
        if (!list.length) return;
        const i = list.indexOf(e.target as HTMLButtonElement);
        const target = (
          {
            ArrowDown: (i + 1) % list.length,
            ArrowUp: (i + list.length - 1) % list.length,
            Home: 0,
            End: list.length - 1,
          } as Record<string, number>
        )[e.key];
        if (typeof target === "number") {
          e.preventDefault();
          focus(list[target]);
        }
      },
      opts,
    );
    // WebKit focuses the enclosing dialog on mousedown, before the button's click.
    // Keep focus inside the popover until activation, even for synthetic mouse events after touch.
    const holdFocus = (event: MouseEvent) => {
      if (event.button === 0) event.preventDefault();
    };
    more.addEventListener("mousedown", holdFocus, opts);
    popup.addEventListener("mousedown", holdFocus, opts);
    const outside = (e: Event) => {
      if (!popup.contains(e.target as Node) && !more.contains(e.target as Node))
        close();
    };
    document.addEventListener("pointerdown", outside, {
      ...opts,
      capture: true,
    });
    document.addEventListener("focusin", outside, opts);
    window.addEventListener("resize", schedule, opts);
    window.addEventListener("scroll", place, { ...opts, capture: true });
    refresh();
    return () => {
      life.abort();
      mo.disconnect();
      ro?.disconnect();
      cancelAnimationFrame(frame);
      close();
      more.remove();
      popup.remove();
      el.style.removeProperty("--ply-toolbar-ideal");
      items.forEach((i) => i.removeAttribute("data-stowed"));
    };
  });
}

type PaneOptions = {
  collapseAt?: number;
  startHidden?: boolean;
  trigger?: HTMLElement | null;
};
/** Keep one subtree alive across inline and modal presentation. */
export function DetailPane(node: HTMLElement, options: PaneOptions = {}) {
  if (!(node instanceof HTMLDialogElement) || !node.parentElement)
    return () => {};
  const pane = node,
    host = pane.parentElement!;
  const limit = options.collapseAt ?? Number(pane.dataset.collapseAt || 900);
  const trigger =
    options.trigger ??
    Array.from(host.querySelectorAll<HTMLElement>("[data-pane-toggle]")).find(
      (t) => t.getAttribute("aria-controls") === pane.id,
    );
  const life = new AbortController(),
    opts = { signal: life.signal };
  const oldOpen = pane.open,
    oldHidden = trigger?.hidden,
    oldExpanded = trigger?.getAttribute("aria-expanded"),
    oldPopup = trigger?.getAttribute("aria-haspopup");
  const beforeClasses = [
    "ply-workspace-panel",
    "ply-workspace-sheet",
    "ply-dialog",
    "ply-surface",
  ].filter((c) => pane.classList.contains(c));
  let narrow: boolean | undefined,
    collapsed = options.startHidden ?? pane.hasAttribute("data-collapsed");
  const body = pane.querySelector<HTMLElement>(".ply-dialog-body") ?? pane;
  const close = () => {
    if (pane.open) hide(pane);
  };
  const clean = bindScrim(pane, () => {
    if (narrow) close();
  });
  let anim: Animation | undefined;
  function setWide() {
    pane.open = !collapsed;
    if (trigger) {
      trigger.hidden = !pane.hasAttribute("data-collapsible");
      trigger.removeAttribute("aria-haspopup");
      trigger.setAttribute("aria-expanded", String(pane.open));
    }
  }
  function measure({ width }: { width: number }) {
    const next = !!trigger && width <= limit;
    if (!width || narrow === next) return;
    const active = document.activeElement as HTMLElement | null,
      inside = pane.contains(active);
    const scroll = body.scrollTop,
      wasOpen = narrow && pane.open;
    narrow = next;
    anim?.cancel();
    if (wasOpen) {
      close();
      collapsed = false;
    }
    pane.classList.toggle("ply-workspace-panel", !narrow);
    pane.classList.toggle("ply-workspace-sheet", narrow);
    pane.classList.toggle("ply-dialog", narrow);
    pane.classList.toggle("ply-surface", narrow);
    pane.dataset.presentation = narrow
      ? pane.dataset.compact || "sheet"
      : "inline";
    if (narrow) {
      pane.open = false;
      if (trigger) {
        trigger.hidden = false;
        trigger.setAttribute("aria-haspopup", "dialog");
        trigger.removeAttribute("aria-expanded");
      }
      if (inside) {
        // Set a visible return target before the focused inline field becomes modal.
        focus(trigger);
        show(pane);
        focus(active);
      }
    } else {
      setWide();
      if (inside) focus(active);
      else if (active === trigger && trigger?.hidden) focus(body);
    }
    body.scrollTop = scroll;
  }
  // Presentation changes can resize the observed row. Write outside the
  // observer callback to avoid a feedback loop in auto-height containers.
  let frame = 0;
  const stop = observeBox(host, ({width}) => {
    if (narrow === undefined) return measure({width});
    cancelAnimationFrame(frame);
    if (width && narrow !== (!!trigger && width <= limit)) {
      frame = requestAnimationFrame(() => measure({width:host.clientWidth}));
    }
  });
  trigger?.addEventListener(
    "click",
    () => {
      if (narrow) {
        focus(trigger);
        if (!pane.open) show(pane);
      } else {
        collapsed = !collapsed;
        if (anim?.playState === "running" && motionAllowed(pane)) {
          trigger.setAttribute("aria-expanded", String(!collapsed));
          anim.reverse();
          return;
        }
        anim?.cancel();
        if (!collapsed) setWide();
        trigger.setAttribute("aria-expanded", String(!collapsed));
        if (!motionAllowed(pane)) {
          setWide();
          return;
        }
        const w = pane.getBoundingClientRect().width;
        anim = pane.animate(
          [
            { width: w + "px", opacity: 1 },
            { width: "0px", opacity: 0 },
          ],
          {
            duration: 185,
            direction: collapsed ? "normal" : "reverse",
            easing: "cubic-bezier(.2,.7,.2,1)",
          },
        );
        anim.onfinish = () => {
          if (!narrow) setWide();
        };
      }
    },
    opts,
  );
  pane.addEventListener(
    "click",
    (e) => {
      if (narrow && (e.target as Element).closest("[data-pane-close]")) close();
    },
    opts,
  );
  pane.addEventListener(
    "close",
    () => {
      if (narrow && !pane.open && document.activeElement === document.body)
        focus(trigger);
    },
    opts,
  );
  return () => {
    stop();
    cancelAnimationFrame(frame);
    clean();
    anim?.cancel();
    life.abort();
    if (narrow && pane.open) close();
    pane.open = oldOpen;
    delete pane.dataset.presentation;
    pane.classList.remove(
      "ply-workspace-panel",
      "ply-workspace-sheet",
      "ply-dialog",
      "ply-surface",
    );
    pane.classList.add(...beforeClasses);
    if (trigger) {
      trigger.hidden = !!oldHidden;
      if (oldExpanded == null) trigger.removeAttribute("aria-expanded");
      else trigger.setAttribute("aria-expanded", oldExpanded);
      if (oldPopup == null) trigger.removeAttribute("aria-haspopup");
      else trigger.setAttribute("aria-haspopup", oldPopup);
    }
  };
}

/** Native dialog history scoped to one host. Previous surfaces keep their form values. */
export function SurfaceStack(host: HTMLElement) {
  const life = new AbortController(),
    opts = { signal: life.signal };
  type Entry = { pane: HTMLDialogElement; from: HTMLElement; scroll: number };
  const history: Entry[] = [];
  const active = () => history.at(-1);
  function changed() {
    fire(host, "surface", {
      depth: history.length,
      current: active()?.pane.dataset.surface,
    });
  }
  function back() {
    const last = history.pop();
    if (!last) return;
    if (last.pane.open) hide(last.pane);
    const prev = active();
    if (prev) {
      show(prev.pane);
      (prev.pane.querySelector(".ply-dialog-body") ?? prev.pane).scrollTop =
        prev.scroll;
    }
    focus(last.from);
    changed();
  }
  function push(id: string, from: HTMLElement) {
    const pane = Array.from(
      host.querySelectorAll<HTMLDialogElement>("dialog[data-surface]"),
    ).find(
      (d) =>
        d.dataset.surface === id &&
        d.closest("[data-ply-stack]") === host.closest("[data-ply-stack]"),
    );
    if (!pane || history.some((h) => h.pane === pane)) return;
    const prev = active();
    if (prev) {
      prev.scroll = (
        prev.pane.querySelector(".ply-dialog-body") ?? prev.pane
      ).scrollTop;
      hide(prev.pane);
    }
    history.push({ pane, from, scroll: 0 });
    show(pane);
    changed();
  }
  host.addEventListener(
    "click",
    (e) => {
      const button = (e.target as Element).closest<HTMLElement>(
        "[data-push],[data-back]",
      );
      if (
        !button ||
        button.closest("[data-ply-stack]") !== host.closest("[data-ply-stack]")
      )
        return;
      if (button.dataset.push) push(button.dataset.push, button);
      else back();
    },
    opts,
  );
  host.addEventListener(
    "close",
    (e) => {
      const top = active();
      if (top && top.pane === e.target && !top.pane.open) back();
    },
    { ...opts, capture: true },
  );
  const clean = Array.from(
    host.querySelectorAll<HTMLDialogElement>("dialog[data-surface]"),
    (d) =>
      bindScrim(d, () => {
        if (d === active()?.pane) back();
      }),
  );
  return () => {
    life.abort();
    clean.forEach((f) => f());
    const pane = active()?.pane;
    if (pane?.open) hide(pane);
    history.length = 0;
  };
}
