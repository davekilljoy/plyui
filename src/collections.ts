/** Calendar APIs use civil days (YYYY-MM-DD) and minutes from local midnight.
 * UTC is only an arithmetic anchor. The host supplies the displayed time zone. */
export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  start: number;
  end: number;
  category?: string | number;
  detail?: string;
};
function stamp(date: string) {
  const value = new Date(date + "T00:00:00Z");
  if (
    !Number.isFinite(value.valueOf()) ||
    value.toISOString().slice(0, 10) !== date
  )
    throw new RangeError("Expected YYYY-MM-DD");
  return value;
}
export function shiftDate(date: string, days: number) {
  const value = stamp(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function shiftMonth(date: string, months: number) {
  const value = stamp(date);
  value.setUTCMonth(value.getUTCMonth() + months, 1);
  return value.toISOString().slice(0, 10);
}
export function calendarDays(date: string, weekStartsOn = 1, month = false) {
  if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6)
    throw new RangeError("Expected week start 0 through 6");
  const anchor = month ? shiftMonth(date, 0) : date;
  const back = (stamp(anchor).getUTCDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: month ? 42 : 7 }, (_, i) =>
    shiftDate(anchor, i - back),
  );
}
export function formatDay(
  date: string,
  format: Intl.DateTimeFormatOptions,
  locale = "en-US",
) {
  return stamp(date).toLocaleDateString(locale, { ...format, timeZone: "UTC" });
}
export function formatMinute(minute: number, locale = "en-US") {
  return new Date(Date.UTC(2000, 0, 1, 0, minute)).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}
/** Assign the lowest free lane within each connected overlap group. */
export function calendarLayout<T extends CalendarEvent>(
  events: readonly T[],
  date: string,
  first: number,
  last: number,
) {
  const slots = events
    .filter(
      (e) =>
        e.date === date && e.end > e.start && e.end > first && e.start < last,
    )
    .map((event) => ({
      event,
      start: Math.max(first, event.start),
      end: Math.min(last, event.end),
      lane: 0,
      lanes: 1,
    }))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let lanes: number[] = [],
    group = 0,
    through = first;
  function flush(until: number) {
    for (let i = group; i < until; i++) slots[i].lanes = lanes.length;
    group = until;
    lanes = [];
  }
  slots.forEach((s, i) => {
    if (s.start >= through) flush(i);
    const free = lanes.findIndex((end) => end <= s.start);
    s.lane = free === -1 ? lanes.length : free;
    lanes[s.lane] = s.end;
    through = Math.max(through, s.end);
  });
  flush(slots.length);
  return slots;
}

export type PatchLine = { kind: "add" | "remove" | "context"; text: string };
export type PatchFile = {
  path: string;
  lines: readonly PatchLine[];
  oldStart?: number;
  newStart?: number;
};
export function patchRows(file: PatchFile) {
  let old = file.oldStart ?? 1,
    next = file.newStart ?? 1;
  return file.lines.map((line) => ({
    ...line,
    before: line.kind === "add" ? undefined : old++,
    after: line.kind === "remove" ? undefined : next++,
  }));
}
export function patchStats(files: readonly PatchFile[]) {
  let added = 0,
    removed = 0;
  for (const file of files)
    for (const { kind } of file.lines) {
      if (kind === "add") added++;
      if (kind === "remove") removed++;
    }
  return { added, removed };
}

export type Column<Row> = {
  name: string;
  value: (row: Row) => string | number;
  format?: (row: Row) => string;
  tone?: (row: Row) => "good" | "active" | "error" | "neutral";
};
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});
/** Shared by the DOM and React table renderers. Never mutate caller rows. */
export function tableRows<T>(
  rows: readonly T[],
  columns: readonly Column<T>[],
  search: string,
  sort: number,
  dir: number,
) {
  const q = search.trim().toLocaleLowerCase();
  const result = rows.filter(
    (row) =>
      !q ||
      columns.some((c) =>
        String(c.format?.(row) ?? c.value(row))
          .toLocaleLowerCase()
          .includes(q),
      ),
  );
  const col = columns[sort];
  if (col)
    result.sort((a, b) => {
      const va = col.value(a),
        vb = col.value(b);
      return (
        dir *
        (typeof va === "number" && typeof vb === "number"
          ? va - vb
          : collator.compare(String(va), String(vb)))
      );
    });
  return result;
}
export function tablePage(total: number, requested: number, size: number) {
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    !Number.isSafeInteger(total) ||
    total < 0 ||
    !Number.isSafeInteger(requested)
  )
    throw new RangeError("Expected integer page and total, positive page size");
  const page = Math.min(
    Math.max(0, requested),
    Math.max(0, Math.ceil(total / size) - 1),
  );
  return { page, start: page * size, end: Math.min(total, (page + 1) * size) };
}
