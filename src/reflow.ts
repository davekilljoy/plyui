import { motionAllowed } from "./core.js";
type Boxes = Map<string, DOMRect>;
function surfaces(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLElement>("[data-ply-layout]"),
  ).filter(
    (el) =>
      !el.closest("[data-placing]") &&
      el.closest("[data-ply-group]") ===
        (root.hasAttribute("data-ply-group") ? root : null),
  );
}
export function measureLayout(root: HTMLElement) {
  const boxes: Boxes = new Map();
  if (motionAllowed(root) && !root.closest("[data-ply-navigating]"))
    for (const el of surfaces(root))
      boxes.set(el.dataset.plyLayout!, el.getBoundingClientRect());
  return boxes;
}

export function animateLayout(
  root: HTMLElement,
  before: Boxes,
  running: Set<Animation>,
) {
  if (!before.size || !motionAllowed(root)) return;
  const targets = surfaces(root).map((el) => ({
    el,
    from: before.get(el.dataset.plyLayout!),
    to: el.getBoundingClientRect(),
  }));
  for (const { el, from, to } of targets) {
    if (!from?.width || !from.height || !to.width || !to.height) continue;
    const x = from.left - to.left,
      y = from.top - to.top;
    if (
      Math.max(
        Math.abs(x),
        Math.abs(y),
        Math.abs(from.width - to.width),
        Math.abs(from.height - to.height),
      ) < 0.5
    )
      continue;
    const a = el.animate(
      [
        {
          transformOrigin: "0 0",
          transform: `translate(${x}px,${y}px) scale(${from.width / to.width},${from.height / to.height})`,
        },
        { transformOrigin: "0 0", transform: "none" },
      ],
      { duration: 280, easing: "cubic-bezier(.2,.78,.18,1)" },
    );
    running.add(a);
    a.onfinish = a.oncancel = () => running.delete(a);
  }
}

/** Capture keyed boxes before a synchronous DOM edit, then animate survivors. */
export function LayoutGroup(root: HTMLElement) {
  const animations = new Set<Animation>();
  function cancel() {
    animations.forEach((a) => a.cancel());
    animations.clear();
  }
  return {
    update(change: () => void) {
      const before = measureLayout(root);
      cancel();
      change();
      animateLayout(root, before, animations);
    },
    dispose: cancel,
  };
}
