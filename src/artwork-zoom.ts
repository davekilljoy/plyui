/** Shared inspection behavior for the React and HTML artwork renderers. */
export function bindArtworkZoom(root: HTMLElement, trigger: HTMLButtonElement) {
  const frame = root.querySelector<HTMLElement>(".ply-art");
  const img = frame?.querySelector("img");
  trigger.disabled = true;
  trigger.setAttribute("aria-pressed", "false");
  if (!frame || !img) return;
  const life = new AbortController();
  const opts = { signal: life.signal };
  let active = false;
  function zoom(on: boolean, x = 0.5, y = 0.5) {
    active = on;
    frame!.classList.toggle("ply-art-zoomed", on);
    trigger.setAttribute("aria-pressed", String(on));
    frame!.scrollLeft = on ? (frame!.scrollWidth - frame!.clientWidth) * x : 0;
    frame!.scrollTop = on ? (frame!.scrollHeight - frame!.clientHeight) * y : 0;
  }
  const reset = () => {
    zoom(false);
    trigger.disabled = !img.complete || !img.naturalWidth;
    frame.classList.toggle("ply-art-inspect", !trigger.disabled);
  };
  trigger.addEventListener("click", () => zoom(!active), opts);
  img.addEventListener(
    "click",
    (e) => {
      if (trigger.disabled) return;
      const r = frame.getBoundingClientRect();
      zoom(
        !active,
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      );
      trigger.focus({ preventScroll: true });
    },
    opts,
  );
  root.addEventListener(
    "keydown",
    (e) => {
      if (!active || e.altKey || e.metaKey || e.ctrlKey) return;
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
  observer.observe(img, { attributeFilter: ["src", "srcset"] });
  reset();
  return () => {
    observer.disconnect();
    life.abort();
    zoom(false);
    frame.classList.remove("ply-art-inspect");
  };
}
