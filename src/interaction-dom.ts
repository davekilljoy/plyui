import {
  bindForm,
  followLatest,
  pagerState,
  captureTransition,
  playTransition,
  collectionFocus,
  type SaveForm,
  type TransitionPreset,
} from "./interaction.js";
import { bindScrim } from "./extended.js";
function listen(root: HTMLElement, type: string, fn: (e: Event) => void) {
  root.addEventListener(type, fn);
  return () => root.removeEventListener(type, fn);
}
function send(el: HTMLElement, type: string, detail?: unknown) {
  el.dispatchEvent(new CustomEvent("ply:" + type, { bubbles: true, detail }));
}
export function Pager(el: HTMLElement) {
  const refresh = () => {
    const state = pagerState(
      Number(el.dataset.index) || 0,
      Number(el.dataset.count) || 0,
      el.hasAttribute("data-loop"),
    );
    const output = el.querySelector("output");
    if (output)
      output.textContent =
        (state.count ? state.current + 1 : 0) + " / " + state.count;
    for (const button of el.querySelectorAll<HTMLButtonElement>(
      "button[data-delta]",
    ))
      button.disabled =
        Number(button.dataset.delta) < 0 ? !state.canBack : !state.canNext;
    return state;
  };
  refresh();
  const observer = new MutationObserver(refresh);
  observer.observe(el, {
    attributeFilter: ["data-index", "data-count", "data-loop"],
  });
  const stop = listen(el, "click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-delta]");
    if (!button) return;
    const state = refresh(),
      next = state.next(Number(button.dataset.delta));
    el.dataset.index = String(next);
    refresh();
    send(el, "page", next);
  });
  return () => {
    stop();
    observer.disconnect();
  };
}
export function ToggleAction(
  button: HTMLElement,
  scope?: HTMLElement,
  fallback?: () => HTMLElement | null,
) {
  return listen(button, "click", () => {
    const after =
        scope && collectionFocus(button, scope, "[data-ply-toggle]", fallback),
      pressed = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(pressed));
    send(button, "toggle", pressed);
    after?.();
  });
}
export function FollowLatest(log: HTMLElement, jump: HTMLButtonElement) {
  const before = jump.hidden,
    api = followLatest(log, (away, unread) => {
      jump.hidden = !away;
      jump.toggleAttribute("data-unread", unread);
    });
  const stop = listen(jump, "click", () => {
    api.jump();
    log.focus({ preventScroll: true });
  });
  return () => {
    api.dispose();
    stop();
    jump.hidden = before;
    delete jump.dataset.unread;
  };
}
/** Clone a trusted local dialog template on demand. Populate external data with textContent. */
export function RecordDialog(
  trigger: HTMLElement,
  template: HTMLTemplateElement,
  setup?: (dialog: HTMLDialogElement) => void | (() => void),
) {
  let current: HTMLDialogElement | null = null,
    release: (() => void) | undefined;
  function remove() {
    const dialog = current;
    if (!dialog) return;
    current = null;
    release?.();
    release = undefined;
    dialog.remove();
  }
  const open = listen(trigger, "click", () => {
    if (current) return;
    const dialog = template.content.querySelector("dialog")?.cloneNode(true) as
      HTMLDialogElement | undefined;
    if (!dialog) throw new TypeError("Provide a dialog template");
    current = dialog;
    trigger.focus();
    trigger.after(dialog);
    const close = () => {
      if (dialog.close) dialog.close();
      else {
        dialog.open = false;
        remove();
      }
    };
    const stop = bindScrim(dialog, close);
    const click = listen(dialog, "click", (e) => {
      if ((e.target as Element).closest("[data-close]")) close();
    });
    dialog.addEventListener("close", remove, { once: true });
    const dispose = setup?.(dialog);
    release = () => {
      dialog.removeEventListener("close", remove);
      stop();
      click();
      dispose?.();
    };
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
  });
  return () => {
    open();
    current?.close?.();
    remove();
  };
}
export function FormDialog(
  trigger: HTMLElement,
  template: HTMLTemplateElement,
  save: SaveForm,
) {
  return RecordDialog(trigger, template, (dialog) => {
    const form = dialog.querySelector("form")!,
      error = dialog.querySelector<HTMLElement>("[role=alert]");
    const state = bindForm(
      form,
      save,
      (s) => {
        form.setAttribute("aria-busy", String(s.pending));
        form.dataset.dirty = String(s.dirty);
        if (error) error.textContent = s.error;
        for (const b of dialog.querySelectorAll<HTMLButtonElement>(
          "[type=submit]",
        ))
          b.disabled = s.pending;
      },
      () => {
        send(trigger, "saved");
        if (dialog.close) dialog.close();
        else {
          dialog.open = false;
          dialog.dispatchEvent(new Event("close"));
        }
      },
    );
    return state.dispose;
  });
}
export function ContentTransition(el: HTMLElement) {
  let stop: (() => void) | undefined;
  return {
    update(change: () => void, preset: TransitionPreset = "replace") {
      const before = captureTransition(el, preset);
      stop?.();
      change();
      stop = playTransition(el, before);
    },
    dispose() {
      stop?.();
    },
  };
}
