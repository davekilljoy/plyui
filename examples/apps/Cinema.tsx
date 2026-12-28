import { useState } from "react";
import {
  AppViewport,
  AdaptiveLayout,
  FitGrid,
  FloatingDock,
  ArtworkCard,
  Composer,
  useDraft,
  Button,
  ToggleAction,
  LayoutGroup,
  SortMenu,
  FilterBar,
  useViewState,
  useCollection,
  ResponsiveShelf,
  CollectionView,
  DockGroup,
  ContextPill,
  RadioGroup,
  SurfaceStack,
  useSurfaceStack,
  AsyncSearchPicker,
  Entity,
  ScrollArea,
  ImageFrame,
} from "@davekilljoy/plyui/react";
import {
  Shuffle,
  Search,
  Bookmark,
  Check,
  Sparkles,
  Popcorn,
} from "lucide-react";
import "./cinema.css";

const requested = new URLSearchParams(location.search).get("fit");
const strategy =
  requested === "uniform" ||
  requested === "balanced" ||
  requested === "fill" ||
  requested === "featured"
    ? requested
    : undefined;
const films = [
  [
    "robot",
    "Forest Circuit",
    "Adventure",
    "robots forest animals heartwarming wild friendship adventure nature peaceful gentle",
  ],
  [
    "luca",
    "Baylight",
    "Friendship",
    "summer beach italy water ocean sea funny friendship sunny colorful",
  ],
  ["coco", "Echo Fair", "Music", "family music magic colorful adventure singing"],
  [
    "dragon",
    "Skyward",
    "Adventure",
    "dragons flying funny friendship adventure magic fantasy",
  ],
  ["wall", "Starlane", "Space", "space robots quiet calm stars gentle adventure"],
  [
    "inside",
    "Bright Ideas",
    "Comedy",
    "emotions funny family colorful teen adventure",
  ],
  [
    "totoro",
    "My Neighbour Pine",
    "Fantasy",
    "forest animals cozy calm gentle magic nature cute fantasy",
  ],
  [
    "nemo",
    "Deep Blue",
    "Ocean",
    "water fish ocean funny adventure family animals sea",
  ],
  [
    "flow",
    "Flow",
    "Animals",
    "cats calm animals nature water friendship adventure",
  ],
  [
    "rat",
    "The Little Kitchen",
    "Comedy",
    "cooking food paris animals funny family cozy",
  ],
  [
    "zoo",
    "Night Market",
    "Mystery",
    "animals mystery funny city friendship adventure",
  ],
  [
    "toy",
    "Moon Patrol",
    "Friendship",
    "toys space cowboys friends adventure funny",
  ],
].map(([id, title, genre, tags]) => ({
  id,
  title,
  genre,
  tags,
  src: "assets/cinema/" + id + ".svg",
}));
type Film = (typeof films)[number];
const lookup = async (query: string, signal: AbortSignal) => {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 150);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
  return films.filter((f) =>
    [f.title, f.genre, f.tags]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
};
const matches = (film: Film, mood: string) =>
  mood
    .toLowerCase()
    .split(/\W+/)
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          "the",
          "and",
          "with",
          "something",
          "for",
          "like",
          "about",
          "some",
        ].includes(w),
    )
    .filter((w) => (film.title + " " + film.tags).toLowerCase().includes(w))
    .length;
