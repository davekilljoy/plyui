import { measureLayout, animateLayout } from "./reflow.js";
import { motionAllowed } from "./core.js";
export type FormStatus = {
  dirty: boolean;
  pending: boolean;
  error: string;
  field?: string;
};
export type SaveForm = (
  data: FormData,
  signal: AbortSignal,
  form: HTMLFormElement,
) =>
  | void
  | string
  | { field: string; message: string }
  | Promise<void | string | { field: string; message: string }>;
export const cleanForm: FormStatus = {
  dirty: false,
  pending: false,
  error: "",
};
/** Uncontrolled native fields. Each binding owns one cancellable submission. */
export function bindForm(
  form: HTMLFormElement,
  save: SaveForm,
  change: (s: FormStatus) => void,
  saved?: () => void,
) {
  const snapshot = () =>
    JSON.stringify(
      Array.from(new FormData(form), ([k, v]) => [
        k,
        typeof v === "string" ? v : [v.name, v.size, v.lastModified],
      ]),
    );
  let baseline = snapshot(),
    job: AbortController | undefined,
    invalid: HTMLElement | null = null,
    previous: string | null = null;
  function clearError() {
    if (invalid) {
      if (previous === null) invalid.removeAttribute("aria-invalid");
      else invalid.setAttribute("aria-invalid", previous);
      invalid = null;
    }
  }
  function status(error = "", field?: string) {
    change({ dirty: snapshot() !== baseline, pending: !!job, error, field });
  }
  function edit() {
    clearError();
    status();
  }
  function cancel() {
    job?.abort();
    job = undefined;
    clearError();
  }
  function reset() {
    cancel();
    form.reset();
    baseline = snapshot();
    status();
  }
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (job || !form.reportValidity()) return;
    clearError();
    const active = new AbortController();
    job = active;
    const sent = snapshot(),
      data = new FormData(form);
    status();
    let result;
    try {
      result = await save(data, active.signal, form);
    } catch (err) {
      result =
        err instanceof Error && err.message
          ? err.message
          : "Could not save. Try again.";
    }
    if (active.signal.aborted) return;
    job = undefined;
    if (result) {
      const field = typeof result === "string" ? undefined : result.field;
      const el = field ? form.elements.namedItem(field) : null;
      if (el instanceof HTMLElement) {
        invalid = el;
        previous = el.getAttribute("aria-invalid");
        el.setAttribute("aria-invalid", "true");
        el.focus();
      }
      status(typeof result === "string" ? result : result.message, field);
      return;
    }
    baseline = sent;
    status();
    if (snapshot() === sent) saved?.();
  }
  form.addEventListener("input", edit);
  form.addEventListener("change", edit);
  form.addEventListener("submit", submit);
  return {
    reset,
    dispose() {
      cancel();
      form.removeEventListener("input", edit);
      form.removeEventListener("change", edit);
      form.removeEventListener("submit", submit);
    },
  };
}
export function pagerState(index: number, count: number, loop = false) {
  const clamp = (v: number) => Math.max(0, Math.min(v, count - 1));
  const current = clamp(index);
  function next(delta: number) {
    return loop && count > 0
      ? (((current + delta) % count) + count) % count
      : clamp(current + delta);
  }
  return {
    current,
    count,
    next,
    canBack: next(-1) !== current,
    canNext: next(1) !== current,
  };
}
export type ShortcutMap = Record<string, (event: KeyboardEvent) => void>;
const editable =
  "input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=slider],[role=tab],[role=radio],[role=combobox],[role=menuitem]";
