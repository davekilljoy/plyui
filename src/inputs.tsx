import { useId, useRef, useState, useLayoutEffect } from "react";
import { Button, Dialog, type ControlSize } from "./controls.js";
import { CalendarMonth } from "./calendar.js";
import { formatDay } from "./collections.js";

type SearchProps = {
  label: string;
  options: readonly string[];
  size?: ControlSize;
  placeholder?: string;
  disabled?: boolean;
};
type Selection =
  | { multiple?: false; value: string; onChange: (next: string) => void }
  | {
      multiple: true;
      value: readonly string[];
      onChange: (next: string[]) => void;
    };
export function Combobox(p: SearchProps & Selection) {
  const id = useId(),
    field = useRef<HTMLInputElement>(null);
  const [open, show] = useState(false),
    [query, filter] = useState(""),
    [cursor, move] = useState(0);
  const selected = p.multiple ? p.value : [p.value];
  const matches = p.options.filter((s) =>
    s.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const index = Math.min(cursor, matches.length - 1);
  function close() {
    show(false);
    filter("");
    move(0);
  }
  function choose(s: string) {
    if (p.multiple) {
      p.onChange(
        selected.includes(s)
          ? selected.filter((o) => o !== s)
          : [...selected, s],
      );
      filter("");
      move(0);
    } else {
      p.onChange(s);
      close();
    }
  }
  useLayoutEffect(() => {
    if (open && index >= 0)
      document
        .getElementById(id + "-" + index)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, index, query]);
  return (
    <div
      className="ply-searchpick"
      data-ply-size={p.size}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <label className="ply-field" htmlFor={id}>
        {p.label}
      </label>
      {p.multiple && p.value.length > 0 && (
        <div className="ply-toolbar">
          {p.value.map((s) => (
            <Button
              key={s}
              disabled={p.disabled}
              size="sm"
              aria-label={"Remove " + s}
              onClick={() => {
                choose(s);
                field.current?.focus();
              }}
            >
              {s}
              <svg
                width="14"
                height="14"
                aria-hidden="true"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M3 3L11 11M3 11L11 3" />
              </svg>
            </Button>
          ))}
        </div>
      )}
      <div className="ply-search-field">
        <input
          ref={field}
          id={id}
          className="ply-input"
          disabled={p.disabled}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={id + "-list"}
          aria-activedescendant={
            open && index >= 0 ? id + "-" + index : undefined
          }
          value={open || p.multiple ? query : p.value}
          placeholder={p.placeholder ?? "Search…"}
          onFocus={(e) => e.target.select()}
          onClick={() => show(true)}
          onChange={(e) => {
            filter(e.target.value);
            move(0);
            show(true);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape" && open) {
              e.stopPropagation();
              e.preventDefault();
              close();
            } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show(true);
              const count = matches.length;
              if (count)
                move(
                  open
                    ? (index + (e.key === "ArrowDown" ? 1 : -1) + count) % count
                    : e.key === "ArrowDown"
                      ? 0
                      : count - 1,
                );
            } else if (open && e.key === "Enter") {
              e.preventDefault();
              if (index >= 0) choose(matches[index]);
            } else if (e.key === "Tab") close();
            else if (
              e.key === "Backspace" &&
              p.multiple &&
              !query &&
              p.value.length
            )
              choose(p.value[p.value.length - 1]);
          }}
        />
        <svg
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M3 6l5 5 5-5" />
        </svg>
      </div>
      <div
        hidden={!open}
        className="ply-search-pop"
        tabIndex={0}
        role="region"
        aria-label={p.label + " results"}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close();
            field.current?.focus();
          }
        }}
      >
        <div
          role="listbox"
          id={id + "-list"}
          aria-label={p.label}
          aria-multiselectable={p.multiple || undefined}
        >
          {matches.map((s, i) => (
            <div
              role="option"
              key={s}
              id={id + "-" + i}
              aria-selected={selected.includes(s)}
              data-current={index === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s)}
            >
              {s}
              {selected.includes(s) && (
                <svg
                  width="16"
                  height="16"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path d="M2 8l4 4 8-9" />
                </svg>
              )}
            </div>
          ))}
        </div>
        {!matches.length && <div role="status">No matches</div>}
      </div>
    </div>
  );
}
export function MultiSelect(
  props: SearchProps & {
    value: readonly string[];
    onChange: (next: string[]) => void;
  },
) {
  return <Combobox {...props} multiple />;
}
export type DateRange = readonly [string, string];
type Picker = {
  label: string;
  locale?: string;
  weekStartsOn?: number;
  size?: ControlSize;
};
type DateProps = Picker &
  (
    | { range?: false; value: string; onChange: (day: string) => void }
    | { range: true; value: DateRange; onChange: (days: DateRange) => void }
  );
export function DatePicker(p: DateProps) {
  const start = p.range ? p.value[0] : p.value,
    end = p.range ? p.value[1] : start;
  const [draft, set] = useState([start, end]),
    [cursor, browse] = useState(start);
  const format = (day: string) =>
    formatDay(day, { dateStyle: "medium" }, p.locale);
  const display = (a: string, b: string) =>
    format(a) + (p.range && b ? " – " + format(b) : "");
  return (
    <div className="ply-field ply-datepick">
      <span>{p.label}</span>
      <Dialog
        title={p.label}
        trigger={display(start, end)}
        triggerProps={{
          size: p.size,
          "aria-label": p.label + ", " + display(start, end),
        }}
        onOpen={() => {
          set([start, end]);
          browse(start);
        }}
        footer={
          <>
            <span className="ply-help" aria-live="polite">
              {draft[1] ? display(draft[0], draft[1]) : "Select an end date"}
            </span>
            <Button
              kind="solid"
              disabled={!draft[1]}
              onClick={(e) => {
                const d = e.currentTarget.closest("dialog")!;
                if (p.range) p.onChange([draft[0], draft[1]]);
                else p.onChange(draft[0]);
                if (d.close) d.close();
                else d.removeAttribute("open");
              }}
            >
              Apply
            </Button>
          </>
        }
      >
        <CalendarMonth
          locale={p.locale}
          weekStartsOn={p.weekStartsOn}
          date={cursor}
          onNavigate={browse}
          selection={[draft[0], draft[1]]}
          onDateChange={(day) => {
            browse(day);
            if (!p.range) set([day, day]);
            else if (draft[1]) set([day, ""]);
            else set([draft[0], day].sort());
          }}
        />
      </Dialog>
    </div>
  );
}
export function DateRangePicker(
  props: Picker & { value: DateRange; onChange: (range: DateRange) => void },
) {
  return <DatePicker {...props} range />;
}
