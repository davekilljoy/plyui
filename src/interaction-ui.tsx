import {
  useRef,
  useState,
  useId,
  useLayoutEffect,
  useSyncExternalStore,
  startTransition,
  Component,
  type ReactNode,
  type ComponentProps,
  type RefObject,
} from "react";
import { Button, RecordDialog, OpenDialog } from "./controls.js";
import { ActionBar } from "./shell.js";
import { Icon } from "./visual.js";
import {
  bindForm,
  cleanForm,
  collectionFocus,
  captureTransition,
  playTransition,
  followLatest,
  pagerState,
  shortcuts,
  swipeNavigation,
  versionHistory,
  type SaveForm,
  type ShortcutMap,
  type TransitionPreset,
} from "./interaction.js";

type Box = ComponentProps<"div">;
type Action = ComponentProps<typeof Button>;
export function useFormState(onSave: SaveForm, onSaved?: () => void) {
  const ref = useRef<HTMLFormElement>(null),
    binding = useRef<ReturnType<typeof bindForm> | null>(null);
  const [state, show] = useState(cleanForm);
  const callbacks = useRef({ onSave, onSaved });
  useLayoutEffect(() => {
    callbacks.current = { onSave, onSaved };
  });
  useLayoutEffect(() => {
    const form = ref.current;
    if (!form) return;
    const controller = bindForm(
      form,
      (...args) => callbacks.current.onSave(...args),
      (state) => startTransition(() => show(state)),
      () => callbacks.current.onSaved?.(),
    );
    binding.current = controller;
    return () => {
      controller.dispose();
      binding.current = null;
    };
  }, []);
  return { ...state, ref, reset: () => binding.current?.reset() };
}
export function FieldGroup({
  legend,
  children,
  columns = 1,
}: {
  legend: string;
  children: ReactNode;
  columns?: 1 | 2;
}) {
  return (
    <fieldset className="ply-fields">
      <legend>{legend}</legend>
      <div data-columns={columns}>{children}</div>
    </fieldset>
  );
}
export function SaveBar({
  form,
  dirty = true,
  pending = false,
  onCancel,
  onSave,
  label = "Save",
  cancelLabel = "Cancel",
  children,
}: {
  form?: string;
  dirty?: boolean;
  pending?: boolean;
  onCancel?: () => void;
  onSave?: () => void;
  label?: string;
  cancelLabel?: string;
  children?: ReactNode;
}) {
  return (
    <ActionBar label="Edit actions" className="ply-save-bar">
      {children}
      {onCancel && (
        <Button kind="quiet" onClick={onCancel}>
          {cancelLabel}
        </Button>
      )}
      <Button
        kind="accent"
        type={onSave ? "button" : "submit"}
        onClick={onSave}
        form={form}
        disabled={!dirty || pending}
        aria-busy={pending}
      >
        {pending ? "Saving…" : label}
      </Button>
    </ActionBar>
  );
}
type EditorProps = Omit<
  ComponentProps<typeof RecordDialog>,
  "children" | "footer"
