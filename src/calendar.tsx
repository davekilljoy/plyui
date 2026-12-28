import { useRef, useLayoutEffect, type ReactNode } from "react";
import { Button, RecordDialog } from "./controls.js";
import { useContainerWidth } from "./workspace.js";
import {
  type CalendarEvent,
  calendarLayout,
  calendarDays,
  formatMinute,
  formatDay,
  shiftMonth,
  shiftDate,
} from "./collections.js";

type CalendarSelection = {
  date: string;
  onDateChange: (date: string) => void;
  weekStartsOn?: number;
  locale?: string;
};
export function CalendarMonth({
  date,
  onDateChange,
  weekStartsOn,
  locale,
  onNavigate,
  selection,
}: CalendarSelection & {
  onNavigate?: (date: string) => void;
  selection?: readonly [string, string];
}) {
  const grid = useRef<HTMLDivElement>(null),
    target = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (target.current) {
      grid.current
        ?.querySelector<HTMLButtonElement>(
          '[data-day="' + target.current + '"]',
        )
        ?.focus({ preventScroll: true });
      target.current = null;
    }
  }, [date]);
  const days = calendarDays(date, weekStartsOn, true);
  return (
    <div className="ply-month">
      <div className="ply-month-title">
        <strong aria-live="polite">
          {formatDay(date, { month: "long", year: "numeric" }, locale)}
        </strong>
        {[-1, 1].map((n) => (
          <Button
            key={n}
            size="sm"
            kind="quiet"
            data-icon
            aria-label={n < 0 ? "Previous month" : "Next month"}
            onClick={() => (onNavigate ?? onDateChange)(shiftMonth(date, n))}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                d={n < 0 ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"}
              />
            </svg>
          </Button>
        ))}
      </div>
      <div ref={grid} className="ply-month-days">
        {days.slice(0, 7).map((d) => (
          <span key={d}>{formatDay(d, { weekday: "narrow" }, locale)}</span>
        ))}
        {days.map((d) => (
          <button
            type="button"
            key={d}
            data-outside={d.slice(0, 7) !== date.slice(0, 7)}
            aria-label={formatDay(d, { dateStyle: "full" }, locale)}
            aria-pressed={selection ? selection.includes(d) : date === d}
            data-day={d}
            tabIndex={onNavigate && date !== d ? -1 : 0}
            data-between={
              !!selection && d > selection[0] && d < selection[1]
                ? true
                : undefined
            }
            onKeyDown={(e) => {
              if (!onNavigate) return;
              const delta: Record<string, number> = {
                ArrowLeft: -1,
                ArrowRight: 1,
                ArrowDown: 7,
                ArrowUp: -7,
                Home: -(days.indexOf(d) % 7),
                End: 6 - (days.indexOf(d) % 7),
              };
              const next =
                e.key === "PageDown"
                  ? shiftMonth(d, 1)
                  : e.key === "PageUp"
                    ? shiftMonth(d, -1)
                    : Object.hasOwn(delta, e.key)
                      ? shiftDate(d, delta[e.key])
                      : null;
              if (!next) return;
              e.preventDefault();
              if (next !== date) {
                target.current = next;
                onNavigate(next);
              }
            }}
            onClick={() => onDateChange(d)}
          >
            {Number(d.slice(8))}
          </button>
        ))}
      </div>
    </div>
  );
}