export function shortcuts(root: Document | HTMLElement, actions: ShortcutMap) {
  function key(event: Event) {
    if (
      !(event instanceof KeyboardEvent) ||
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(editable)) return;
    const active = target.closest("dialog[open]");
    if (
      active &&
      (!(root instanceof HTMLElement) ||
        root.closest("dialog[open]") !== active)
    )
      return;
    if (!active && document.querySelector("dialog[open]")) return;
    const name = [
      event.ctrlKey || event.metaKey ? "mod" : "",
      event.altKey ? "alt" : "",
      event.shiftKey ? "shift" : "",
      event.key,
    ]
      .filter(Boolean)
      .join("+")
      .toLowerCase();
    const match = Object.keys(actions).find((k) => k.toLowerCase() === name);
    if (match) {
      event.preventDefault();
      actions[match](event);
    }
  }
  root.addEventListener("keydown", key);
  return () => root.removeEventListener("keydown", key);
}
export function swipeNavigation(
  root: HTMLElement,
  move: (delta: number) => void,
  threshold = 48,
) {
  let start: Touch | undefined;
  function begin(e: TouchEvent) {
    start =
      e.touches.length === 1 &&
      !(e.target as Element).closest(editable + ",button,a,[data-no-swipe]")
        ? e.touches[0]
        : undefined;
  }
  function cancel() {
    start = undefined;
  }
  function end(e: TouchEvent) {
    const a = start,
      b = e.changedTouches[0];
    cancel();
    if (!a || !b || a.identifier !== b.identifier || e.defaultPrevented) return;
    const dx = b.clientX - a.clientX,
      dy = b.clientY - a.clientY;
    if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.5)
      move(
        (dx < 0 ? 1 : -1) *
          (getComputedStyle(root).direction === "rtl" ? -1 : 1),
      );
  }
  root.addEventListener("touchstart", begin, { passive: true });
  root.addEventListener("touchcancel", cancel);
  root.addEventListener("touchend", end);
  return () => {
    root.removeEventListener("touchstart", begin);
    root.removeEventListener("touchcancel", cancel);
    root.removeEventListener("touchend", end);
  };
}
/** Take a snapshot of neighbors before a synchronous mutation. Never steal an intentional focus change. */
export function collectionFocus(
  node: HTMLElement,
  root: ParentNode,
  selector: string,
  fallback?: () => HTMLElement | null,
) {
  const peers = Array.from(root.querySelectorAll<HTMLElement>(selector)),
    i = peers.indexOf(node);
  const candidates = [
    ...peers.slice(i + 1),
    ...peers.slice(0, Math.max(0, i)).reverse(),
  ];
  return () =>
    requestAnimationFrame(() => {
      if (
        document.activeElement !== document.body ||
        (node.isConnected &&
          node.getClientRects().length &&
          !node.closest("[hidden]"))
      )
        return;
      const canFocus = (el: HTMLElement) =>
        el.isConnected &&
        el.getClientRects().length &&
        !el.closest("[inert],[hidden],:disabled") &&
        getComputedStyle(el).visibility !== "hidden";
      const next =
        candidates.find(canFocus) ??
        Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
          canFocus,
        ) ??
        fallback?.();
      next?.focus();
    });
}
export function followLatest(
  log: HTMLElement,
  change: (away: boolean, unread: boolean) => void,
  threshold = 24,
) {
  let pinned = true,
    unread = false,
    frame = 0;
  function scroll() {
    pinned = log.scrollHeight - log.scrollTop - log.clientHeight <= threshold;
    if (pinned) unread = false;
    change(!pinned, unread);
  }
  function jump() {
    pinned = true;
    log.scrollTop = log.scrollHeight;
    unread = false;
    change(false, false);
  }
  function update() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (pinned) jump();
      else scroll();
    });
  }
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
  function observe() {
    resize?.disconnect();
    resize?.observe(log);
    for (const child of log.children) resize?.observe(child);
  }
  const changes = new MutationObserver((records) => {
    if (!pinned) unread = true;
    if (records.some((r) => r.target === log)) observe();
    update();
  });
  changes.observe(log, { subtree: true, childList: true, characterData: true });
  observe();
  log.addEventListener("scroll", scroll, { passive: true });
  jump();
  return {
    jump,
    dispose() {
      cancelAnimationFrame(frame);
      changes.disconnect();
      resize?.disconnect();
      log.removeEventListener("scroll", scroll);
    },
  };
}
export type TransitionPreset =
  | "replace"
  | "forward"
  | "back"
  | "crossfade"
  | "expand"
  | "reflow"
  | "shared"
  | "success"
  | "remove";
