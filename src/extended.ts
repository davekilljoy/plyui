import { motionAllowed } from "./core.js";

/** Only a complete primary click on the scrim dismisses the top modal. */
export function bindScrim(dialog: HTMLDialogElement, dismiss: () => void) {
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  let start: PointerEvent | undefined,
    ready = false;
  function outside(e: MouseEvent) {
    if (e.target !== dialog || !dialog.open) return false;
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX >= r.right ||
      e.clientY < r.top ||
      e.clientY >= r.bottom
    );
  }
  function reset() {
    start = undefined;
    ready = false;
  }
  dialog.addEventListener(
    "pointerdown",
    (e) => {
      reset();
      if (e.isPrimary && e.button === 0 && outside(e)) start = e;
    },
    opts,
  );
  dialog.addEventListener(
    "pointerup",
    (e) => {
      ready =
        !!start &&
        start.pointerId === e.pointerId &&
        outside(e) &&
        Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) < 10;
      start = undefined;
    },
    opts,
  );
  dialog.addEventListener(
    "click",
    (e) => {
      const close = ready && outside(e);
      reset();
      if (close) {
        e.preventDefault();
        e.stopPropagation();
        dismiss();
      }
    },
    opts,
  );
  dialog.addEventListener("pointercancel", reset, opts);
  dialog.addEventListener("close", reset, opts);
  return () => controller.abort();
}

/** A named dialog with native focus trapping and Escape handling. */
export function extended(root: ParentNode = document) {
  const life = new AbortController(),
    { signal } = life;
  for (const close of root.querySelectorAll<HTMLButtonElement>(
    "[data-ply-dismiss]",
  )) {
    const dialog = close.closest("dialog");
    if (!dialog) continue;
    function dismiss() {
      if (typeof dialog!.close === "function") dialog!.close("");
      else {
        dialog!.removeAttribute("open");
        dialog!.dispatchEvent(new Event("close"));
      }
    }
    const dispose = bindScrim(dialog, dismiss);
    signal.addEventListener("abort", dispose, { once: true });
    close.addEventListener("click", dismiss, { signal });
  }
  for (const button of root.querySelectorAll<HTMLButtonElement>(
    "[data-ply-open]",
  )) {
    button.addEventListener(
      "click",
      () => {
        const dialog = button.ownerDocument.getElementById(
          button.dataset.plyOpen!,
        );
        if (
          typeof HTMLDialogElement !== "undefined" &&
          dialog instanceof HTMLDialogElement &&
          dialog.showModal
        ) {
          button.focus({ preventScroll: true });
          dialog.showModal();
        } else if (dialog) {
          dialog.setAttribute("open", "");
          dialog.querySelector<HTMLElement>("input,button")?.focus();
          dialog.querySelector("form")?.addEventListener(
            "submit",
            (e) => {
              e.preventDefault();
              dialog.removeAttribute("open");
              button.focus();
            },
            { signal, once: true },
          );
        }
      },
      { signal },
    );
  }
  for (const list of root.querySelectorAll<HTMLElement>(
    ".ply-queue[data-reorder]",
  )) {
    const cleanup = bindReorder(list, (from, to) => {
      const row = list.children[from],
        target = list.children[to];
      if (from < to) target.after(row);
      else target.before(row);
      const status = list.nextElementSibling;
      if (status instanceof HTMLOutputElement)
        status.value = row.textContent + " moved to " + (to + 1);
    });
    signal.addEventListener("abort", cleanup, { once: true });
  }
  // Older embedded web views can show the same content as an inline disclosure.
  if (!("showPopover" in HTMLElement.prototype)) {
    for (const opener of root.querySelectorAll<HTMLButtonElement>(
      "[popovertarget]:not([popovertargetaction])",
    )) {
      const content = opener.ownerDocument.getElementById(
        opener.getAttribute("popovertarget")!,
      );
      if (!content) continue;
      content.hidden = true;
      const setOpen = (open: boolean) => {
        content.hidden = !open;
        opener.setAttribute("aria-expanded", String(open));
        if (!open) opener.focus();
      };
      opener.setAttribute("aria-expanded", "false");
      opener.addEventListener("click", () => setOpen(content.hidden), {
        signal,
      });
      content
        .querySelector("[popovertargetaction=hide]")
        ?.addEventListener("click", () => setOpen(false), { signal });
      content.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape") setOpen(false);
        },
        { signal },
      );
    }
  }
  for (const box of root.querySelectorAll<HTMLElement>(".ply-command")) {
    const input = box.querySelector<HTMLInputElement>("input");
    if (!input) continue;
    const rows = [
      ...box.querySelectorAll<HTMLButtonElement>("button[data-item]"),
    ];
    const empty = box.querySelector<HTMLElement>("[data-empty]");
    function filter() {
      const query = input!.value.toLocaleLowerCase().trim();
      for (const row of rows)
        row.hidden = !(row.textContent + " " + (row.dataset.item ?? ""))
          .toLocaleLowerCase()
          .includes(query);
      if (empty) empty.hidden = rows.some((r) => !r.hidden);
    }
    input.addEventListener("input", filter, { signal });
    box.addEventListener(
      "keydown",
      (e) => {
        if (e.isComposing) return;
        const matches = rows.filter((r) => !r.hidden && !r.disabled);
        if (e.key === "Enter" && e.target === input) {
          e.preventDefault();
          matches[0]?.click();
          return;
        }
        if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
        e.preventDefault();
        const items: HTMLElement[] = [input, ...matches],
          i = items.indexOf(e.target as HTMLElement);
        items[
          (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length
        ]?.focus();
      },
      { signal },
    );
    box.closest("dialog")?.addEventListener(
      "close",
      () => {
        input.value = "";
        filter();
      },
      { signal },
    );
    filter();
  }
  return () => life.abort();
}

