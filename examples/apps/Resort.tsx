import { useState, useRef } from "react";
import {
  Button,
  Pager,
  RecordDialog,
  useSwipeNavigation,
  useUndo,
  UndoAction,
  CollectionView,
  ResponsiveShelf,
  ActionBar,
  LayoutGroup,
  TransitionImage,
} from "@davekilljoy/plyui/react";
import {
  ArrowUpRight,
  Sun,
  Sunset,
  Check,
  CalendarDays,
  Clock,
  MapPin,
} from "lucide-react";
import "./resort.css";
const views = [
  { src: "assets/1.svg", alt: "Palms around an oceanfront pool" },
  { src: "assets/2.svg", alt: "Aerial view of the lagoon villas" },
  { src: "assets/0.svg", alt: "The main pool at twilight" },
];
const activities = [
  [
    "8",
    "Discover the reef",
    "10:30 am",
    "Dive centre",
    "90 minutes",
    "Explore the coral gardens on a guided dive for certified divers. Equipment is included.",
  ],
  [
    "4",
    "Island ritual",
    "2:00 pm",
    "The Spa",
    "60 minutes",
    "A slow coconut oil massage followed by fresh ginger tea on the spa terrace.",
  ],
  [
    "10",
    "Sunset sail",
    "5:45 pm",
    "South jetty",
    "2 hours",
    "Sail beyond the lagoon on a traditional wooden dhoni. Meet your skipper ten minutes before departure.",
  ],
  [
    "5",
    "Dinner at Sol",
    "8:00 pm",
    "Sol",
    "Table for two",
    "A seasonal tasting menu of island produce and fresh seafood. Let the host know of any dietary needs.",
  ],
];
function Sunmark() {
  return (
    <svg
      width="44"
      height="36"
      viewBox="-22 -22 44 36"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {Array.from({ length: 21 }, (_, i) => (
        <path
          d="M0 -9V-20"
          transform={"rotate(" + (i * 9 - 90) + ")"}
          key={i}
        />
      ))}
      <path d="M-7 0a7 7 0 0 1 14 0M-19 3h38M-14 6h28M-8 9H8M-3 12h6" />
    </svg>
  );
}
export default function Resort() {
  const fallback = useRef<HTMLButtonElement>(null);
  const [scene, go] = useState(0),
    [saved, update] = useState([2, 3]),
    [mine, show] = useState(false);
  const swipe = useSwipeNavigation<HTMLElement>((delta) =>
    go((s) => (s + delta + views.length) % views.length),
  );
  const undo = useUndo();
  const toggle = (i: number) => {
    if (saved.includes(i)) {
      update(saved.filter((j) => j !== i));
      undo.offer("Removed from itinerary", () =>
        update((prev) => (prev.includes(i) ? prev : [...prev, i])),
      );
    } else {
      undo.clear();
      update([...saved, i]);
    }
  };
  const next = activities.find((_, i) => saved.includes(i));
  const booking = (i: number, trigger: React.ReactNode, cls: string) => {
    const [image, name, time, place, duration, note] = activities[i];
    return (
      <RecordDialog
        key={i}
        sheet
        title={name}
        fallbackFocus={fallback}
        trigger={trigger}
        triggerProps={{ className: cls }}
      >
        <img src={"assets/" + image + ".svg"} alt="" />
        <p>{note}</p>
        <p className="line">
          <Clock />
          {time} · {duration}
        </p>
        <p className="line">
          <MapPin />
          {place}
        </p>
        <Button kind="accent" effect="silk" onClick={() => toggle(i)}>
          {saved.includes(i) ? "Remove from itinerary" : "Add to itinerary"}
        </Button>
        <p role="status">
          {saved.includes(i)
            ? "In your itinerary for today."
            : "Preview only. No reservation will be made."}
        </p>
      </RecordDialog>
    );
  };
  return (
    <main className="cala">
      <header className="line">
        <div className="line brand">
          <Sunmark />
          Cala Mar
        </div>
        <nav className="line">
          <button aria-pressed={!mine} onClick={() => show(false)}>
            Discover
          </button>
          <button ref={fallback} aria-pressed={mine} onClick={() => show(true)}>
            My itinerary
          </button>
          <RecordDialog
            title="Your stay"
            trigger="Stay details"
            triggerProps={{ kind: "quiet" }}
          >
            <p>Ocean villa 12 · 2 guests</p>
            <p>Wednesday, 16 September – Monday, 21 September</p>
            <p>
              Check-out by 11:00 am. Your boat to the airport leaves the south
              jetty at noon.
            </p>
          </RecordDialog>
        </nav>
        <span className="line weather">
          <Sun />
          28°C
        </span>
      </header>
      <section className="vista" ref={swipe}>
        <TransitionImage images={views} index={scene} effect="ripple" />
        <div className="welcome">
          <div className="cap">Ocean villa 12 &nbsp; / &nbsp; Day 3 of 6</div>
          <h1>
            Good morning,<span> Anna</span>
          </h1>
          <div className="line">
            <CalendarDays />
            Friday, 18 September <i /> <Sunset />
            Sunset at 6:14 pm
          </div>
        </div>
        <ActionBar label="Resort views" className="line vista-nav">
          <span className="num">0{scene + 1} &nbsp; / &nbsp; 03</span>
          <Pager
            label="View navigation"
            index={scene}
            count={views.length}
            loop
            overlay
            previous="Previous view"
            next="Next view"
            onChange={go}
          >
            {null}
          </Pager>
        </ActionBar>
      </section>
      <section className="experiences">
        <div className="line">
          <h2 className="grow">
            {mine ? "My itinerary" : "On the island today"}
          </h2>
          {next &&
            booking(
              activities.indexOf(next),
              <>
                Up next &nbsp; · &nbsp; {next[1]}, {next[2]} <ArrowUpRight />
              </>,
              "next-trip",
            )}
        </div>
        <LayoutGroup>
          <CollectionView
            count={mine ? saved.length : activities.length}
            empty="Your itinerary is open."
            emptyAction={
              <Button onClick={() => show(false)}>Browse experiences</Button>
            }
          >
            <ResponsiveShelf
              label="Experiences"
              minTileWidth={185}
              className="tours"
            >
              {activities.map(([image, name, time, place], i) =>
                mine && !saved.includes(i)
                  ? null
                  : booking(
                      i,
                      <>
                        <span
                          className="photo"
                          data-ply-layout={"activity-" + i}
                        >
                          <img alt="" src={"assets/" + image + ".svg"} />
                          {saved.includes(i) && (
                            <span className="line">
                              <Check />
                              Planned
                            </span>
                          )}
                        </span>
                        <span className="line">
                          {name}
                          <ArrowUpRight />
                        </span>
                        <small>
                          {time} &nbsp; · &nbsp; {place}
                        </small>
                      </>,
                      "tour",
                    ),
              )}
            </ResponsiveShelf>
          </CollectionView>
        </LayoutGroup>
        <UndoAction history={undo} />
      </section>
    </main>
  );
}
