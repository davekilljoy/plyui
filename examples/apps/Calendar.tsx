import { useState, useRef } from "react";
import {
  Button,
  FormDialog,
  FieldGroup,
  Pager,
  useUndo,
  UndoAction,
  AdaptiveToolbar,
  ContextPill,
  CalendarGrid,
  CalendarMonth,
  AppShell,
  shiftDate,
  formatDay,
  formatMinute,
  type CalendarEvent,
  RadioGroup,
  Checkbox,
  Field,
  Select,
} from "@davekilljoy/plyui/react";
import { Plus, ListFilter, MapPin, CalendarDays, Clock3 } from "lucide-react";
import "./calendar.css";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const monday = "2026-09-14";
const today = shiftDate(monday, 2);
const hours = (h: number) => formatMinute(h * 60);
const types = ["Studio", "Personal", "Meetings", "Wellness"];
type EventData = [number, number, number, string, number, string];
const fixtures: EventData[] = [
  [0, 9, 1, "Weekly kickoff", 2, "Meet"],
  [0, 11, 2, "Wireframes", 0, "Design studio"],
  [0, 15, 1, "Coffee with Jo", 1, "Daybreak"],
  [1, 8, 1, "Pilates", 3, "Form Club"],
  [1, 10, 2, "Design sprint", 0, "Studio A"],
  [1, 13, 1, "Lunch with Kai", 1, "Flora"],
  [1, 16, 1, "Team sync", 2, "Meet"],
  [2, 9, 1, "Standup", 2, "Meet"],
  [2, 10, 2, "Brand review", 0, "Studio B"],
  [2, 13, 1, "Lunch with Mia", 1, "Terrace Café"],
  [2, 15, 2, "Prototyping", 0, "Design studio"],
  [2, 17, 1, "Evening run", 3, "Riverside"],
  [3, 8, 2, "Deep work", 0, "Home"],
  [3, 11, 1, "Client call", 2, "Meet"],
  [3, 14, 2, "Photo shoot", 1, "Studio C"],
  [4, 9, 1, "Yoga", 3, "Form Club"],
  [4, 11, 2, "Critique", 0, "Studio A"],
  [4, 14, 1, "Retrospective", 2, "Meet"],
  [4, 16, 1, "Groceries", 1, "Market"],
  [5, 10, 2, "Brunch", 1, "Poppy"],
  [5, 15, 2, "Tennis", 3, "Court 3"],
  [6, 9, 2, "Trail walk", 3, "Mt. Tabor"],
  [6, 13, 2, "Gallery visit", 1, "North Wing"],
];