/** One chart per host. Values are non-negative, with a shared zero baseline. */
export type Point = { label: string; value: number };
export function bars(
  host: HTMLElement,
  data: readonly Point[],
  format = (n: number) => String(n),
) {
  if (data.some((p) => p.value < 0 || !Number.isFinite(p.value)))
    throw new RangeError("Expected finite non-negative values");
  const max = Math.max(1, ...data.map((p) => p.value));
  const plot = document.createElement("div"),
    readout = document.createElement("output");
  plot.className = "ply-plot";
  const items = data.map((point, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ply-bar";
    b.setAttribute("aria-label", point.label + ", " + format(point.value));
    b.style.setProperty("--height", (100 * point.value) / max + "%");
    const caption = document.createElement("span");
    caption.textContent = point.label;
    b.append(caption);
    b.onclick = () => show(i);
    b.onfocus = () => show(i);
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse") show(i);
    };
    b.onkeydown = (e) => {
      const next: Record<string, number> = {
        Home: 0,
        End: data.length - 1,
        ArrowLeft: i - 1,
        ArrowRight: i + 1,
      };
      if (Object.hasOwn(next, e.key)) {
        e.preventDefault();
        items[next[e.key]]?.focus();
      }
    };
    plot.append(b);
    return b;
  });
  function show(i: number) {
    items.forEach((b, j) => {
      b.tabIndex = i === j ? 0 : -1;
      b.setAttribute("aria-pressed", String(i === j));
    });
    readout.textContent = data[i].label + " · " + format(data[i].value);
  }
  if (data.length) show(data.length - 1);
  else readout.textContent = "No measurements yet";
  host.replaceChildren(readout, plot);
}

