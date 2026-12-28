import {
  useState,
  useRef,
  useLayoutEffect,
  type ReactNode,
  type Key,
  type CSSProperties,
} from "react";
import { Button, Badge } from "./controls.js";
import { LayoutGroup } from "./layout.js";
import { tablePage, tableRows, type Column } from "./collections.js";
export type DataColumn<T> = Column<T> & {
  id?: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  align?: "start" | "center" | "end";
  width?: CSSProperties["width"];
  /** Compact tables omit tertiary columns below 620px and secondary below 470px. */
  priority?: "primary" | "secondary" | "tertiary";
  cellClass?: (row: T) => string;
  header?: ReactNode;
};
export type TableQuery = {
  search: string;
  sort?: string;
  direction: "asc" | "desc";
  page: number;
};
type Source =
  | {
      /** Omit for controlled filtering and sorting of local rows. */
      totalRows?: number;
      query: TableQuery;
      onQueryChange: (query: TableQuery) => void;
    }
  | { totalRows?: never; query?: never; onQueryChange?: never };
export type DataTableProps<T> = Source & {
  label: string;
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T) => Key;
  pageSize?: number;
  searchable?: boolean;
  compact?: boolean;
  busy?: boolean;
  empty?: ReactNode;
  noMatches?: ReactNode;
};
function Arrow({ path }: { path: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
const initial: TableQuery = { search: "", direction: "asc", page: 0 };
export function DataTable<T>(props: DataTableProps<T>) {
  const {
    label,
    columns,
    rows,
    rowKey,
    pageSize = 10,
    searchable = true,
    compact = false,
    busy = false,
    empty = "No rows yet",
  } = props;
  const [local, update] = useState<TableQuery>(initial);
  const query = props.query ?? local;
  const ids = columns.map((c, i) => c.id ?? String(i));
  if (!columns.length || new Set(ids).size !== ids.length)
    throw new RangeError("Supply columns with unique IDs");
  const sort = columns.findIndex(
    (c, i) => ids[i] === query.sort && c.sortable !== false,
  );
  const search = searchable ? query.search : "";
  const result =
    props.totalRows !== undefined
      ? rows
      : tableRows(
          rows,
          columns,
          search,
          sort,
          query.direction === "asc" ? 1 : -1,
        );
  const total = props.totalRows ?? result.length;
  const { page, start, end } = tablePage(total, query.page, pageSize);
  const visible =
    props.totalRows === undefined ? result.slice(start, end) : rows;
  const change = (next: Partial<TableQuery>) =>
    (props.onQueryChange ?? update)({ ...query, page: 0, ...next });
  const pager = total > pageSize;
  const controls = useRef<HTMLDivElement>(null);
  const focusPage = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (busy || focusPage.current === null) return;
    if (page === focusPage.current) {
      const buttons = controls.current?.querySelectorAll("button");
      if (buttons?.length === 2) buttons[page === 0 ? 1 : 0].focus();
    }
    focusPage.current = null;
  }, [busy, page]);
  const go = (n: number) => {
    focusPage.current = n === 0 || (n + 1) * pageSize >= total ? n : null;
    change({ page: n });
  };
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={busy}
      className={compact ? "ply-compact-data" : "ply-data"}
    >
      {searchable && (
        <div className="ply-data-tools">
          <Arrow path="M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6" />
          <input
            className="ply-input"
            type="search"
            aria-label={"Search " + label}
            placeholder="Search rows"
            value={search}
            onChange={(e) => change({ search: e.target.value })}
          />
        </div>
      )}
      {!compact && columns.some((c) => c.sortable !== false) && (
        <select
          className="ply-input ply-row-order"
          aria-label="Sort rows"
          value={sort < 0 ? "-1" : sort + " " + query.direction}
          onChange={(e) => {
            const [i, dir] = e.target.value.split(" ");
            change({
              sort: ids[Number(i)],
              direction: dir === "desc" ? "desc" : "asc",
            });
          }}
        >
          <option value="-1">Original order</option>
          {columns.map((c, i) =>
            c.sortable === false
              ? null
              : ["asc", "desc"].map((dir) => (
                  <option key={i + dir} value={i + " " + dir}>
                    {c.name} · {dir}ending
                  </option>
                )),
          )}
        </select>
      )}
      <div className="ply-scroll">
        <LayoutGroup>
          <table className="ply-table" aria-label={label}>
            <thead>
              <tr>
                {columns.map((c, i) => {
                  const direction =
                    sort === i && query.direction === "asc" ? "desc" : "asc";
                  return (
                    <th
                      key={ids[i]}
                      data-priority={compact ? c.priority : undefined}
                      style={{ width: c.width, textAlign: c.align }}
                      scope="col"
                      aria-sort={
                        i === sort
                          ? query.direction === "asc"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                    >
                      {c.sortable === false ? (
                        (c.header ?? c.name)
                      ) : (
                        <Button
                          kind="quiet"
                          onClick={() => change({ sort: ids[i], direction })}
                        >
                          {c.header ?? c.name}
                          <span className="ply-sr">
                            {(c.header ? " " + c.name : "") +
                              ", sort " +
                              direction +
                              "ending"}
                          </span>
                          <span className="ply-sort-icon">
                            <Arrow path="M7 9l5-5 5 5M7 15l5 5 5-5" />
                            <Arrow path="M12 20V4M6 10l6-6 6 6" />
                          </span>
                        </Button>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, i) => (
                <tr
                  data-ply-layout={rowKey ? String(rowKey(row)) : undefined}
                  key={rowKey?.(row) ?? start + i}
                >
                  {columns.map((c, j) => {
                    const text = c.format?.(row) ?? String(c.value(row)),
                      tone = c.tone?.(row);
                    return (
                      <td
                        key={ids[j]}
                        data-label={c.name}
                        style={{ textAlign: c.align }}
                        data-priority={compact ? c.priority : undefined}
                        className={c.cellClass?.(row)}
                      >
                        {c.render ? (
                          c.render(row)
                        ) : c.tone ? (
                          <Badge tone={tone === "neutral" ? undefined : tone}>
                            {text}
                          </Badge>
                        ) : (
                          text
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </LayoutGroup>
      </div>
      {!total || pager || busy ? (
        <div className="ply-toolbar" ref={controls} role="status">
          {busy ? (
            "Loading…"
          ) : total ? (
            <output>
              {start + 1}–{end} of {total}
            </output>
          ) : search.trim() ? (
            (props.noMatches ?? "No matches. Try a different search.")
          ) : (
            empty
          )}
          {pager && (
            <>
              <Button disabled={busy || !page} onClick={() => go(page - 1)}>
                <Arrow path="M15 5l-7 7 7 7" />
                Previous
              </Button>
              <Button
                disabled={busy || end >= total}
                onClick={() => go(page + 1)}
              >
                Next
                <Arrow path="M9 5l7 7-7 7" />
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Fixed-height rows and leading sticky columns. Keep cell content on one line. */
export function VirtualGrid<T>({
  label,
  columns,
  rows,
  rowKey,
  height = 320,
  rowHeight = 44,
  pinned = 1,
  overscan = 4,
}: {
  label: string;
  columns: readonly (DataColumn<T> & { width: number })[];
  rows: readonly T[];
  rowKey: (row: T) => Key;
  height?: number;
  rowHeight?: number;
  pinned?: number;
  overscan?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [top, scroll] = useState(0),
    [width, measure] = useState(0);
  useLayoutEffect(() => {
    const el = host.current!,
      update = () => measure(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const h = Math.max(32, rowHeight),
    view = Math.max(h * 3, height);
  const extra = Math.max(0, Math.floor(overscan));
  const first = Math.max(
    0,
    Math.min(rows.length - Math.ceil(view / h), Math.floor(top / h)) - extra,
  );
  const stop = Math.min(
    rows.length,
    first + Math.ceil(view / h) + 2 * extra + 1,
  );
  let total = 0;
  const styles = columns.map((c, j) => {
    const left = total;
    total += c.width;
    const fixed = j < pinned && total <= width - 80;
    return {
      width: c.width,
      textAlign: c.align,
      position: fixed ? "sticky" : "relative",
      insetInlineStart: fixed ? left : undefined,
      zIndex: fixed ? 1 : undefined,
    } as CSSProperties;
  });
  const line = { width: total, minWidth: "100%", height: h };
  return (
    <div
      ref={host}
      className="ply-virtual"
      role="table"
      aria-label={label}
      aria-rowcount={rows.length + 1}
      aria-colcount={columns.length}
      tabIndex={0}
      style={{ maxHeight: view }}
      onScroll={(e) => scroll(e.currentTarget.scrollTop)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const el = e.currentTarget;
        const keys: Record<string, number> = {
          ArrowUp: -h,
          ArrowDown: h,
          PageDown: view - h,
          PageUp: h - view,
          Home: -el.scrollHeight,
          End: el.scrollHeight,
        };
        if (Object.hasOwn(keys, e.key)) {
          e.preventDefault();
          el.scrollTop += keys[e.key];
        }
      }}
    >
      <div role="row" aria-rowindex={1} style={line}>
        {columns.map((c, j) => (
          <div key={c.id ?? c.name} role="columnheader" style={styles[j]}>
            {c.header ?? c.name}
          </div>
        ))}
      </div>
      <div
        role="rowgroup"
        style={{
          height: rows.length * h,
          width: total,
          minWidth: "100%",
          position: "relative",
        }}
      >
        {rows.slice(first, stop).map((r, i) => (
          <div
            role="row"
            key={rowKey(r)}
            aria-rowindex={first + i + 2}
            style={{ ...line, position: "absolute", top: (first + i) * h }}
          >
            {columns.map((c, j) => (
              <div
                key={c.id ?? c.name}
                role="cell"
                style={styles[j]}
                title={String(c.format?.(r) ?? c.value(r))}
              >
                {c.render?.(r) ?? c.format?.(r) ?? c.value(r)}
              </div>
            ))}
          </div>
        ))}
      </div>
      {!rows.length && (
        <div role="row">
          <div role="cell">No records</div>
        </div>
      )}
    </div>
  );
}