export function contentTransition(
  el: HTMLElement,
  preset: TransitionPreset = "replace",
  from?: DOMRect,
) {
  if (!motionAllowed(el) || el.closest("[data-ply-navigating]")) return;
  const dest = el.getBoundingClientRect(),
    dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
  const shift =
    from && dest.width && dest.height
      ? "translate(" +
        (from.left - dest.left) +
        "px," +
        (from.top - dest.top) +
        "px)"
      : "none";
  const scale =
    from && dest.width && dest.height
      ? " scale(" +
        from.width / dest.width +
        "," +
        from.height / dest.height +
        ")"
      : "";
  const first: Keyframe = {
    replace: { opacity: 0.2, transform: "translateY(4px)" },
    forward: { opacity: 0.15, transform: "translateX(" + dir * 16 + "px)" },
    back: { opacity: 0.15, transform: "translateX(" + -dir * 16 + "px)" },
    crossfade: { opacity: 0 },
    expand: {
      height: (from?.height ?? 0) + "px",
      opacity: 0.3,
      overflow: "clip",
    },
    shared: { transform: shift + scale, transformOrigin: "0 0" },
    reflow: { transform: shift },
    success: { opacity: 0.25, transform: "scale(.97)" },
    remove: { opacity: 0, transform: "scale(.98) translateY(-3px)" },
  }[preset];
  const last: Keyframe =
    preset === "expand"
      ? { height: dest.height + "px", opacity: 1, overflow: "clip" }
      : {
          opacity: 1,
          transform: "none",
          transformOrigin: preset === "shared" ? "0 0" : "center",
        };
  return el.animate(preset === "remove" ? [last, first] : [first, last], {
    duration: preset === "remove" ? 145 : 215,
    easing: "cubic-bezier(.2,.75,.2,1)",
  });
}
/** Snapshot only noninteractive content. Retain the real controls and focus throughout. */
export function captureTransition(el: HTMLElement, preset: TransitionPreset) {
  if (!motionAllowed(el) || el.closest("[data-ply-navigating]")) return null;
  const keyed =
    preset === "shared" || preset === "reflow" ? measureLayout(el) : undefined;
  const bounds = el.getBoundingClientRect();
  let ghost: HTMLElement | undefined;
  if (
    ["forward", "back", "crossfade", "remove"].includes(preset) &&
    !el.querySelector(
      "button,a,dialog,iframe,video,audio,input,textarea,select,form,canvas,[contenteditable],[tabindex]",
    )
  ) {
    ghost = el.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.setAttribute("aria-hidden", "true");
    ghost.dataset.plyExiting = "";
    for (const child of [ghost, ...ghost.querySelectorAll("*")])
      for (const attr of child.getAttributeNames())
        if (
          attr === "id" ||
          attr === "name" ||
          (attr.startsWith("data-ply-") && attr !== "data-ply-exiting")
        )
          child.removeAttribute(attr);
    Object.assign(ghost.style, {
      position: "absolute",
      margin: "0",
      top: el.offsetTop + "px",
      left: el.offsetLeft + "px",
      width: el.offsetWidth + "px",
      height: el.offsetHeight + "px",
    });
  }
  return { preset, bounds, ghost, keyed };
}
export function playTransition(
  el: HTMLElement,
  snapshot: ReturnType<typeof captureTransition>,
) {
  if (!snapshot || !motionAllowed(el) || el.closest("[data-ply-navigating]"))
    return;
  const { preset, bounds, ghost, keyed } = snapshot,
    running = new Set<Animation>();
  if (keyed?.size) animateLayout(el, keyed, running);
  else {
    const a = contentTransition(
      el,
      preset === "remove" ? "replace" : preset,
      bounds,
    );
    if (a) running.add(a);
  }
  if (ghost && el.parentNode) {
    el.after(ghost);
    const direction =
      (preset === "forward" ? -1 : preset === "back" ? 1 : 0) *
      (getComputedStyle(el).direction === "rtl" ? -1 : 1);
    const out = ghost.animate(
      [
        { opacity: 1 },
        {
          opacity: 0,
          transform:
            preset === "remove"
              ? "scale(.97)"
              : "translateX(" + 10 * direction + "px)",
        },
      ],
      { duration: 145, easing: "ease-out" },
    );
    running.add(out);
    out.onfinish = out.oncancel = () => {
      ghost.remove();
      running.delete(out);
    };
  }
  return () => {
    running.forEach((a) => a.cancel());
    ghost?.remove();
  };
}
export function versionHistory<T>(limit = 10) {
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("Expected a positive history limit");
  let versions: readonly T[] = [];
  const listeners = new Set<() => void>();
  function update(next: T[]) {
    versions = next.slice(-limit);
    listeners.forEach((fn) => fn());
  }
  return {
    current: () => versions,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    push(value: T) {
      update([...versions, value]);
    },
    restore(index = versions.length - 1) {
      if (!Number.isInteger(index) || index < 0 || index >= versions.length)
        return;
      const value = versions[index];
      update(versions.slice(0, index));
      return value;
    },
    clear() {
      update([]);
    },
  };
}