/** Supply a dedicated, already-mounted role=status element. */
export function notify(region: HTMLElement, message: string) {
  region.textContent = message;
  if (motionAllowed(region)) {
    region.getAnimations().forEach((a) => a.cancel());
    region.animate(
      [
        { opacity: 0, transform: "translateY(5px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 180, easing: "ease-out" },
    );
  }
}

/** Fade out only the current notification. A newer message cancels the exit. */
export function dismiss(region: HTMLElement) {
  const original = region.textContent;
  if (!motionAllowed(region)) {
    region.textContent = "";
    return;
  }
  const exit = region.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(-4px)" },
    ],
    { duration: 145, easing: "ease-in" },
  );
  exit.onfinish = () => {
    if (region.textContent === original) region.textContent = "";
  };
}
/** Reposition an item by keyboard or pointer controls, keeping the active control focused. */
export function moveItem(item: HTMLElement, by: -1 | 1) {
  const sibling =
    by === 1 ? item.nextElementSibling : item.previousElementSibling;
  if (!(sibling instanceof HTMLElement) || !item.parentElement) return false;
  const active = item.ownerDocument.activeElement;
  const nodes = [item, sibling];
  const start = nodes.map((el) => el.getBoundingClientRect().top);
  if (by === 1) sibling.after(item);
  else sibling.before(item);
  if (active instanceof HTMLElement && item.contains(active))
    active.focus({ preventScroll: true });
  if (motionAllowed(item))
    nodes.forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      const y = start[i] - el.getBoundingClientRect().top;
      el.animate(
        [{ transform: "translateY(" + y + "px)" }, { transform: "none" }],
        { duration: 205, easing: "cubic-bezier(.2,.75,.2,1)" },
      );
    });
  return true;
}
/** Bind a real HTML audio element. The host owns the source and playback lifetime. */
export function player(host: HTMLElement) {
  const audio = host.querySelector("audio")!;
  const toggle = host.querySelector<HTMLButtonElement>("[data-play]")!;
  const range = host.querySelector<HTMLInputElement>("input[type=range]")!;
  const elapsed = host.querySelector<HTMLOutputElement>("[data-elapsed]")!;
  const total = host.querySelector<HTMLOutputElement>("[data-duration]")!;
  const message = host.querySelector<HTMLElement>("[role=status]");
  const life = new AbortController(),
    { signal } = life;
  const clock = (s: number) =>
    Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  function sync() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    range.max = String(duration);
    range.disabled = !duration;
    range.value = String(audio.currentTime);
    range.setAttribute(
      "aria-valuetext",
      clock(audio.currentTime) + " of " + clock(duration),
    );
    range.style.setProperty(
      "--ply-fill",
      (duration ? (audio.currentTime / duration) * 100 : 0) + "%",
    );
    elapsed.textContent = clock(audio.currentTime);
    total.textContent = clock(duration);
    toggle.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
    toggle
      .querySelectorAll<HTMLElement>("[data-state]")
      .forEach(
        (el) =>
          (el.hidden = el.dataset.state !== (audio.paused ? "play" : "pause")),
      );
    if (message)
      message.textContent = audio.error
        ? "Audio unavailable. Check the source."
        : "";
  }
  for (const event of [
    "timeupdate",
    "play",
    "pause",
    "loadedmetadata",
    "durationchange",
    "error",
    "emptied",
  ])
    audio.addEventListener(event, sync, { signal });
  toggle.addEventListener(
    "click",
    async () => {
      if (audio.paused) {
        try {
          await audio.play();
        } catch (e) {
          if (message && !signal.aborted && (e as Error).name !== "AbortError")
            message.textContent = "Playback unavailable. Check the source.";
        }
      } else audio.pause();
    },
    { signal },
  );
  range.addEventListener(
    "input",
    () => {
      audio.currentTime = range.valueAsNumber;
      sync();
    },
    { signal },
  );
  for (const b of host.querySelectorAll<HTMLButtonElement>("[data-skip]")) {
    b.addEventListener(
      "click",
      () => {
        if (Number.isFinite(audio.duration))
          audio.currentTime = Math.max(
            0,
            Math.min(
              audio.duration,
              audio.currentTime + Number(b.dataset.skip),
            ),
          );
      },
      { signal },
    );
  }
  sync();
  return () => life.abort();
}

