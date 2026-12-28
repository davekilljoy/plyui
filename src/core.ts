import { flourish, stopEffects, type Flourish } from "./effects.js";
export * from "./effects.js";
export function motionAllowed(el: Element) {
  return (
    typeof el.animate === "function" &&
    !el.closest('[data-motion="off"]') &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
export function core(root: ParentNode = document) {
  const life = new AbortController(),
    { signal } = life;
  const cleanups: (() => void)[] = [];
  for (const button of root.querySelectorAll<HTMLElement>("[data-ply-fx]")) {
    button.addEventListener(
      "click",
      (e) => {
        const box = button.getBoundingClientRect();
        if (button.getAttribute("aria-disabled") === "true") return;
        flourish(
          button,
          button.dataset.plyFx as Flourish,
          e.detail ? (e.clientX - box.left) / box.width : 0.5,
          e.detail ? (e.clientY - box.top) / box.height : 0.5,
        );
      },
      { signal },
    );
    cleanups.push(() => stopEffects(button));
  }
  for (const row of root.querySelectorAll<HTMLDetailsElement>(
    "details.ply-details",
  ))
    cleanups.push(disclosure(row));
  for (const input of root.querySelectorAll<HTMLInputElement>(
    "input.ply-range",
  )) {
    const sync = () => {
      const min = Number(input.min || 0),
        max = Number(input.max || 100);
      input.style.setProperty(
        "--ply-fill",
        (max > min ? ((input.valueAsNumber - min) * 100) / (max - min) : 0) +
          "%",
      );
    };
    sync();
    input.addEventListener("input", sync, { signal });
    input.addEventListener("change", sync, { signal });
    input.form?.addEventListener("reset", () => queueMicrotask(sync), {
      signal,
    });
  }
  for (const group of root.querySelectorAll<HTMLElement>(
    ".ply-segments,.ply-tabs",
  )) {
    const tabs = [
      ...group.querySelectorAll<HTMLButtonElement>(":scope > [role=tab]"),
    ];
    const line = document.createElement("span");
    line.className = "ply-indicator";
    line.setAttribute("aria-hidden", "true");
    group.prepend(line);
    const update = () => {
      const active =
        group.querySelector<HTMLElement>("[role=tab][aria-selected=true]") ??
        group
          .querySelector<HTMLInputElement>("input:checked")
          ?.closest("label");
      line.hidden = !active;
      if (!active) return;
      placeIndicator(line, active);
    };
    const select = (next: HTMLButtonElement) => {
      for (const tab of tabs) {
        tab.tabIndex = tab === next ? 0 : -1;
        tab.setAttribute("aria-selected", String(tab === next));
        const panel = tab.ownerDocument.getElementById(
          tab.getAttribute("aria-controls") || "",
        );
        if (panel) panel.hidden = tab !== next;
      }
      update();
    };
    for (const tab of tabs) {
      tab.addEventListener("click", () => select(tab), { signal });
      tab.addEventListener(
        "keydown",
        (e) => {
          const available = tabs.filter((t) => !t.disabled);
          const n = available.length,
            i = available.indexOf(tab);
          const dir = getComputedStyle(group).direction === "rtl" ? -1 : 1;
          const vertical =
            group.getAttribute("aria-orientation") === "vertical";
          const to: Record<string, number> = vertical
            ? {
                ArrowUp: (i - 1 + n) % n,
                ArrowDown: (i + 1) % n,
                Home: 0,
                End: n - 1,
              }
            : {
                ArrowLeft: (i - dir + n) % n,
                ArrowRight: (i + dir + n) % n,
                Home: 0,
                End: n - 1,
              };
          if (!Object.hasOwn(to, e.key)) return;
          e.preventDefault();
          const next = available[to[e.key]];
          if (next) {
            select(next);
            next.focus();
          }
        },
        { signal },
      );
    }
    const initial =
      tabs.find(
        (t) => t.getAttribute("aria-selected") === "true" && !t.disabled,
      ) ?? tabs.find((t) => !t.disabled);
    if (initial) select(initial);
    group.addEventListener("change", update, { signal });
    group
      .closest("form")
      ?.addEventListener("reset", () => queueMicrotask(update), { signal });
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(update)
        : { observe: () => {}, disconnect: () => {} };
    window.addEventListener("resize", update, { signal });
    observer.observe(group);
    for (const child of group.querySelectorAll("button,label"))
      observer.observe(child);
    update();
    group.dataset.ready = "";
    cleanups.push(() => {
      observer.disconnect();
      line.remove();
      delete group.dataset.ready;
    });
  }
  return () => {
    life.abort();
    for (const fn of cleanups) fn();
  };
}

/** Measure from the current painted height, including an interrupted transition.
 * Leave the native details element unconstrained once the movement ends. */
export function disclosure(row: HTMLDetailsElement) {
  const summary = row.querySelector(":scope > summary");
  if (!summary) return () => {};
  let running: Animation | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const settle = (open: boolean) => {
    running?.cancel();
    running = undefined;
    row.open = open;
    delete row.dataset.expanding;
  };
  function change(open: boolean) {
    const start = row.getBoundingClientRect().height;
    running?.cancel();
    if (!motionAllowed(row) || !start) {
      settle(open);
      return;
    }
    row.open = true;
    row.dataset.expanding = String(open);
    const css = getComputedStyle(row);
    const closed =
      summary!.getBoundingClientRect().height +
      [
        css.paddingTop,
        css.paddingBottom,
        css.borderTopWidth,
        css.borderBottomWidth,
      ].reduce((n, v) => n + parseFloat(v), 0);
    const end = open ? row.getBoundingClientRect().height : closed;
    if (Math.abs(start - end) < 0.5) {
      settle(open);
      return;
    }
    const transition = row.animate(
      [{ height: start + "px" }, { height: end + "px" }],
      {
        duration: open ? 245 : 190,
        easing: open
          ? "cubic-bezier(.2,.7,.16,1)"
          : "cubic-bezier(.34,0,.18,1)",
      },
    );
    running = transition;
    transition.onfinish = () => {
      if (running === transition) settle(open);
    };
  }
  const collapse = () => {
    if (row.open && row.dataset.expanding !== "false") change(false);
  };
  const activate = (e: Event) => {
    if (
      e.defaultPrevented ||
      (e.target instanceof Element &&
        e.target.closest("a,button,input,select,textarea"))
    )
      return;
    e.preventDefault();
    const open = running ? row.dataset.expanding === "false" : !row.open;
    const parent = row.parentElement;
    if (open && parent?.hasAttribute("data-ply-single")) {
      for (const peer of parent.querySelectorAll(":scope > details[open]"))
        if (peer !== row) peer.dispatchEvent(new Event("ply-collapse"));
    }
    change(open);
  };
  const finish = () => {
    if (running) settle(row.dataset.expanding === "true");
  };
  summary.addEventListener("click", activate);
  row.addEventListener("ply-collapse", collapse);
  reduced.addEventListener?.("change", finish);
  return () => {
    finish();
    summary.removeEventListener("click", activate);
    row.removeEventListener("ply-collapse", collapse);
    reduced.removeEventListener?.("change", finish);
  };
}

export function placeIndicator(line: HTMLElement, active: HTMLElement) {
  const vertical =
    line.parentElement?.getAttribute("aria-orientation") === "vertical";
  line.style.width = vertical ? "100%" : active.offsetWidth + "px";
  if (vertical) line.style.height = active.offsetHeight + "px";
  else line.style.removeProperty("height");
  line.style.transform =
    "translate(" +
    active.offsetLeft +
    "px," +
    (vertical ? active.offsetTop : 0) +
    "px)";
}

/** Interpolate a changing display while exposing only the final value to AT. */
export function numberDisplay(
  host: HTMLElement,
  initial: number,
  format: (value: number) => string = (n) => Math.round(n).toLocaleString(),
) {
  const visual = document.createElement("span"),
    text = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  text.className = "ply-sr";
  host.replaceChildren(visual, text);
  let current = initial,
    id = 0;
  text.textContent = visual.textContent = format(current);
  function update(target: number) {
    if (!Number.isFinite(target))
      throw new RangeError("Expected a finite number");
    cancelAnimationFrame(id);
    text.textContent = format(target);
    const from = current,
      start = performance.now();
    function tick(now: number) {
      const t =
        motionAllowed(host) && host.isConnected
          ? Math.min(1, Math.max(0, (now - start) / 310))
          : 1;
      current = t === 1 ? target : from + (target - from) * (1 - (1 - t) ** 3);
      visual.textContent = format(current);
      if (t < 1) id = requestAnimationFrame(tick);
    }
    tick(start);
  }
  return {
    update,
    destroy() {
      cancelAnimationFrame(id);
      host.textContent = text.textContent;
    },
  };
}

/** Failure is a recoverable state. The action owns its network or storage policy. */
export function asyncAction(
  button: HTMLButtonElement,
  task: (signal: AbortSignal) => Promise<void>,
  labels = { busy: "Saving", success: "Saved", retry: "Retry" },
) {
  const life = new AbortController(),
    original = button.textContent ?? "";
  let timer = 0,
    busy = false;
  const set = (state: string, label: string) => {
    if (state === "idle") button.style.removeProperty("--ply-action-width");
    button.dataset.phase = state;
    button.setAttribute("aria-busy", String(state === "pending"));
    button.setAttribute("aria-disabled", String(busy));
    const span = document.createElement("span");
    span.textContent = label;
    button.replaceChildren(span);
  };
  async function handle() {
    if (busy || button.disabled) return;
    busy = true;
    clearTimeout(timer);
    if (button.offsetWidth)
      button.style.setProperty("--ply-action-width", button.offsetWidth + "px");
    set("pending", labels.busy);
    try {
      await task(life.signal);
      if (life.signal.aborted) return;
      set("success", labels.success);
      flourish(button, "glint");
      timer = window.setTimeout(() => {
        busy = false;
        set("idle", original);
      }, 1500);
    } catch {
      if (life.signal.aborted) return;
      busy = false;
      set("error", labels.retry);
    }
  }
  button.addEventListener("click", handle, { signal: life.signal });
  return () => {
    life.abort();
    clearTimeout(timer);
    button.textContent = original;
    button.style.removeProperty("--ply-action-width");
    delete button.dataset.phase;
    button.removeAttribute("aria-busy");
    button.removeAttribute("aria-disabled");
  };
}
export function compare(host: HTMLElement) {
  const slider = host.querySelector<HTMLInputElement>("input[type=range]")!;
  const sync = () => {
    host.style.setProperty("--split", slider.value + "%");
    slider.setAttribute(
      "aria-valuetext",
      slider.value + "% before, " + (100 - slider.valueAsNumber) + "% after",
    );
  };
  slider.addEventListener("input", sync);
  sync();
  return () => slider.removeEventListener("input", sync);
}

type PageChange = {
  ready: Promise<void>;
  skipTransition: () => void;
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
};
const navigating = new WeakMap<Document, PageChange>();
/** Optional native full-document transition. Commit must resolve once the new DOM is ready. */
export async function transitionPage(
  scope: HTMLElement,
  commit: () => void | Promise<void>,
  direction: "forward" | "back" | "replace" = "replace",
) {
  const doc = scope.ownerDocument,
    root = doc.documentElement;
  const token = Symbol();
  latestPage.set(doc, token);
  navigating.get(doc)?.skipTransition();
  if (
    typeof doc.startViewTransition !== "function" ||
    !motionAllowed(scope) ||
    doc.visibilityState === "hidden"
  ) {
    await commit();
    return;
  }
  const rtl = getComputedStyle(scope).direction === "rtl";
  const kind =
    direction === "replace"
      ? direction
      : (direction === "back") !== rtl
        ? "back"
        : "forward";
  root.dataset.plyNavigating = kind;
  let change: PageChange;
  try {
    change = doc.startViewTransition(async () => {
      if (latestPage.get(doc) === token) await commit();
    });
  } catch {
    delete root.dataset.plyNavigating;
    await commit();
    return;
  }
  navigating.set(doc, change);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const skip = () => change.skipTransition();
  reduced.addEventListener("change", skip);
  const cleanup = () => {
    reduced.removeEventListener("change", skip);
    if (navigating.get(doc) === change) {
      delete root.dataset.plyNavigating;
      navigating.delete(doc);
    }
  };
  change.ready.catch(() => {});
  change.finished.then(cleanup, cleanup);
  await change.updateCallbackDone;
}
const latestPage = new WeakMap<Document, symbol>();