function meeting(
  date: string,
  hour: number,
  duration: number,
  title: string,
  category: number,
  detail: string,
): CalendarEvent & { category: number } {
  return {
    date,
    id: date + "-" + hour,
    start: hour * 60,
    end: (hour + duration) * 60,
    title,
    category,
    detail,
  };
}
const initial = fixtures.map(([d, h, duration, title, type, place]) =>
  meeting(shiftDate(monday, d), h, duration, title, type, place),
);
export default function Calendar() {
  const [date, pick] = useState(today),
    [view, change] = useState("Week"),
    [hidden, hide] = useState<number[]>([]),
    [events, set] = useState(initial);
  const month = formatDay(date, { month: "long", year: "numeric" });
  const opener = useRef<HTMLButtonElement>(null);
  const undo = useUndo();
  const deleted = useRef<CalendarEvent | null>(null);
  const visible = events.filter((e) => !hidden.includes(e.category));
  const filters = (
    <div className="filters">
      {types.map((t, i) => (
        <div key={t} data-color={i}>
          <Checkbox
            label={t}
            checked={!hidden.includes(i)}
            onChange={() =>
              hide(
                hidden.includes(i)
                  ? hidden.filter((c) => c !== i)
                  : [...hidden, i],
              )
            }
          />
        </div>
      ))}
    </div>
  );
  const move = (d: number) =>
    pick(shiftDate(date, d * (view === "Day" ? 1 : 7)));
  const sidebar = (
    <>
      {" "}
      <div className="word line">
        <CalendarDays /> Tempo
      </div>
      <CalendarMonth date={date} onDateChange={pick} /> <h2>My calendars</h2>
      {filters}
      {hidden.length > 0 && (
        <ContextPill
          aria-label={hidden.length + " hidden · Reset calendar filters"}
          onDismiss={() => hide([])}
        >
          {hidden.length} hidden
        </ContextPill>
      )}
      <div className="identity line">
        <span>ML</span>Maya Lee
      </div>
    </>
  );
  return (
    <main className="tempo">
      <AppShell
        navigation={{
          title: "Filter calendars",
          content: sidebar,
          trigger: <ListFilter />,
          collapseAt: 1160,
          width: 264,
        }}
      >
        {({ navigationToggle }) => (
          <section className="planner">
            {" "}
            <header className="line">
              <h1 className="grow">{month}</h1>
              <AdaptiveToolbar label="Calendar actions" className="tempo-tools">
                <Button data-priority="10" onClick={() => pick(today)}>
                  Today
                </Button>
                {hidden.length > 0 && (
                  <Button onClick={() => hide([])}>Show all calendars</Button>
                )}
              </AdaptiveToolbar>
              <Pager
                className="line arrows"
                label="Calendar dates"
                count={3}
                index={1}
                onChange={(i) => move(i - 1)}
              >
                {null}
              </Pager>
              <div className="views">
                <RadioGroup
                  size="sm"
                  label="View"
                  segmented
                  options={["Day", "Week"]}
                  value={view}
                  onChange={change}
                />
              </div>
              {navigationToggle}{" "}
              <FormDialog
                title="New event"
                saveLabel="Add event"
                onSave={(data) => {
                  const d = String(data.get("day")),
                    h = Number(data.get("hour")),
                    type = Number(data.get("type")),
                    title = String(data.get("title")).trim();
                  if (!title)
                    return { field: "title", message: "Enter an event name." };
                  if (
                    events.some(
                      (a) =>
                        a.date === d &&
                        a.start < (h + 1) * 60 &&
                        a.end > h * 60,
                    )
                  )
                    return {
                      field: "hour",
                      message: "That hour is booked. Choose another time.",
                    };
                  const added = meeting(
                    d,
                    h,
                    1,
                    title,
                    type,
                    String(data.get("place")) || "Location TBD",
                  );
                  const prior = deleted.current;
                  if (
                    prior &&
                    prior.date === added.date &&
                    prior.start < added.end &&
                    prior.end > added.start
                  )
                    undo.invalidate(prior.id);
                  set((current) => [...current, added]);
                  hide(hidden.filter((x) => x !== type));
                  pick(d);
                }}
                trigger={
                  <>
                    <Plus />
                    <span>New event</span>
                  </>
                }
                triggerProps={{
                  kind: "accent",
                  className: "create",
                  ref: opener,
                  "aria-label": "New event",
                }}
              >
                <Field
                  label="Event name"
                  required
                  name="title"
                  maxLength={50}
                />
                <FieldGroup legend="Schedule" columns={2}>
                  <Field
                    label="Date"
                    name="day"
                    required
                    type="date"
                    defaultValue={date}
                  />
                  <Select
                    label="Start time · one hour"
                    name="hour"
                    defaultValue="12"
                  >
                    {range(10).map((i) => (
                      <option key={i} value={8 + i}>
                        {hours(8 + i)}
                      </option>
                    ))}
                  </Select>
                </FieldGroup>
                <Select label="Calendar" name="type">
                  {types.map((t, i) => (
                    <option key={i} value={i}>
                      {t}
                    </option>
                  ))}
                </Select>
                <Field label="Location" name="place" />
              </FormDialog>
            </header>
            <CalendarGrid
              date={date}
              onDateChange={pick}
              view={view === "Week" ? "week" : "day"}
              events={visible}
              now={{ date: today, minute: 744 }}
              zoneLabel="GMT−7"
              details={(event) => (
                <>
                  <p>
                    {formatDay(event.date, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}{" "}
                    · {types[event.category]}
                  </p>
                  <p className="line">
                    <Clock3 />
                    {formatMinute(event.start)} – {formatMinute(event.end)}
                  </p>
                  <p className="line">
                    <MapPin />
                    {event.detail}
                  </p>
                  <Button
                    kind="danger"
                    onClick={(e) => {
                      e.currentTarget.closest("dialog")?.close();
                      const removed = events.find((a) => a.id === event.id)!;
                      deleted.current = removed;
                      set(events.filter((a) => a.id !== event.id));
                      requestAnimationFrame(() => {
                        if (document.activeElement === document.body)
                          opener.current?.focus({ preventScroll: true });
                      });
                      undo.offer(
                        "Event removed",
                        () =>
                          set((current) =>
                            current.some((a) => a.id === removed.id)
                              ? current
                              : [...current, removed],
                          ),
                        removed.id,
                      );
                    }}
                  >
                    Remove event
                  </Button>
                </>
              )}
            />
          </section>
        )}
      </AppShell>
      <UndoAction floating history={undo} />
    </main>
  );
}