import { tableRows, tablePage, type Column } from "./collections.js";
export * from "./collections.js";
/** Local, stable sort. The host supplies the accessible name. Call destroy() before replacing the view. */
export function dataTable<Row>(
  host: HTMLElement,
  columns: readonly Column<Row>[],
  initial: readonly Row[],
  pageSize = 10,
) {
  if (!columns.length || !Number.isSafeInteger(pageSize) || pageSize < 1)
    throw new RangeError("Supply columns and a positive page size");
  const wrap = document.createElement("div");
  wrap.className = "ply-data";
  const filter = document.createElement("input");
  filter.className = "ply-input";
  filter.type = "search";
  filter.placeholder = "Search rows";
  filter.setAttribute(
    "aria-label",
    "Search " + (host.getAttribute("aria-label") || "rows"),
  );
  const table = document.createElement("table");
  table.className = "ply-table";
  table.setAttribute(
    "aria-label",
    host.getAttribute("aria-label") || "Results",
  );
  const header = table.createTHead().insertRow(),
    body = table.createTBody();
  const controls = document.createElement("div"),
    count = document.createElement("output");
  controls.className = "ply-toolbar";
  function action(label: string, fn: () => void) {
    const b = document.createElement("button");
    b.className = "ply-btn";
    b.type = "button";
    b.textContent = label;
    b.onclick = fn;
    return b;
  }
  let rows = initial,
    page = 0,
    sort = -1,
    dir = 1;
  const prev = action("Previous", () => {
      page--;
      render();
    }),
    next = action("Next", () => {
      page++;
      render();
    });
  const icon = (path: string) => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", path);
    svg.append(p);
    return svg;
  };
  prev.prepend(icon("M15 5l-7 7 7 7"));
  next.append(icon("M9 5l7 7-7 7"));
  const order = document.createElement("select");
  order.className = "ply-input";
  order.setAttribute("aria-label", "Sort rows");
  order.add(new Option("Original order", "-1"));
  const heads = columns.map(({ name }, i) => {
    const th = document.createElement("th");
    th.scope = "col";
    const b = action(name, () => {
      dir = sort === i ? -dir : 1;
      sort = i;
      page = 0;
      render();
    });
    b.dataset.kind = "quiet";
    const sortIcon = icon("M7 9l5-5 5 5M7 15l5 5 5-5");
    const arrow = icon("M12 20V4M6 10l6-6 6 6");
    const glyph = document.createElement("span");
    glyph.className = "ply-sort-icon";
    glyph.append(sortIcon, arrow);
    b.append(glyph);
    th.append(b);
    header.append(th);
    order.add(new Option(name + " · ascending", i + " asc"));
    order.add(new Option(name + " · descending", i + " desc"));
    return th;
  });
  order.onchange = () => {
    sort = parseInt(order.value);
    dir = order.value.endsWith("desc") ? -1 : 1;
    page = 0;
    render();
  };
  let renderedRows: Row[] = [];
  function render() {
    const q = filter.value.trim();
    const result = tableRows(rows, columns, q, sort, dir);
    heads.forEach((th, i) => {
      if (i === sort)
        th.setAttribute("aria-sort", dir === 1 ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
      th.firstElementChild!.setAttribute(
        "aria-label",
        columns[i].name +
          ", sort " +
          (i === sort && dir === 1 ? "descending" : "ascending"),
      );
    });
    order.value = sort < 0 ? "-1" : sort + (dir === 1 ? " asc" : " desc");
    const n = result.length;
    const bounds = tablePage(n, page, pageSize);
    page = bounds.page;
    const { start, end } = bounds;
    const animate = motionAllowed(host) && body.rows.length > 0;
    const previous = animate
      ? Array.from(body.rows, (r) => r.getBoundingClientRect().top)
      : [];
    const visible = result.slice(start, end);
    body.replaceChildren();
    for (const row of visible) {
      const tr = body.insertRow();
      for (const col of columns) {
        const td = tr.insertCell();
        td.dataset.label = col.name;
        const value = col.value(row);
        const text = col.format?.(row) ?? String(value);
        if (typeof value === "number") td.className = "ply-number";
        if (col.tone) {
          const badge = document.createElement("span");
          badge.className = "ply-badge";
          badge.dataset.tone = col.tone(row);
          badge.textContent = text;
          td.append(badge);
        } else td.textContent = text;
      }
    }
    count.value = n
      ? start + 1 + "–" + end + " of " + n
      : q
        ? "No matches. Try a different search."
        : "No rows yet";
    if (
      (prev.matches(":focus") && page === 0) ||
      (next.matches(":focus") && end === n)
    ) {
      if (page === 0 && end === n) filter.focus();
      else (page === 0 ? next : prev).focus();
    }
    prev.disabled = page === 0;
    next.disabled = end === n;
    if (animate) {
      const positions = Array.from(
        body.rows,
        (r) => r.getBoundingClientRect().top,
      );
      const indices = new Map(renderedRows.map((row, i) => [row, i]));
      visible.forEach((row, i) => {
        const index = indices.get(row);
        const delta = index === undefined ? 5 : previous[index] - positions[i];
        if (Math.abs(delta) < 0.5) return;
        body.rows[i].animate(
          [
            {
              transform: "translateY(" + delta + "px)",
              opacity: index === undefined ? 0.35 : 0.78,
            },
            { transform: "none", opacity: 1 },
          ],
          {
            duration: index === undefined ? 165 : 245,
            easing: "cubic-bezier(.2,.75,.2,1)",
          },
        );
      });
    }
    renderedRows = visible;
  }
  filter.oninput = () => {
    page = 0;
    render();
  };
  const scroll = document.createElement("div");
  scroll.className = "ply-scroll";
  scroll.append(table);
  controls.append(count, prev, next);
  const tools = document.createElement("div");
  tools.className = "ply-data-tools";
  tools.append(
    icon("M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6"),
    filter,
    order,
  );
  wrap.append(tools, scroll, controls);
  host.replaceChildren(wrap);
  render();
  return {
    update(data: readonly Row[]) {
      rows = data;
      render();
    },
    destroy() {
      wrap.remove();
    },
  };
}

