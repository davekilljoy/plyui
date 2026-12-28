export type Size = { width: number; height: number; aspect: number };

export function observeBox(el: HTMLElement, set: (size: Size) => void) {
  const measure = () => {
    const width = el.clientWidth,
      height = el.clientHeight;
    set({ width, height, aspect: width / Math.max(1, height) });
  };
  measure();
  const ro =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
  ro?.observe(el);
  window.addEventListener("resize", measure);
  return () => {
    ro?.disconnect();
    window.removeEventListener("resize", measure);
  };
}
export function bindViewport(el: HTMLElement, embedded = false) {
  const vv = window.visualViewport;
  if (embedded || !vv) return;
  let frame = 0;
  function update() {
    frame = 0;
    // Leave pinch zoom to the browser.
    if (!vv || vv.scale !== 1) return;
    el.style.setProperty("--ply-visible-height", vv.height + "px");
    el.style.setProperty("--ply-visible-top", vv.offsetTop + "px");
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  update();
  vv.addEventListener("resize", schedule);
  vv.addEventListener("scroll", schedule);
  return () => {
    cancelAnimationFrame(frame);
    vv.removeEventListener("resize", schedule);
    vv.removeEventListener("scroll", schedule);
    el.style.removeProperty("--ply-visible-height");
    el.style.removeProperty("--ply-visible-top");
  };
}
export type LayoutRule = {
  name: string;
  minWidth?: number;
  minHeight?: number;
  minAspect?: number;
  maxAspect?: number;
};
export function chooseLayout(space: Size, rules: readonly LayoutRule[]) {
  return (
    rules.find(
      (r) =>
        space.width >= (r.minWidth ?? 0) &&
        space.height >= (r.minHeight ?? 0) &&
        space.aspect >= (r.minAspect ?? 0) &&
        space.aspect <= (r.maxAspect ?? Infinity),
    )?.name ?? "default"
  );
}
/** Try every column count and keep the largest uniform, uncropped tile. */
export function fitGrid(
  width: number,
  height: number,
  count: number,
  ratio: number,
  gap: number,
) {
  if (
    !Number.isFinite(count) ||
    count < 1 ||
    !Number.isFinite(ratio) ||
    ratio <= 0
  )
    return { columns: 1, rows: 1, width: 0, height: 0, gap: 0 };
  count = Math.floor(count);
  gap = Math.max(
    0,
    Math.min(gap, Math.min(width, height) / Math.ceil(Math.sqrt(count)) / 2),
  );
  let best = 0,
    columns = 1;
  for (let c = 1; c <= count; c++) {
    const rows = Math.ceil(count / c);
    const w = Math.min(
      (width - gap * (c - 1)) / c,
      ((height - gap * (rows - 1)) / rows) * ratio,
    );
    if (w > best) {
      columns = c;
      best = w;
    }
  }
  return {
    columns,
    rows: Math.ceil(count / columns),
    width: Math.floor(best * 64) / 64,
    height: Math.floor((best / ratio) * 64) / 64,
    gap,
  };
}

export function sample(img: HTMLImageElement) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 20;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, 20, 20);
    const bytes = ctx.getImageData(0, 0, 20, 20).data,
      sum = [0, 0, 0];
    let total = 0;
    for (let i = 0; i < bytes.length; i += 4) {
      const [r, g, b, a] = bytes.subarray(i, i + 4);
      const weight =
        (a / 255) * Math.pow((Math.max(r, g, b) - Math.min(r, g, b)) / 255, 2);
      for (let j = 0; j < 3; j++) sum[j] += bytes[i + j] * weight;
      total += weight;
    }
    if (total > 0)
      return "rgb(" + sum.map((v) => Math.round(v / total)).join(",") + ")";
  } catch {
    /* A cross-origin image can still render with the fallback color. */
  }
}
export function bindScrollEdges(
  el: HTMLElement,
  axis: "horizontal" | "vertical",
  ramp: number,
  container?: HTMLElement | null,
) {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const root = container ?? el;
  const horizontal = axis === "horizontal";
  let frame = 0;
  const measure = () => {
    frame = 0;
    const max = horizontal
      ? el.scrollWidth - el.clientWidth
      : el.scrollHeight - el.clientHeight;
    const raw = horizontal ? Math.abs(el.scrollLeft) : el.scrollTop;
    const distance = raw < 0.5 ? 0 : raw >= max - 0.5 ? max : raw;
    const fraction = max > 0 ? distance / max : 0;
    const strength = (n: number) => clamp(n / Math.max(1, ramp));
    root.style.setProperty("--ply-scroll-start", String(strength(distance)));
    root.style.setProperty(
      "--ply-scroll-end",
      String(strength(max - distance)),
    );
    root.style.setProperty("--ply-scroll-progress", String(fraction));
    const overflow = max > 0 ? "true" : "false";
    if (root.dataset.overflow !== overflow) root.dataset.overflow = overflow;
    if (container) {
      if (el.tabIndex !== (max > 0 ? 0 : -1)) el.tabIndex = max > 0 ? 0 : -1;
      for (const bar of root.querySelectorAll(":scope > .ply-scroll-progress"))
        bar.setAttribute("aria-valuenow", String(Math.round(fraction * 100)));
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(measure);
  };
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
  const observe = () => {
    resize?.disconnect();
    resize?.observe(el);
    for (const child of el.children) resize?.observe(child);
  };
  const changes = new MutationObserver((records) => {
    if (records.some((r) => r.target === el && r.type === "childList"))
      observe();
    schedule();
  });
  changes.observe(el, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  // A direction change can reset scrollLeft without a scroll event in Firefox.
  if (horizontal) {
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      changes.observe(parent, { attributeFilter: ["dir"] });
    }
  }
  observe();
  measure();
  el.addEventListener("scroll", schedule, { passive: true });
  el.addEventListener("load", schedule, true);
  window.addEventListener("resize", schedule);
  return () => {
    cancelAnimationFrame(frame);
    resize?.disconnect();
    changes.disconnect();
    el.removeEventListener("scroll", schedule);
    el.removeEventListener("load", schedule, true);
    window.removeEventListener("resize", schedule);
  };
}
export function runSearch<T>(
  q: string,
  debounce: number,
  search: (q: string, signal: AbortSignal) => Promise<readonly T[]>,
  show: (result: {
    query: string;
    items: readonly T[];
    failed?: boolean;
  }) => void,
) {
  const request = new AbortController();
  const timer = setTimeout(
    async () => {
      try {
        const items = await search(q, request.signal);
        if (!request.signal.aborted) show({ query: q, items });
      } catch {
        if (!request.signal.aborted)
          show({ query: q, items: [], failed: true });
      }
    },
    Math.max(0, debounce),
  );
  return () => {
    clearTimeout(timer);
    request.abort();
  };
}

export type GridOptions = {
  ratio?: number;
  gap?: number;
  preference?: "uniform" | "balanced" | "fill" | "featured";
  /** Lower bound for secondary tiles. Uniform can shrink further to avoid clipping. */
  minTileWidth?: number;
  maxTileWidth?: number;
};
type Tile = { x: number; y: number; width: number; height: number };
export function planGrid(
  width: number,
  height: number,
  n: number,
  options: GridOptions = {},
) {
  const ratio = options.ratio ?? 2 / 3;
  const max = options.maxTileWidth ?? Infinity;
  if (
    ![width, height, n, ratio].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0 ||
    ratio <= 0 ||
    !Number.isInteger(n) ||
    n <= 0 ||
    !(max > 0)
  )
    return { tiles: [] as Tile[], columns: 0, mode: "empty", coverage: 0 };
  const fit = fitGrid(
    width,
    height,
    n,
    ratio,
    Number.isFinite(options.gap) ? options.gap! : 12,
  );
  const { columns, rows, gap } = fit;
  const w = Math.min(max, fit.width),
    h = w / ratio;
  const preference = options.preference ?? "uniform";
  const tiles = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / columns),
      cols =
        preference === "uniform"
          ? columns
          : Math.min(columns, n - row * columns);
    return {
      x: (width - cols * w - (cols - 1) * gap) / 2 + (i % columns) * (w + gap),
      y: (height - rows * h - (rows - 1) * gap) / 2 + row * (h + gap),
      width: w,
      height: h,
    };
  });
  let best = {
    tiles,
    columns,
    mode: "uniform",
    coverage: (n * w * h) / (width * height),
  };
  // Consider a leading group of full-height tiles next to a complete smaller grid.
  // A fill layout must earn the change in emphasis. Never reorder the DOM.
  if (n < 3 || n > 24 || !(preference === "fill" || preference === "featured"))
    return best;
  for (let lead = 1; lead <= (preference === "featured" ? 1 : n - 2); lead++) {
    for (let depth = 2; depth <= Math.min(4, n - lead); depth++) {
      const across = (n - lead) / depth;
      if (!Number.isInteger(across)) continue;
      const big = Math.min(
        max,
        height * ratio,
        (width -
          gap * (lead + across - 1) +
          (across * gap * ratio * (depth - 1)) / depth) /
          (lead + across / depth),
      );
      const small = (big - gap * ratio * (depth - 1)) / depth;
      if (
        small < Math.max(options.minTileWidth ?? 64, w * 0.48) ||
        big < w * 1.05
      )
        continue;
      const coverage =
        (lead * big * big + (n - lead) * small * small) /
        (ratio * width * height);
      if (
        preference === "featured"
          ? coverage <
            (best.mode === "uniform" ? best.coverage * 0.72 : best.coverage)
          : coverage < best.coverage + (best.mode === "uniform" ? 0.04 : 0)
      )
        continue;
      const x = (width - lead * (big + gap) - across * (small + gap) + gap) / 2,
        y = (height - big / ratio) / 2;
      best = {
        mode: preference,
        columns: lead + across,
        coverage,
        tiles: Array.from({ length: n }, (_, i) =>
          i < lead
            ? { x: x + i * (big + gap), y, width: big, height: big / ratio }
            : {
                x:
                  x +
                  lead * (big + gap) +
                  ((i - lead) % across) * (small + gap),
                y: y + Math.floor((i - lead) / across) * (small / ratio + gap),
                width: small,
                height: small / ratio,
              },
        ),
      };
    }
  }
  return best;
}
export function bindGrid(
  root: HTMLElement,
  options: GridOptions & { count?: number } = {},
) {
  const managed = new Set<HTMLElement>();
  function reset(el: HTMLElement) {
    for (const p of ["x", "y", "width", "height"])
      el.style.removeProperty("--ply-tile-" + p);
    delete el.dataset.plyClipped;
    managed.delete(el);
  }
  function measure() {
    const children = Array.from(root.children).filter(
      (e): e is HTMLElement => e instanceof HTMLElement && !e.hidden,
    );
    for (const old of managed) if (!children.includes(old)) reset(old);
    const n = Math.max(
      0,
      Math.min(children.length, Math.floor(options.count ?? children.length)),
    );
    const width = root.clientWidth,
      height = root.clientHeight;
    const plan = planGrid(width, height, n, options);
    root.dataset.columns = String(plan.columns);
    root.dataset.arrangement = plan.mode;
    root.style.setProperty("--ply-fit-ratio", String(options.ratio ?? 2 / 3));
    children.forEach((el, i) => {
      const tile = plan.tiles[i];
      managed.add(el);
      el.toggleAttribute("data-ply-clipped", i >= n);
      if (tile)
        for (const [key, v] of Object.entries(tile))
          el.style.setProperty(
            "--ply-tile-" + key,
            (100 * v) / (key === "x" || key === "width" ? width : height) + "%",
          );
    });
  }
  const stop = observeBox(root, measure);
  const mutations = new MutationObserver(measure);
  mutations.observe(root, {
    childList: true,
    subtree: true,
    attributeFilter: ["hidden"],
  });
  return () => {
    stop();
    mutations.disconnect();
    managed.forEach(reset);
    delete root.dataset.columns;
    delete root.dataset.arrangement;
    root.style.removeProperty("--ply-fit-ratio");
  };
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const initials = [
    words[0],
    ...(words.length > 1 ? [words[words.length - 1]] : []),
  ]
    .map((w) => Array.from(w)[0])
    .join("")
    .toUpperCase();
  return initials;
}
