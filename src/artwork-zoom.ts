/** Shared inspection behavior for the React and HTML artwork renderers. */
export function bindArtworkZoom(root: HTMLElement, label: string) {
  const frame = root.querySelector<HTMLElement>(".ply-art");
  const img = frame?.querySelector("img");
  if (!frame || !img) return;
  const life = new AbortController();
  const opts = { signal: life.signal };
  let active = false;
  const zoom = (on: boolean, x = 0.5, y = 0.5) => {
    active = on;
    frame.classList.toggle("ply-art-zoomed", on);
    frame.setAttribute("aria-pressed", String(on));
    frame.scrollLeft = on ? (frame.scrollWidth - frame.clientWidth) * x : 0;
    frame.scrollTop = on ? (frame.scrollHeight - frame.clientHeight) * y : 0;
  };
  const clear = () => {
    zoom(false);
    frame.classList.remove("ply-art-inspect");
    for (const name of ["role", "tabindex", "aria-pressed", "aria-label"])
      frame.removeAttribute(name);
  };
  const reset = () => {
    clear();
    if (!img.complete || !img.naturalWidth) return;
    frame.setAttribute("role", "button");
    frame.setAttribute("aria-label", [label, img.alt].filter(Boolean).join(" "));
    frame.setAttribute("aria-pressed", "false");
    frame.tabIndex = 0;
    frame.classList.add("ply-art-inspect");
  };
  frame.addEventListener(
    "click",
    (e) => {
      if (!frame.classList.contains("ply-art-inspect")) return;
      if (!e.detail) return zoom(!active);
      const r = frame.getBoundingClientRect();
      zoom(
        !active,
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      );
      frame.focus({ preventScroll: true });
    },
    opts,
  );
  frame.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (!frame.classList.contains("ply-art-inspect")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) zoom(!active);
        return;
      }
      if (!active) return;
      const dir: Record<string, number[]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (e.key === "Escape") zoom(false);
      else if (dir[e.key]) {
        const [x, y] = dir[e.key];
        frame.scrollBy(
          x * frame.clientWidth * 0.28,
          y * frame.clientHeight * 0.28,
        );
      } else return;
      e.preventDefault();
      e.stopPropagation();
    },
    opts,
  );
  img.addEventListener("load", reset, opts);
  img.addEventListener("error", reset, opts);
  const observer = new MutationObserver(reset);
  observer.observe(img, { attributeFilter: ["src", "srcset", "alt"] });
  reset();
  return () => {
    observer.disconnect();
    life.abort();
    clear();
  };
}