/** Text only. Cards and other trusted app content should be built with DOM nodes separately. */
export function message(
  log: HTMLElement,
  author: "human" | "assistant" | "system",
  text: string,
  label?: string,
) {
  const row = document.createElement("div"),
    name = document.createElement("strong"),
    body = document.createElement("p");
  row.className = "ply-message";
  row.dataset.author = author;
  name.textContent =
    label ?? { human: "You", assistant: "Assistant", system: "System" }[author];
  body.textContent = text;
  row.append(name, body);
  const follow = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.append(row);
  if (follow) log.scrollTop = log.scrollHeight;
  return row;
}

export function fitComposer(field: HTMLTextAreaElement) {
  if (typeof CSS !== "undefined" && CSS.supports("field-sizing", "content"))
    return;
  field.style.height = "auto";
  field.style.height = field.scrollHeight + "px";
}
/** Shift+Enter inserts a line break. A button is always available on touch keyboards. */
export function composer(
  form: HTMLFormElement,
  onSend: (text: string) => void,
) {
  const field = form.querySelector("textarea")!;
  const send = form.querySelector<HTMLButtonElement>("[type=submit]")!;
  const life = new AbortController(),
    { signal } = life;
  function sync() {
    send.disabled = !field.value.trim();
    fitComposer(field);
  }
  field.addEventListener("input", sync, { signal });
  field.addEventListener(
    "keydown",
    (e) => {
      if (
        e.key === "Enter" &&
        !e.shiftKey &&
        !e.isComposing &&
        !matchMedia("(pointer: coarse)").matches
      ) {
        e.preventDefault();
        form.requestSubmit();
      }
    },
    { signal },
  );
  form.addEventListener(
    "submit",
    (e) => {
      e.preventDefault();
      if (!field.value.trim()) return;
      onSend(field.value.trim());
      field.value = "";
      sync();
      field.focus();
    },
    { signal },
  );
  sync();
  return () => life.abort();
}