export type CalendarGridProps<T extends CalendarEvent> = CalendarSelection & {
  events: readonly T[];
  view?: "day" | "week" | "agenda";
  firstHour?: number;
  lastHour?: number;
  zoneLabel?: string;
  now?: { date: string; minute: number };
  collapseAt?: number;
  details?: (event: T) => ReactNode;
  onEvent?: (event: T) => void;
  empty?: ReactNode;
  label?: string;
};
export function CalendarGrid<T extends CalendarEvent>({
  date,
  onDateChange,
  weekStartsOn,
  locale,
  events,
  view = "week",
  firstHour = 8,
  lastHour = 18,
  zoneLabel,
  now,
  collapseAt = 820,
  details,
  onEvent,
  empty = "No events to show.",
  label = "Schedule",
}: CalendarGridProps<T>) {
  const [ref, width] = useContainerWidth();
  if (
    !Number.isInteger(firstHour) ||
    !Number.isInteger(lastHour) ||
    firstHour < 0 ||
    lastHour > 24 ||
    firstHour >= lastHour
  )
    throw new RangeError("Expected an increasing hour range within 0–24");
  const week = calendarDays(date, weekStartsOn);
  const start = firstHour * 60,
    end = lastHour * 60;
  const layout = (d: string) => {
    const slots = calendarLayout(events, d, start, end);
    return {
      d,
      slots,
      weight: slots.reduce((max, s) => Math.max(max, s.lanes), 1),
    };
  };
  const columns = (view === "day" ? [date] : week).map(layout);
  const required = columns.reduce((n, c) => n + c.weight, 0);
  const agenda =
    width <= collapseAt ||
    view === "agenda" ||
    width < 68 + required * 80 ||
    columns.some((c) => c.slots.some((s) => s.end - s.start < 25));
  const days = agenda || view !== "day" ? week : [date];
  const items = columns.find((c) => c.d === date)!.slots;
  const time = (m: number) => formatMinute(m, locale);
  function card(slot: (typeof items)[number]) {
    const { event: e, lane, lanes } = slot;
    const span = slot.end - slot.start;
    const props = {
      className: "ply-event",
      "data-color": e.category,
      "data-short": span < 40,
      title:
        e.title +
        " · " +
        time(e.start) +
        " – " +
        time(e.end) +
        (e.detail ? " · " + e.detail : ""),
      style: agenda
        ? undefined
        : {
            top:
              "calc(" + (slot.start - start) / 60 + " * var(--ply-hour) + 2px)",
            height: "calc(" + span / 60 + " * var(--ply-hour) - 4px)",
            insetInlineStart: "calc(" + (lane / lanes) * 100 + "% + 3px)",
            width: "calc(" + 100 / lanes + "% - 6px)",
          },
    };
    const body = (
      <>
        <b>{e.title}</b>
        <span className={agenda || span >= 50 ? "" : "ply-sr"}>
          {time(e.start)}
          <span className={agenda ? "ply-end-time" : "ply-sr"}>
            {" – " + time(e.end)}
          </span>
        </span>
        {e.detail && (agenda || span >= 90) && (
          <span className="ply-event-detail">
            <svg
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path d="M8 15S2.5 9 2.5 6A5.5 5.5 0 0 1 13.5 6C13.5 9 8 15 8 15Z" />
              <circle cx="8" cy="6" r="2" />
            </svg>
            {e.detail}
          </span>
        )}
      </>
    );
    if (details)
      return (
        <RecordDialog
          key={e.id}
          triggerProps={props}
          title={e.title}
          trigger={body}
        >
          {() => details(e)}
        </RecordDialog>
      );
    return onEvent ? (
      <Button key={e.id} {...props} onClick={() => onEvent(e)}>
        {body}
      </Button>
    ) : (
      <div {...props} key={e.id}>
        {body}
      </div>
    );
  }
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className="ply-calendar"
      data-agenda={agenda}
    >
      <div className="ply-week-head">
        {!agenda && <span>{zoneLabel}</span>}
        {days.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={date === d}
            onClick={() => onDateChange(d)}
          >
            {formatDay(d, { weekday: "short" }, locale)}
            <b>{Number(d.slice(8))}</b>
            <span className="ply-sr">
              {formatDay(d, { month: "long", year: "numeric" }, locale)}
            </span>
          </button>
        ))}
      </div>
      {agenda ? (
        <div className="ply-agenda" key={date}>
          <strong>
            {formatDay(
              date,
              { weekday: "long", month: "long", day: "numeric" },
              locale,
            )}
          </strong>
          {items.length ? items.map(card) : empty}
        </div>
      ) : (
        <div className="ply-week-grid" key={days[0] + view}>
          <div>
            {Array.from({ length: lastHour - firstHour }, (_, i) => (
              <div className="ply-hour" key={i}>
                {time(start + 60 * i).replace(":00", "")}
              </div>
            ))}
          </div>
          {columns.map(({ d, weight, slots }) => (
            <div
              style={{ flexGrow: weight }}
              className="ply-day"
              key={d}
              role="group"
              aria-label={formatDay(d, { dateStyle: "full" }, locale)}
              data-selected={d === date}
            >
              {slots.map(card)}
              {now?.date === d && now.minute >= start && now.minute < end && (
                <div
                  className="ply-time-line"
                  style={{
                    top: ((now.minute - start) / (end - start)) * 100 + "%",
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