> & {
  onSave: SaveForm;
  onSaved?: () => void;
  children: ReactNode;
  saveLabel?: string;
  actions?: ReactNode;
  formClassName?: string;
};
function Editor({
  children,
  onSave,
  onSaved,
  formClassName,
  saveLabel,
  actions,
  ...surface
}: Omit<
  EditorProps,
  "trigger" | "triggerProps" | "onOpen" | "fallbackFocus"
> & { onClose: () => void }) {
  const id = useId(),
    form = useFormState(onSave, () => {
      close();
      onSaved?.();
    });
  function close() {
    form.ref.current?.closest("dialog")?.close();
  }
  return (
    <OpenDialog
      {...surface}
      footer={
        <SaveBar
          form={id}
          label={saveLabel}
          pending={form.pending}
          onCancel={close}
        >
          {actions}
        </SaveBar>
      }
    >
      <form
        id={id}
        className={"ply-edit-form " + (formClassName ?? "")}
        ref={form.ref}
        aria-busy={form.pending}
      >
        {children}
        {form.error && (
          <p className="ply-form-error" role="alert">
            {form.error}
          </p>
        )}
      </form>
    </OpenDialog>
  );
}
export function FormDialog({
  trigger,
  triggerProps,
  onOpen,
  onClose,
  fallbackFocus,
  ...props
}: EditorProps) {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (open && fallbackFocus)
      return () => {
        requestAnimationFrame(() => {
          if (document.activeElement === document.body)
            fallbackFocus.current?.focus();
        });
      };
  }, [open, fallbackFocus]);
  return (
    <>
      <Button
        {...triggerProps}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.currentTarget.focus();
          setOpen(true);
          onOpen?.();
        }}
      >
        {trigger}
      </Button>
      {open && (
        <Editor
          {...props}
          onClose={() => {
            setOpen(false);
            onClose?.();
          }}
        />
      )}
    </>
  );
}
export function ConfirmAction({
  trigger,
  title,
  children,
  onConfirm,
  confirmLabel = "Confirm",
  triggerProps,
}: {
  trigger: ReactNode;
  title: string;
  children: ReactNode;
  onConfirm: SaveForm;
  confirmLabel?: string;
  triggerProps?: ComponentProps<typeof RecordDialog>["triggerProps"];
}) {
  return (
    <FormDialog
      {...{ trigger, triggerProps, title }}
      saveLabel={confirmLabel}
      onSave={onConfirm}
    >
      {children}
    </FormDialog>
  );
}
export function useShortcuts(
  actions: ShortcutMap,
  scope?: RefObject<HTMLElement | null>,
  enabled = true,
) {
  useLayoutEffect(() => {
    if (enabled) {
      const root = scope ? scope.current : document;
      if (root)
        return shortcuts(
          root instanceof HTMLElement
            ? (root.closest<HTMLElement>("dialog") ?? root)
            : root,
          actions,
        );
    }
  }, [actions, scope, enabled]);
}
export function useSwipeNavigation<T extends HTMLElement = HTMLDivElement>(
  move: (delta: number) => void,
  enabled = true,
) {
  const ref = useRef<T>(null),
    latest = useRef(move);
  useLayoutEffect(() => {
    latest.current = move;
  });
  useLayoutEffect(() => {
    if (enabled && ref.current)
      return swipeNavigation(ref.current, (d) => latest.current(d));
  }, [enabled]);
  return ref;
}
export function useCollectionFocus(
  selector: string,
  fallback?: () => HTMLElement | null,
) {
  return (el: HTMLElement, root: ParentNode = el.parentElement ?? document) =>
    collectionFocus(el, root, selector, fallback);
}
export function ToggleAction({
  pressed,
  onChange,
  overlay,
  focusScope,
  focusFallback,
  className = "",
  ...props
}: Omit<Action, "onClick" | "onChange"> & {
  "aria-label": string;
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  overlay?: boolean;
  focusScope?: string;
  focusFallback?: () => HTMLElement | null;
}) {
  const capture = useCollectionFocus("[data-ply-toggle]", focusFallback);
  return (
    <Button
      kind="quiet"
      data-icon=""
      effect="pulse"
      {...props}
      data-ply-toggle=""
      aria-pressed={pressed}
      className={className + (overlay ? " ply-overlay-action" : "")}
      onClick={(e) => {
        const node = e.currentTarget;
        const scope = focusScope
          ? node.closest(focusScope)
          : node.closest(".ply-shelf,table");
        const after = scope ? capture(node, scope) : null;
        onChange(!pressed);
        after?.();
      }}
    >
      {props.children}
    </Button>
  );
}
export function Pager({
  index,
  count,
  loop,
  onChange,
  label,
  previous = "Previous",
  next = "Next",
  children,
  className = "",
  size,
  overlay = false,
}: {
  index: number;
  count: number;
  loop?: boolean;
  onChange: (i: number) => void;
  label: string;
  previous?: string;
  next?: string;
  children?: ReactNode;
  className?: string;
  size?: Action["size"];
  overlay?: boolean;
}) {
  const page = pagerState(index, count, loop);
  const arrow = (d: number) => (
    <Button
      data-icon=""
      size={size}
      kind="quiet"
      className={overlay ? "ply-overlay-action" : ""}
      aria-label={d < 0 ? previous : next}
      onClick={() => onChange(page.next(d))}
      disabled={d < 0 ? !page.canBack : !page.canNext}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={d < 0 ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} />
      </svg>
    </Button>
  );
  return (
    <div className={"ply-pager " + className} role="group" aria-label={label}>
      {arrow(-1)}
      {children === undefined ? (
        <output>
          {count ? page.current + 1 : 0} / {count}
        </output>
      ) : (
        children
      )}
      {arrow(1)}
    </div>
  );
}
export function FollowLatest({
  children,
  label = "Jump to latest",
  className = "",
  thread,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
  thread?: string | number;
}) {
  const root = useRef<HTMLDivElement>(null),
    api = useRef<ReturnType<typeof followLatest> | null>(null);
  const [away, set] = useState(false),
    [unread, mark] = useState(false);
  useLayoutEffect(() => {
    const log = root.current?.querySelector<HTMLElement>(
      '[role="log"],[data-log]',
    );
    if (!log) return;
    const current = followLatest(log, (value, updates) => {
      set(value);
      mark(updates);
    });
    api.current = current;
    return () => current.dispose();
  }, [thread]);
  return (
    <div ref={root} className={"ply-follow " + className}>
      {children}
      {away && (
        <Button
          className="ply-jump"
          data-unread={unread || undefined}
          size="sm"
          onClick={() => {
            api.current?.jump();
            root.current
              ?.querySelector<HTMLElement>('[role="log"],[data-log]')
              ?.focus({ preventScroll: true });
          }}
        >
          {label}
        </Button>
      )}
    </div>
  );
}
export type Activity = {
  id: string;
  label: string;
  state: "done" | "active" | "waiting" | "failed";
  meta?: ReactNode;
  detail?: ReactNode;
};
export function ActivityList({
  items,
  label = "Activity",
}: {
  items: readonly Activity[];
  label?: string;
}) {
  return (
    <ol className="ply-activity" aria-label={label}>
      {items.map((item) => (
        <li key={item.id} data-status={item.state}>
          <span className="ply-sr">{item.state} </span>
          <span aria-hidden="true">
            {item.state === "done" ? (
              <Icon name="Check" size={15} />
            ) : item.state === "failed" ? (
              "!"
            ) : (
              "·"
            )}
          </span>
          {item.detail ? (
            <details>
              <summary>{item.label}</summary>
              {item.detail}
            </details>
          ) : (
            <span>{item.label}</span>
          )}
          <small>{item.meta}</small>
        </li>
      ))}
    </ol>
  );
}
export function DecisionCard({
  title,
  children,
  actions,
  status,
}: {
  title: string;
  children?: ReactNode;
  actions: ReactNode;
  status?: ReactNode;
}) {
  return (
    <div className="ply-decision" role="group" aria-label={title}>
      <strong>{title}</strong>
      {children}
      <div role="status">{status}</div>
      {actions && <ActionBar label="Review request">{actions}</ActionBar>}
    </div>
  );
}
export function useVersionHistory<T>(limit = 10) {
  const [history] = useState(() => versionHistory<T>(limit));
  const versions = useSyncExternalStore(
    history.subscribe,
    history.current,
    history.current,
  );
  return { ...history, versions };
}
export function VersionHistory<T>({
  versions,
  onRestore,
  label = (_, i) => "Revision " + (i + 1),
}: {
  versions: readonly T[];
  onRestore: (value: T, index: number) => void;
  label?: (value: T, index: number) => ReactNode;
}) {
  return (
    <ol className="ply-history">
      {versions
        .map((v, i) => (
          <li key={i}>
            {label(v, i)}
            <Button size="sm" onClick={() => onRestore(v, i)}>
              Restore
            </Button>
          </li>
        ))
        .reverse()}
    </ol>
  );
}
type MotionProps = Omit<Box, "ref"> & {
  contentKey: string | number;
  preset?: TransitionPreset;
};
/** Only keyed changes move. State updates within the same view keep their DOM. */
export class ContentTransition extends Component<
  MotionProps,
  {},
  ReturnType<typeof captureTransition>
> {
  private el: HTMLDivElement | null = null;
  private stop?: () => void;
  componentWillUnmount() {
    this.stop?.();
  }
  getSnapshotBeforeUpdate(prev: MotionProps) {
    if (!this.el || prev.contentKey === this.props.contentKey) return null;
    return captureTransition(this.el, this.props.preset ?? "replace");
  }
  componentDidUpdate(
    prev: MotionProps,
    _: unknown,
    before: ReturnType<typeof captureTransition>,
  ) {
    if (prev.contentKey === this.props.contentKey) return;
    this.stop?.();
    if (this.el) this.stop = playTransition(this.el, before);
  }
  render() {
    const { contentKey, preset, ...props } = this.props;
    return (
      <div
        {...props}
        ref={(el) => {
          this.el = el;
        }}
      />
    );
  }
}