/** Supply normalized amplitude samples, e.g. from a decoded recording. */
export function waveform(host: HTMLElement, samples: readonly number[]) {
  const bars = [...host.children] as HTMLElement[];
  if (bars.length !== samples.length) {
    host.replaceChildren(...samples.map(() => document.createElement("span")));
  }
  samples.forEach((v, i) => {
    const h = Number.isFinite(v) ? Math.min(1, Math.abs(v)) : 0;
    (host.children[i] as HTMLElement).style.transform =
      "scaleY(" + (0.09 + 0.91 * h) + ")";
  });
}

/** Explicit user gesture only. No recording, playback or network transmission. */
export function microphone(host: HTMLElement) {
  const button = host.querySelector<HTMLButtonElement>("[data-mic]")!;
  const wave = host.querySelector<HTMLElement>(".ply-wave")!;
  const status = host.querySelector<HTMLElement>("[role=status]")!;
  const life = new AbortController(),
    { signal } = life;
  const original = button.textContent ?? "Use microphone";
  let ctx: AudioContext | undefined,
    stream: MediaStream | undefined,
    frame = 0,
    version = 0,
    active = false;
  function stop(text = "Microphone off") {
    active = false;
    version++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
    if (ctx) void ctx.close().catch(() => {});
    ctx = undefined;
    button.textContent = original;
    button.setAttribute("aria-pressed", "false");
    status.textContent = text;
    waveform(wave, Array(48).fill(0));
  }
  async function start() {
    if (active) {
      stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      status.textContent =
        "Microphone unavailable. Use HTTPS or localhost, or type a message.";
      return;
    }
    active = true;
    const id = ++version;
    status.textContent = "Waiting for permission";
    button.textContent = "Cancel";
    try {
      ctx = new AudioContext();
      await ctx.resume();
      if (id !== version) return;
      const result = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== version) {
        result.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = result;
      const analyzer = ctx.createAnalyser();
      analyzer.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyzer);
      stream.getAudioTracks()[0]?.addEventListener(
        "ended",
        () => {
          if (version === id) stop("Microphone disconnected");
        },
        { once: true },
      );
      const bytes = new Uint8Array(analyzer.fftSize);
      const history = Array(48).fill(0);
      let last = -Infinity;
      function paint(t: number) {
        if (id !== version) return;
        if (t - last > 48) {
          last = t;
          analyzer.getByteTimeDomainData(bytes);
          const amplitude = Math.min(
            1,
            5 *
              Math.sqrt(
                bytes.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) /
                  bytes.length,
              ),
          );
          history.shift();
          history.push(amplitude);
          waveform(wave, motionAllowed(host) ? history : Array(48).fill(0.3));
        }
        frame = requestAnimationFrame(paint);
      }
      button.textContent = "Stop microphone";
      button.setAttribute("aria-pressed", "true");
      status.textContent = "Microphone active · local only";
      frame = requestAnimationFrame(paint);
    } catch (e) {
      if (id === version)
        stop(
          (e as Error).name === "NotAllowedError"
            ? "Permission denied. Type a message instead."
            : "Microphone unavailable. Type a message instead.",
        );
    }
  }
  button.addEventListener("click", start, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden && active) stop();
    },
    { signal },
  );
  window.addEventListener("pagehide", () => stop(), { signal });
  return {
    stop: () => stop(),
    destroy() {
      life.abort();
      stop();
    },
  };
}