export default function Cinema() {
  const [mode, view] = useState("Suggest"),
    [list, tab] = useState("Watched"),
    [saved, save] = useState<string[]>(["wall", "inside"]),
    [seen, track] = useState<string[]>(["rat", "toy", "zoo"]);
  const [picks, set] = useState(films.slice(0, 4)),
    [mood, describe] = useState(""),
    [entry, expand] = useState(false),
    [query, searchFor] = useState("");
  const draft = useDraft("mood"),
    stack = useSurfaceStack<Film | "search">(),
    dialog = stack.current;
  function open(value: Film | "search" | null) {
    if (value === null) {
      stack.clear();
      return;
    }
    if (value === "search") searchFor("");
    stack.push(value);
  }
  const suggest = mode === "Suggest";
  const [order, sort] = useViewState<string>(list, "recent");
  const { items: library } = useCollection(
    (list === "Watched" ? seen : saved).map((id) =>
      films.find((f) => f.id === id)!,
    ),
    {
      compare:
        order === "title"
          ? (a, b) => a.title.localeCompare(b.title)
          : undefined,
    },
  );
  function deal(text: string) {
    const pool = films.filter((f) => !seen.includes(f.id));
    const eligible =
      pool.length < 4
        ? [...pool, ...films.filter((f) => seen.includes(f.id))]
        : pool;
    const ranked = eligible
      .map((f) => ({
        f,
        score:
          matches(f, text) * 4 + (picks.includes(f) ? 0 : 2) + Math.random(),
      }))
      .sort((a, b) => b.score - a.score);
    const next = ranked.slice(0, 4).map((r) => r.f);
    if (next.every((f, i) => picks[i] === f)) next.push(next.shift()!);
    set(next);
    describe(text);
  }
  function bookmark(f: Film, overArt = false) {
    const active = saved.includes(f.id);
    return (
      <ToggleAction
        overlay={overArt}
        focusFallback={() =>
          document.querySelector<HTMLElement>(
            ".cn-tools input:checked,.cn-tools select",
          )
        }
        kind="quiet"
        className="cn-bookmark"
        data-icon=""
        aria-label={(active ? "Unsave " : "Save ") + f.title}
        pressed={active}
        onChange={() =>
          save(active ? saved.filter((id) => id !== f.id) : [f.id, ...saved])
        }
      >
        <Bookmark fill={active ? "currentColor" : "none"} />
      </ToggleAction>
    );
  }
  function poster(f: Film) {
    return (
      <ArtworkCard
        key={f.id}
        src={f.src}
        alt={f.title}
        glow="ambient"
        onOpen={() => open(f)}
        actions={bookmark(f, true)}
      />
    );
  }
  const note = mood
    ? picks.some((f) => matches(f, mood))
      ? "Mood · " + mood
      : "No tag matched · Mixed picks"
    : "";
  return (
    <AppViewport
      className="cinema"
      immersive={suggest}
      footer={
        <div className="cn-summary">
          {seen.length} watched · {saved.length} saved · Demo session
        </div>
      }
    >
      <FloatingDock position="top" className="cn-switch">
        <RadioGroup
          label="Movie night"
          segmented
          options={["Track", "Suggest"]}
          value={mode}
          onChange={(name) => {
            view(name);
            expand(false);
          }}
        />
      </FloatingDock>
      <div className="cn-brand">
        <Popcorn />
        <span>
          Cinema <b>Movie Night</b>
        </span>
      </div>
      <Button
        className="cn-search"
        kind="quiet"
        data-icon=""
        aria-label="Search movies"
        onClick={() => open("search")}
      >
        <Search />
      </Button>
      <main
        key={mode}
        className="cn-stage lift"
        aria-label={suggest ? "Tonight’s suggestions" : "Movie tracker"}
      >
        {suggest ? (
          <AdaptiveLayout
            rules={[
              { name: "short", minAspect: 2.6 },
              { name: "wide", minWidth: 760, minAspect: 1.14 },
              { name: "portrait", maxAspect: 0.84 },
            ]}
          >
            {({ layout }) => (
              <FitGrid
                count={4}
                preference={
                  strategy ?? (layout === "wide" ? "fill" : "balanced")
                }
                gap={layout === "wide" ? 24 : layout === "short" ? 10 : 14}
              >
                {picks.map(poster)}
              </FitGrid>
            )}
          </AdaptiveLayout>
        ) : (
          <ScrollArea label="Your movies" fade="both" className="cn-collection">
            <FilterBar className="cn-tools" label="Movie library">
              <h1>Movie night</h1>
              <RadioGroup
                segmented
                label="Collection"
                options={["Watched", "Saved"]}
                value={list}
                onChange={tab}
              />
              <SortMenu
                label="Movie order"
                options={[
                  { value: "recent", label: "Default" },
                  { value: "title", label: "Title A–Z" },
                ]}
                value={order}
                onChange={sort}
              />
            </FilterBar>
            <CollectionView
              count={library.length}
              empty={
                list === "Watched"
                  ? "No movies watched yet."
                  : "Bookmark a suggestion to save it here."
              }
              emptyAction={
                <Button onClick={() => view("Suggest")}>
                  Explore suggestions
                </Button>
              }
            >
              <LayoutGroup>
                <ResponsiveShelf
                  className="cn-shelf"
                  minTileWidth={139}
                  sparse="center"
                  label={list + " movies"}
                >
                  {library.map((f) => (
                    <div key={f.id} data-ply-layout={f.id}>
                      {poster(f)}
                    </div>
                  ))}
                </ResponsiveShelf>
              </LayoutGroup>
            </CollectionView>
          </ScrollArea>
        )}
      </main>
      <DockGroup label="Movie controls" className="cn-tray">
        {suggest && !entry && mood && note && (
          <ContextPill
            className="cn-note"
            onDismiss={() => deal("")}
            title="Clear mood"
            aria-label={note + " · Clear mood"}
          >
            {note}
          </ContextPill>
        )}
        <FloatingDock className="cn-actions" expanded={entry && suggest}>
          {suggest ? (
            <>
              {!entry && (
                <Button kind="quiet" onClick={() => deal(mood)}>
                  <Shuffle />
                  Shuffle
                </Button>
              )}
              <Composer
                {...draft}
                expandable
                label="Movie mood"
                placeholder="Try funny animals or space…"
                trigger={
                  <>
                    <Sparkles />
                    Set a mood
                  </>
                }
                onSend={deal}
                onExpandedChange={expand}
              />
            </>
          ) : (
            <Button kind="quiet" onClick={() => open("search")}>
              <Search />
              Find a movie
            </Button>
          )}
        </FloatingDock>
      </DockGroup>
      <span className="ply-sr" role="status">
        {suggest
          ? picks.map((f) => f.title).join(", ")
          : list + " · " + library.length}
      </span>
      {dialog === "search" ? (
        <SurfaceStack
          key="search"
          title="Find a movie"
          description="Search the sample catalog by title or mood."
          stack={stack}
        >
          <AsyncSearchPicker
            autoFocus
            label="Movie search"
            query={query}
            onQueryChange={searchFor}
            minLength={0}
            placeholder="Title or mood"
            search={lookup}
            itemKey={(f) => f.id}
            onChoose={open}
            renderItem={(f) => (
              <Entity
                name={f.title}
                detail={f.genre}
                leading={
                  <ImageFrame
                    style={{ width: 38 }}
                    ratio="2/3"
                    src={f.src}
                    alt=""
                  />
                }
              />
            )}
          />
        </SurfaceStack>
      ) : (
        dialog && (
          <SurfaceStack
            key={dialog.id}
            title={dialog.title}
            stack={stack}
            footer={
              <>
                {bookmark(dialog)}
                <Button
                  kind="solid"
                  onClick={() => {
                    track(
                      seen.includes(dialog.id)
                        ? seen.filter((id) => id !== dialog.id)
                        : [dialog.id, ...seen],
                    );
                    tab("Watched");
                    open(null);
                  }}
                >
                  {seen.includes(dialog.id) ? (
                    "Remove from watched"
                  ) : (
                    <>
                      <Check />
                      Mark watched
                    </>
                  )}
                </Button>
              </>
            }
          >
            <div className="cn-detail">
              <ImageFrame
                src={dialog.src}
                ratio="2/3"
                alt={dialog.title}
                glow
              />
              <p>
                {dialog.genre} ·{" "}
                {seen.includes(dialog.id) ? "Watched" : "Not watched"}
              </p>
              <small>Demo only · Changes reset on reload</small>
            </div>
          </SurfaceStack>
        )
      )}
    </AppViewport>
  );
}
