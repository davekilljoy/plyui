import {
  useRef,
  useLayoutEffect,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type CSSProperties,
  type ComponentProps,
} from "react";
import { Button } from "./controls.js";
import { ActionBar, ContextPill } from "./shell.js";
import { Icon } from "./visual.js";
import { useViewState } from "./continuity.js";
import {
  collectionRows,
  selectionState,
  createFocusRestore,
  createUndo,
  collectionPhase,
  groupRows,
  type CollectionOptions,
  type ItemKey,
  type UndoHistory,
} from "./collection-core.js";

type Box = Omit<ComponentProps<"div">, "ref">;
export function useCollection<T>(
  source: readonly T[],
  options: CollectionOptions<T> & {
    viewKey?: ItemKey;
    initialQuery?: string;
    onQueryChange?: (text: string) => void;
  } = {},
) {
  const [local, set] = useViewState(
    options.viewKey ?? "default",
    options.initialQuery ?? "",
  );
  const query = options.query ?? local;
  const setQuery = (value: string) => {
    if (options.query === undefined) set(value);
    options.onQueryChange?.(value);
  };
  return {
    ...collectionRows(source, { ...options, query }),
    query,
    setQuery,
    clearQuery: () => setQuery(""),
  };
}
export function useSelection<K extends ItemKey>(
  scope: readonly K[],
  options: {
    selected?: readonly K[];
    onChange?: (keys: K[]) => void;
    initial?: readonly K[];
  } = {},
) {
  const [local, set] = useState<readonly K[]>(options.initial ?? []);
  const state = selectionState(options.selected ?? local, scope);
  function change(next: K[]) {
    if (options.selected === undefined) set(next);
    options.onChange?.(next);
  }
  return {
    ...state,
    toggle: (id: K) => change(state.toggle(id)),
    setVisible: (value: boolean) => change(state.setVisible(value)),
    clear: () => change([]),
  };
}
export function useFocusRestore() {
  return useState(createFocusRestore)[0];
}
export function useUndo(limit = 1) {
  return useState(() => createUndo(limit))[0];
}
export function UndoAction({
  history,
  className = "",
  floating = false,
}: {
  history: UndoHistory;
  className?: string;
  floating?: boolean;
}) {
  const step = useSyncExternalStore(
    history.subscribe,
    history.current,
    () => undefined,
  );
  const lastFocus = useRef<HTMLElement | null>(null);
  function finish(action: () => void) {
    action();
    const target = lastFocus.current;
    if (!history.current())
      requestAnimationFrame(() => {
        if (target?.isConnected && document.activeElement === document.body)
          target.focus({ preventScroll: true });
      });
  }
  return (
    <div
      className={"ply-undo " + className}
      data-floating={floating || undefined}
      data-pending={step ? "" : undefined}
      onFocus={(e) => {
        if (
          e.relatedTarget instanceof HTMLElement &&
          !e.currentTarget.contains(e.relatedTarget)
        )
          lastFocus.current = e.relatedTarget;
      }}
    >
      <span role="status" aria-atomic="true">
        {step?.label}
      </span>
      {step && (
        <>
          <Button size="sm" onClick={() => finish(history.undo)}>
            Undo
          </Button>
          <Button
            size="sm"
            kind="quiet"
            data-icon
            aria-label="Dismiss undo"
            onClick={() => finish(history.dismiss)}
          >
            <Icon name="X" size={15} />
          </Button>
        </>
      )}
    </div>
  );
}
type Boundary = {
  children?: ReactNode;
  loading?: boolean;
  error?: ReactNode;
  retry?: () => void;
  pending?: ReactNode;
  retain?: boolean;
};
export function AsyncBoundary({
  children,
  loading,
  error,
  retry,
  pending = "Loading…",
  retain = false,
}: Boundary) {
  const busy = !!loading,
    failed = !busy && !!error;
  return (
    <>
      {(retain || (!busy && !failed)) && children}
      {busy ? (
        <div className="ply-feedback" role="status">
          <span className="ply-skeleton" aria-hidden="true" />
          {pending}
        </div>
      ) : failed ? (
        <div className="ply-feedback" role="alert">
          <span>{error}</span>
          {retry && (
            <Button size="sm" onClick={retry}>
              Retry
            </Button>
          )}
        </div>
      ) : null}
    </>
  );
}
export function CollectionView({
  children,
  count,
  total,
  filtered = false,
  empty = "Nothing here yet",
  emptyAction,
  noMatches = "No matching items",
  onReset,
  resetLabel = "Clear filters",
  ...asyncProps
}: Omit<Boundary, "retain"> & {
  count: number;
  total?: number;
  filtered?: boolean;
  empty?: ReactNode;
  noMatches?: ReactNode;
  emptyAction?: ReactNode;
  onReset?: () => void;
  resetLabel?: string;
}) {
  const phase = collectionPhase({
    count,
    total,
    filtered,
    loading: asyncProps.loading,
    error: !!asyncProps.error,
  });
  return (
    <AsyncBoundary {...asyncProps} retain={count > 0}>
      {count > 0 ? (
        children
      ) : (
        <div className="ply-collection-state" data-state={phase}>
          <div role="status">{phase === "filtered" ? noMatches : empty}</div>
          {phase === "filtered"
            ? onReset && (
                <Button size="sm" onClick={onReset}>
                  {resetLabel}
                </Button>
              )
            : emptyAction}
        </div>
      )}
    </AsyncBoundary>
  );
}
import { bindFilterPanel } from "./collection-dom.js";
export function FilterBar({
  label = "Filters",
  className = "",
  secondary,
  collapseAt = 640,
  triggerLabel,
  doneLabel = "Done",
  sheetActions,
  children,
  ...props
}: Box & {
  label?: string;
  secondary?: ReactNode;
  collapseAt?: number;
  triggerLabel?: ReactNode;
  doneLabel?: string;
  sheetActions?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const adaptive = secondary != null;
  useLayoutEffect(() => {
    if (adaptive && ref.current)
      return bindFilterPanel(ref.current, collapseAt);
  }, [adaptive, collapseAt]);
  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      className={"ply-filter-bar " + className}
      ref={ref}
    >
      {children}
      {adaptive && (
        <>
          <button
            type="button"
            hidden
            data-filter-trigger=""
            className="ply-btn"
            aria-controls={id}
            aria-label={typeof triggerLabel === "string" ? triggerLabel : label}
          >
            {triggerLabel ?? label}
          </button>
          <dialog
            id={id}
            data-filter-panel=""
            data-side="bottom"
            aria-label={label}
          >
            <div className="ply-dialog-head">
              <h2>{label}</h2>
            </div>
            <div className="ply-dialog-body" tabIndex={-1}>
              {secondary}
            </div>
            <div className="ply-dialog-foot">
              {sheetActions}
              <button
                type="button"
                className="ply-btn"
                data-kind="accent"
                data-pane-close=""
              >
                {doneLabel}
              </button>
            </div>
          </dialog>
        </>
      )}
    </div>
  );
}
export function SortMenu<K extends string>({
  label = "Sort by",
  value,
  options,
  onChange,
  className = "",
}: {
  label?: string;
  value: K;
  options: readonly { value: K; label: string }[];
  onChange: (key: K) => void;
  className?: string;
}) {
  return (
    <select
      aria-label={label}
      className={"ply-input ply-sort " + className}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value as K)}
    >
      {options.map((o) => (
        <option value={o.value} key={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
export type ActiveFilter = { id: ItemKey; label: string; remove: () => void };
export function ActiveFilters({
  filters,
  clear,
  label = "Active filters",
  returnFocus,
}: {
  filters: readonly ActiveFilter[];
  clear?: () => void;
  label?: string;
  returnFocus?: () => void;
}) {
  if (!filters.length) return null;
  function remove(action: () => void) {
    action();
    if (returnFocus)
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) returnFocus();
      });
  }
  return (
    <ActionBar label={label} className="ply-active-filters">
      {filters.map((item) => (
        <ContextPill
          key={item.id}
          aria-label={"Remove " + item.label}
          onDismiss={() => remove(item.remove)}
        >
          {item.label}
        </ContextPill>
      ))}
      {clear && filters.length > 1 && (
        <Button kind="quiet" size="sm" onClick={() => remove(clear)}>
          Clear all
        </Button>
      )}
    </ActionBar>
  );
}
export function SelectionToolbar({
  count,
  visibleCount = count,
  clear,
  returnFocus,
  label = "Selection",
  children,
  ...props
}: Omit<ComponentProps<typeof ActionBar>, "label"> & {
  label?: string;
  count: number;
  visibleCount?: number;
  clear: () => void;
  returnFocus?: () => void;
}) {
  if (!count) return null;
  return (
    <ActionBar
      {...props}
      label={label}
      className={"ply-selection-toolbar " + (props.className ?? "")}
    >
      <span role="status">
        {count} selected
        {visibleCount < count ? " · " + (count - visibleCount) + " hidden" : ""}
      </span>
      {children}
      <Button
        size="sm"
        kind="quiet"
        onClick={() => {
          clear();
          if (returnFocus)
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) returnFocus();
            });
        }}
      >
        Clear selection
      </Button>
    </ActionBar>
  );
}
export function GroupedList<T, K extends ItemKey>({
  items,
  groupBy,
  heading,
  renderItem,
  itemKey,
  label,
  className = "",
}: {
  items: readonly T[];
  groupBy: (row: T) => K;
  heading?: (key: K, count: number) => ReactNode;
  renderItem: (row: T) => ReactNode;
  itemKey: (row: T) => ItemKey;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={"ply-grouped-list " + className}
    >
      {groupRows(items, groupBy).map(({ id, rows }) => (
        <div key={id} role="group" aria-label={String(id)}>
          <div className="ply-group-title">
            {heading?.(id, rows.length) ?? id}
          </div>
          <ul>
            {rows.map((row) => (
              <li key={itemKey(row)}>{renderItem(row)}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
export function ResponsiveShelf({
  minTileWidth = 152,
  gap = 14,
  mode = "grid",
  sparse = "start",
  label,
  style,
  className = "",
  ...props
}: Box & {
  minTileWidth?: number;
  gap?: number;
  mode?: "grid" | "rail";
  sparse?: "start" | "center";
  label: string;
}) {
  return (
    <div
      {...props}
      role="region"
      aria-label={label}
      tabIndex={mode === "rail" ? 0 : undefined}
      className={"ply-shelf " + className}
      data-mode={mode}
      data-sparse={sparse}
      style={
        {
          "--ply-shelf-min": Math.max(1, minTileWidth) + "px",
          "--ply-shelf-gap": Math.max(0, gap) + "px",
          ...style,
        } as CSSProperties
      }
    />
  );
}