/** Drag the handle to preview an order. Commit once on release. */
export function bindReorder(
  list: HTMLElement,
  commit: (from: number, to: number) => void,
) {
  const life = new AbortController(),
    opts = { signal: life.signal };
  let action:
    | {
        pointer: number;
        start: number;
        from: number;
        to: number;
        rows: HTMLElement[];
        boxes: DOMRect[];
      }
    | undefined;
  function stop(apply: boolean) {
    const d = action;
    if (!d) return;
    action = undefined;
    const moved =
      apply &&
      d.from !== d.to &&
      d.rows.every((row, i) => list.children[i] === row);
    const tops = d.rows.map((row) => row.getBoundingClientRect().top);
    if (moved) list.dataset.placing = "";
    for (const row of d.rows) {
      row.style.removeProperty("--ply-offset");
      delete row.dataset.drag;
    }
    if (moved) {
      commit(d.from, d.to);
      requestAnimationFrame(() => {
        if (list.isConnected && motionAllowed(list) && !action) {
          const deltas = d.rows.map(
            (row, i) => tops[i] - row.getBoundingClientRect().top,
          );
          d.rows.forEach((row, i) => {
            if (Math.abs(deltas[i]) > 0.5)
              row.animate(
                [
                  { transform: "translateY(" + deltas[i] + "px)" },
                  { transform: "none" },
                ],
                { duration: 180, easing: "cubic-bezier(.2,.75,.2,1)" },
              );
          });
        }
        delete list.dataset.placing;
      });
    }
  }
  list.addEventListener(
    "pointerdown",
    (e) => {
      const grip = (e.target as Element).closest<HTMLElement>("[data-grab]");
      const row = grip?.closest("li");
      if (
        !grip ||
        !row ||
        row.parentElement !== list ||
        !e.isPrimary ||
        e.button !== 0 ||
        action
      )
        return;
      const rows = Array.from(list.children) as HTMLElement[],
        from = rows.indexOf(row);
      const boxes = rows.map((r) => r.getBoundingClientRect());
      action = {
        pointer: e.pointerId,
        start: e.clientY,
        from,
        to: from,
        rows,
        boxes,
      };
      grip.setPointerCapture(e.pointerId);
      row.dataset.drag = "active";
    },
    opts,
  );
  list.addEventListener(
    "pointermove",
    (e) => {
      const d = action;
      if (!d || e.pointerId !== d.pointer) return;
      const { rows, boxes, from } = d;
      const dy = Math.max(
        boxes[0].top - boxes[from].top,
        Math.min(
          e.clientY - d.start,
          boxes[rows.length - 1].bottom - boxes[from].bottom,
        ),
      );
      const center = boxes[from].top + dy + boxes[from].height / 2;
      let to = from;
      while (
        to < rows.length - 1 &&
        center >= boxes[to + 1].top + boxes[to + 1].height / 2
      )
        to++;
      while (to > 0 && center <= boxes[to - 1].top + boxes[to - 1].height / 2)
        to--;
      d.to = to;
      rows.forEach((r, i) => {
        const offset =
          i === from
            ? dy
            : i > from && i <= to
              ? -boxes[from].height
              : i < from && i >= to
                ? boxes[from].height
                : 0;
        r.style.setProperty("--ply-offset", offset + "px");
      });
    },
    opts,
  );
  list.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId === action?.pointer) stop(true);
    },
    opts,
  );
  for (const name of ["pointercancel", "lostpointercapture"])
    list.addEventListener(name, () => stop(false), opts);
  list.ownerDocument.addEventListener(
    "keydown",
    (e) => {
      if (action && e.key === "Escape") {
        e.preventDefault();
        stop(false);
      }
    },
    { ...opts, capture: true },
  );
  return () => {
    stop(false);
    life.abort();
  };
}
