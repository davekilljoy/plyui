import { useState } from "react";
import {
  SurfaceStack,
  NavigationRail,
  AppShell,
  SearchPicker,
  Entity,
  Avatar,
  ComparisonBar,
  SelectionBoard,
  Button,
  ToggleAction,
  useShortcuts,
  SaveBar,
  ConfirmAction,
  useCollection,
  CollectionView,
  GroupedList,
  ActiveFilters,
  AdaptiveToolbar,
  RadioGroup,
  DataTable,
  AnimatedNumber,
  Sparkline,
  AreaChart,
  ScrollArea,
  StickyFooter,
  StickyHeader,
  ScrollProgress,
  Select,
  Disclosure,
  type DataColumn,
  type TableQuery,
  useViewState,
  useSurfaceStack,
} from "@davekilljoy/plyui/react";
import {
  Users,
  Swords,
  Trophy,
  Star,
  ArrowLeftRight,
  Layers,
  Search,
  ChevronRight,
  Sun,
  Moon,
  Menu,
  Activity,
  Flame,
  Globe2,
  ArrowRight,
  TrendingUp,
  CircleAlert,
  PanelLeft,
  Check,
  ListFilter,
} from "lucide-react";
import {
  players as all,
  teams,
  records,
  prospects,
  type Player,
} from "./gridData";
import { landscapeUrl } from "./gridLandscape";
import "./gridiron.css";
const links = [
  ["My team", Users],
  ["Matchup", Swords],
  ["Standings", Trophy],
  ["Players", Globe2],
  ["Watchlist", Star],
  ["Signals", Activity],
  ["Trade lab", ArrowLeftRight],
  ["Draft room", Layers],
] as const;
const positions = ["All", "QB", "RB", "WR", "TE"];
const points = (x: number) => x.toFixed(1);
const val = (group: Player[], stat: "value" | "proj") =>
  group.reduce((s, p) => s + p[stat], 0);
const rival = all.slice(15, 23);
const signals = [
  [
    2,
    "Usage spike",
    "Gibbs took 72% of backfield touches, up from 55% last week.",
    "2h",
  ],
  [
    4,
    "Practice update",
    "Lamb was limited on Thursday. Check his status before kickoff.",
    "4h",
  ],
  [
    8,
    "Value rising",
    "Maye gained three dynasty points over the last seven days.",
    "1d",
  ],
  [
    11,
    "Target share",
    "Olave saw nine targets in his last game, three more than his season average.",
    "2d",
  ],
] as const;
function Pine() {
  return (
    <svg viewBox="0 0 80 88" aria-hidden="true" className="pine">
      <path
        d="M40 3 75 16v29q0 24-35 40Q5 69 5 45V16Z"
        stroke="#f5f5d6"
        strokeWidth="4"
        fill="#113c33"
      />
      <path
        d="m40 9 29 11v26Q69 64 40 78 11 64 11 46V20Z"
        stroke="#b4ce92"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        fill="#faffdf"
        d="m40 15-13 19 7-2-13 16 10-3-14 15 20-4v12l3 4 3-4V56l20 4-14-15 10 3-13-16 7 2Z"
      />
      <path fill="#92c09e" d="M40 16v40l22 4-15-9 6 1-10-12 9 3-10-15 5 2Z" />
      <path
        fill="#f5bd69"
        d="m21 26 1.5 4L27 31l-4.5 1.5L21 37l-1.5-4.5L15 31l4.5-1zm38 0 1.5 4L65 31l-4.5 1.5L59 37l-1.5-4.5L53 31l4.5-1z"
      />
    </svg>
  );
}
function Badge({ team }: { team: number }) {
  return team === 0 ? (
    <Pine />
  ) : (
    <span
      className="g-badge"
      style={{
        background: ["", "#ac4222", "#146587", "#6d56aa", "#985220", "#137864"][
          team % 5 || 5
        ],
      }}
    >
      {team === 1 ? <Flame /> : teams[team][0]}
    </span>
  );
}
function Face({ p }: { p: Player }) {
  return (
    <Avatar
      className="g-face"
      data-position={p.pos}
      name={p.name}
      src={p.img}
    />
  );
}
function Person({ p }: { p: Player }) {
  return (
    <Entity
      className="g-person"
      leading={<Face p={p} />}
      name={p.name}
      detail={
        <>
          {p.team} · {p.pos}
          {p.id === 4 && <b> Q</b>}
          {p.id === 14 && <b> IR</b>}
        </>
      }
    />
  );
}
function Draft({
  picks,
  pick,
}: {
  picks: number[];
  pick: (p: number[]) => void;
}) {
  const [pos, set] = useState("All");
  const next = picks.length;
  const board = prospects.map((name, i) => ({
    name,
    i,
    pos: ["WR", "RB", "QB", "TE", "WR"][i % 5],
    grade: (96 - i * 1.7).toFixed(1),
  }));
  const pool = useCollection(
    board.filter((p) => !picks.includes(p.i)),
    { filter: (p) => pos === "All" || p.pos === pos },
  );
  const slot = (n: number) =>
    Math.floor(n / 10 + 1) + "." + String((n % 10) + 1).padStart(2, "0");
  return (
    <div className="g-columns">
      <section className="g-card">
        <div className="g-between">
          <h2>Rookie board</h2>
          <Button disabled={!next} onClick={() => pick(picks.slice(0, -1))}>
            Undo pick
          </Button>
        </div>
        <RadioGroup
          segmented
          label="Draft position"
          options={positions}
          value={pos}
          onChange={set}
        />
        <ScrollArea
          style={{ height: "min(62dvh,640px)" }}
          label="Rookie board"
          fade="both"
          fadeSize="sm"
        >
          <StickyHeader>
            <strong>
              {next === 20
                ? "Draft complete"
                : slot(next) + " · " + teams[(next + 3) % 10]}
            </strong>
            {next < 20 && <small>On the clock</small>}
          </StickyHeader>
          <ScrollProgress />
          <CollectionView
            count={pool.count}
            total={pool.total}
            filtered={pos !== "All"}
            empty="Draft complete"
            noMatches="No prospects left at this position."
            onReset={() => set("All")}
          >
            {pool.items.map((p) => (
              <div className="line g-entry" key={p.i}>
                <span className="g-pos" data-position={p.pos}>
                  {p.pos}
                </span>
                <strong className="grow">{p.name}</strong>
                <span>{p.grade}</span>
                <Button
                  size="sm"
                  aria-label={"Draft " + p.name}
                  onClick={() => pick([...picks, p.i])}
                >
                  Draft
                </Button>
              </div>
            ))}
          </CollectionView>
          <StickyFooter>
            <small>{next} of 20 selected</small>
            <ConfirmAction
              trigger="Reset mock"
              title="Reset mock draft?"
              triggerProps={{ kind: "quiet", disabled: !next }}
              confirmLabel="Reset draft"
              onConfirm={() => pick([])}
            >
              Clear all picks and return every prospect to the board.
            </ConfirmAction>
          </StickyFooter>
        </ScrollArea>
      </section>
      <section className="g-card">
        <h2>Pick history</h2>
        {!next && (
          <p>
            Portland picks at 1.08 and 2.08. Select prospects for each team to
            see who falls to you.
          </p>
        )}
        <GroupedList
          label="Draft rounds"
          items={picks.map((i, n) => ({ i, n }))}
          itemKey={(p) => p.i}
          groupBy={(p) => "Round " + (1 + Math.floor(p.n / 10))}
          renderItem={({ i, n }) => (
            <div className="g-entry" key={i}>
              <small>
                {slot(n)} · {teams[(n + 3) % 10]}
              </small>
              <strong>{prospects[i]}</strong>
            </div>
          )}
        />
      </section>
    </div>
  );
}
function Trade({ ids, set }: { ids: number[]; set: (ids: number[]) => void }) {
  const sides = [all.slice(0, 15), rival];
  return (
    <section className="g-card">
      <SelectionBoard
        selected={ids}
        onChange={set}
        stickyOffset="var(--gridiron-header)"
        groups={sides.map((side, i) => {
          const label = i ? "Receive" : "Send";
          return {
            label,
            title: label + " · " + teams[i],
            items: side.map((p) => ({
              id: p.id,
              label: p.name,
              amount: p.value,
              leading: <Face p={p} />,
            })),
          };
        })}
        header={([a, b]) => (
          <>
            {" "}
            <div className="g-between">
              <h2>
                {!a || !b
                  ? "Build a trade"
                  : a === b
                    ? "Even exchange"
                    : (b > a ? "Portland" : "Austin") +
                      " gains " +
                      Math.abs(a - b) +
                      " points"}
              </h2>
              <Button onClick={() => set([])} disabled={!ids.length}>
                Clear
              </Button>
            </div>
            <p>
              Compare the total dynasty value of each package. This simulation
              stays local.
            </p>
          </>
        )}
      />
    </section>
  );
}
export default function Gridiron() {
  const [page, route] = useState("My team"),
    [theme, toggle] = useState("light");
  const stack = useSurfaceStack<string>(),
    panel = stack.current;
  function open(name: string) {
    if (name) stack.push(name);
    else stack.clear();
  }
  const [search, searchFor] = useState(""),
    [player, inspect] = useState(all[0]);
  const [lineup, edit] = useState(all.slice(0, 8)),
    [watch, save] = useState([8, 15, 24]),
    [section, pick] = useState("Starters"),
    [pos, filter] = useViewState(page, "All"),
    [query, changeQuery] = useViewState<TableQuery>(page, {
      search: "",
      page: 0,
      direction: "asc",
    }),
    [trade, offer] = useState<number[]>([]);
  const [picks, draft] = useState<number[]>([]);
  const [manager, view] = useState(0),
    [pending, stage] = useState(lineup);
  const roster = all.slice(0, 15),
    bench = roster.filter((p) => p.proj && !lineup.includes(p));
  const projected = val(lineup, "proj"),
    against = val(rival, "proj"),
    chance = Math.min(
      95,
      Math.max(5, Math.round(50 + (projected - against) * 1.6)),
    );
  const home = page === "My team",
    isPlayers = page === "Players",
    isWatch = page === "Watchlist";
  function go(name: string) {
    route(name);
    open("");
    pick("Starters");
    window.scrollTo(0, 0);
  }
  function show(p: Player) {
    inspect(p);
    open("Player profile");
  }
  function find() {
    searchFor("");
    open("Search players");
  }
  function star(p: Player) {
    save(
      watch.includes(p.id) ? watch.filter((i) => i !== p.id) : [...watch, p.id],
    );
  }
  useShortcuts({ "mod+k": find }, undefined, !panel);
  const rows = home
    ? section === "Starters"
      ? lineup
      : section === "Bench"
        ? bench
        : section === "IR"
          ? [all[14]]
          : roster
    : isWatch
      ? all.filter((p) => watch.includes(p.id))
      : all;
  const actions = (p: Player) => (
    <ToggleAction
      aria-label={(watch.includes(p.id) ? "Unwatch " : "Watch ") + p.name}
      pressed={watch.includes(p.id)}
      onChange={() => star(p)}
      focusFallback={() =>
        document.querySelector<HTMLElement>(".g-table button,.g-table input")
      }
    >
      <Star fill={watch.includes(p.id) ? "currentColor" : "none"} />
    </ToggleAction>
  );
  const columns: DataColumn<Player>[] = [
    {
      name: "Pos",
      value: (p) => p.pos,
      sortable: false,
      width: 56,
      render: (p) => (
        <span className="g-pos" data-position={p.pos}>
          {p.pos}
        </span>
      ),
    },
    {
      name: "Player",
      value: (p) => p.name,
      render: (p) => (
        <Button className="g-player" kind="quiet" onClick={() => show(p)}>
          <Person p={p} />
        </Button>
      ),
    },
    { name: "Age", value: (p) => p.age, width: 64, priority: "tertiary" },
    {
      name: "Opp",
      value: (p) => p.opp,
      width: 76,
      priority: "tertiary",
      sortable: false,
    },
    {
      name: "Trend",
      value: (p) => p.change,
      width: 100,
      priority: "secondary",
      render: (p) => (
        <Sparkline
          className="g-spark"
          values={p.trend}
          label={p.name + " value trend"}
          color={p.change > 0 ? "var(--g-green)" : "var(--g-red)"}
        />
      ),
    },
    {
      name: "Value",
      value: (p) => p.value,
      width: 76,
      priority: "secondary",
      align: "end",
      render: (p) => <b>{p.value}</b>,
    },
    {
      name: "Proj",
      value: (p) => p.proj,
      width: 69,
      align: "end",
      render: (p) => <strong>{points(p.proj)}</strong>,
    },
    {
      name: "Watch",
      header: <span className="ply-sr">Watch</span>,
      value: (p) => p.id,
      width: 48,
      priority: "secondary",
      sortable: false,
      render: actions,
    },
  ];
  function clearFilters() {
    filter("All");
    changeQuery({ ...query, page: 0, search: "" });
  }
  const reset = (
    <Button size="sm" onClick={clearFilters}>
      Clear filters
    </Button>
  );
  const table = (
    <div className="g-table">
      <ActiveFilters
        filters={
          pos === "All"
            ? []
            : [{ id: "position", label: pos, remove: () => filter("All") }]
        }
      />
      <DataTable
        compact
        label={page + " players"}
        rows={rows.filter((p) => pos === "All" || p.pos === pos)}
        rowKey={(p) => p.id}
        columns={columns}
        searchable={isPlayers}
        query={query}
        onQueryChange={changeQuery}
        pageSize={home ? 16 : 12}
        noMatches={<>No matching players. {reset}</>}
        empty={
          isWatch && !rows.length ? (
            <>
              Star players to watch them here.{" "}
              <Button size="sm" onClick={() => go("Players")}>
                Browse players
              </Button>
            </>
          ) : (
            <>No players at this position. {reset}</>
          )
        }
      />
    </div>
  );
  const groups = ["League", "Scouting", "Tools"].map((label, i) => ({
    label,
    items: links.slice(i * 3, i * 3 + 3).map(([name, Icon]) => ({
      id: name,
      label: name,
      icon: <Icon />,
      badge: name === "Watchlist" ? watch.length : null,
    })),
  }));
  const hero = (
    <div className="g-hero" style={{ backgroundImage: landscapeUrl }}>
      <div className="line">
        <Pine />
        <div>
          <div className="g-kicker">Pacific Dynasty</div>
          <h1>Portland Pines</h1>
        </div>
      </div>
      <div className="g-stats">
        {[
          ["Record", "9–5"],
          ["Standing", "3rd"],
          ["Points for", "1,984.6"],
          ["Roster value", val(roster, "value").toLocaleString("en-US")],
        ].map(([s, v]) => (
          <div key={s}>
            <small>{s}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
    </div>
  );
  const matchup = (
    <section className="g-card g-match">
      <div className="g-between">
        <h2>{home ? "Week 15 matchup" : "Week 15 projections"}</h2>
        {home && (
          <Button
            kind="quiet"
            data-icon=""
            aria-label="View matchup"
            onClick={() => go("Matchup")}
          >
            <ArrowRight />
          </Button>
        )}
      </div>
      <div className="g-duel">
        <div>
          <Pine />
          Pines
          <strong>
            <AnimatedNumber value={projected} format={points} />
          </strong>
        </div>
        <small>vs</small>
        <div>
          <Badge team={1} />
          Outlaws<strong>{points(against)}</strong>
        </div>
      </div>
      <ComparisonBar start={chance} end={100 - chance} />
      <div className="g-between">
        <b>{chance}%</b>
        <small>Win probability</small>
        <b>{100 - chance}%</b>
      </div>
    </section>
  );
  const feed = (
    <section className="g-card g-feed">
      <div className="g-between">
        <h2>Roster signals</h2>
        {home && (
          <Button
            kind="quiet"
            data-icon=""
            aria-label="All signals"
            onClick={() => go("Signals")}
          >
            <ArrowRight />
          </Button>
        )}
      </div>
      {signals.slice(0, home ? 3 : 4).map(([i, t, desc, when]) => (
        <Button key={i} kind="quiet" onClick={() => show(all[i])}>
          <span className="g-signal">
            {i === 4 ? <CircleAlert /> : <TrendingUp />}
          </span>
          <span className="grow">
            <strong>{all[i].name}</strong>
            <small>{home ? t : desc}</small>
          </span>
          <small>{when}</small>
        </Button>
      ))}
    </section>
  );
  return (
    <div className="gridiron" data-theme={theme}>
      <AppShell
        className="g-shell"
        navigation={{
          title: "Navigation",
          openLabel: "Open navigation",
          toggleLabel: "Toggle sidebar",
          trigger: <PanelLeft />,
          sheetTrigger: <Menu />,
          collapseAt: 900,
          collapsible: true,
          railWidth: 72,
          width: "var(--side)",
          content: ({ compact, close }) => (
            <>
              <div className="g-brand">
                <svg viewBox="0 0 36 30" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M9 2h26l-3 7H13l-5 12h12l1.5-4h-8l2.4-5.5h15L24 28H-1Z"
                  />
                </svg>
                {!compact && <strong>Gridiron</strong>}
              </div>

              {!compact && (
                <Button
                  className="g-league"
                  onClick={() => {
                    close();
                    go("Standings");
                  }}
                >
                  <span>PD</span>
                  <div>
                    Pacific Dynasty<small>10 teams · PPR</small>
                  </div>
                  <ChevronRight />
                </Button>
              )}
              <NavigationRail
                label="League navigation"
                groups={groups}
                compact={compact}
                current={page}
                onSelect={(name) => {
                  close();
                  go(name);
                }}
              />
              <div className="g-account line">
                <span>AM</span>
                {!compact && (
                  <div>
                    Alex Morgan<small>Demo league</small>
                  </div>
                )}
              </div>
            </>
          ),
        }}
      >
        {({ navigationToggle }) => (
          <div className="g-work">
            <header>
              {navigationToggle}
              <span className="g-crumb">Pacific Dynasty</span>
              <ChevronRight />
              <strong>{page}</strong>
              <div className="grow" />
              <AdaptiveToolbar label="League tools" className="g-actions">
                <Button
                  data-priority="10"
                  kind="quiet"
                  className="g-search"
                  title="Search players"
                  aria-keyshortcuts="Control+k Meta+k"
                  onClick={find}
                >
                  <Search />
                  <span>Search players</span>
                  <kbd>
                    {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} K
                  </kbd>
                </Button>
                <Button
                  data-icon=""
                  kind="quiet"
                  aria-label="Change theme"
                  onClick={() => toggle(theme === "dark" ? "light" : "dark")}
                >
                  {theme === "light" ? <Moon /> : <Sun />}
                </Button>
              </AdaptiveToolbar>
            </header>
            <main key={page} className="lift">
              {home ? (
                hero
              ) : (
                <div className="g-title">
                  <small>Pacific Dynasty · Week 15</small>
                  <h1>{page}</h1>
                </div>
              )}
              {home && (
                <div className="g-columns">
                  <section className="g-roster">
                    <div className="g-between">
                      <h2>
                        Roster <small>{roster.length}</small>
                      </h2>
                      <Button
                        kind="solid"
                        onClick={() => {
                          stage(lineup);
                          open("Edit lineup");
                        }}
                      >
                        <ArrowLeftRight />
                        Edit lineup
                      </Button>
                    </div>
                    <div className="g-between g-tools">
                      <RadioGroup
                        label="Roster group"
                        options={["Starters", "Bench", "IR", "All"]}
                        segmented
                        value={section}
                        onChange={pick}
                      />
                      <Button
                        onClick={() => open("Filter positions")}
                        aria-label="Filter positions"
                      >
                        <ListFilter />
                        {pos === "All" ? "Filter" : pos}
                      </Button>
                    </div>
                    {table}
                  </section>
                  <div className="g-rail">
                    {matchup}
                    {feed}
                    <section className="g-card">
                      <div className="g-between">
                        <h2>Draft capital</h2>
                        <Button
                          kind="quiet"
                          data-icon=""
                          aria-label="Open draft"
                          onClick={() => go("Draft room")}
                        >
                          <ArrowRight />
                        </Button>
                      </div>
                      <p>2027 · Picks 1.08 and 2.08</p>
                    </section>
                  </div>
                </div>
              )}
              {(isPlayers || isWatch) && (
                <>
                  <div className="g-between g-tools">
                    <RadioGroup
                      label="Position"
                      options={positions}
                      value={pos}
                      onChange={filter}
                      segmented
                    />
                  </div>
                  {table}
                </>
              )}
              {page === "Matchup" && (
                <div className="g-columns">
                  <div className="g-card">
                    <div className="g-between">
                      <h2>Head to head</h2>
                      <Button
                        onClick={() => {
                          stage(lineup);
                          open("Edit lineup");
                        }}
                      >
                        Edit lineup
                      </Button>
                    </div>
                    {lineup.map((p, i) => (
                      <div key={p.id} className="g-vs">
                        {[p, rival[i]].map((q) => (
                          <Button
                            key={q.id}
                            kind="quiet"
                            onClick={() => show(q)}
                          >
                            <Person p={q} />
                            <strong>{points(q.proj)}</strong>
                          </Button>
                        ))}
                      </div>
                    ))}
                  </div>
                  {matchup}
                </div>
              )}
              {page === "Standings" && (
                <section className="g-card">
                  {teams
                    .map((team, i) => ({ team, i, w: records[i] }))
                    .sort((a, b) => b.w - a.w)
                    .map(({ team, i, w }, j) => (
                      <Button
                        className="g-standing"
                        key={i}
                        kind="quiet"
                        onClick={() => {
                          view(i);
                          open("Team summary");
                        }}
                      >
                        <small>{j + 1}</small>
                        <Badge team={i} />
                        <strong className="grow">{team}</strong>
                        {w}–{14 - w}
                        <ChevronRight />
                      </Button>
                    ))}
                </section>
              )}
              {page === "Signals" && feed}
              {page === "Trade lab" && <Trade ids={trade} set={offer} />}
              {page === "Draft room" && <Draft picks={picks} pick={draft} />}
            </main>
          </div>
        )}
      </AppShell>

      {panel && (
        <SurfaceStack
          key={panel}
          title={panel}
          stack={stack}
          sheet={
            !["Search players", "Filter positions", "Team summary"].includes(
              panel,
            )
          }
          footer={
            panel === "Edit lineup" ? (
              <SaveBar
                label="Save lineup"
                onCancel={() => open("")}
                onSave={() => {
                  edit(pending);
                  open("");
                  pick("Starters");
                  filter("All");
                }}
              >
                <strong className="grow">
                  {points(val(pending, "proj"))} projected
                </strong>
              </SaveBar>
            ) : panel === "Player profile" ? (
              <>
                {actions(player)}
                {player.id < 23 && (
                  <Button
                    kind="solid"
                    onClick={() => {
                      offer([player.id]);
                      go("Trade lab");
                    }}
                  >
                    Build trade
                    <ArrowRight />
                  </Button>
                )}
              </>
            ) : undefined
          }
        >
          {panel === "Team summary" && (
            <>
              <div className="line">
                <Badge team={manager} />
                <h2>{teams[manager]}</h2>
              </div>
              <p>
                {records[manager]} wins · {14 - records[manager]} losses ·{" "}
                {(1558 + records[manager] * 47.4).toFixed(1)} points for
              </p>
              {manager < 2 && (
                <Button onClick={() => go(manager ? "Matchup" : "My team")}>
                  {manager ? "Compare starters" : "View roster"}
                </Button>
              )}
            </>
          )}
          {panel === "Filter positions" && (
            <div className="g-options">
              {positions.map((x) => (
                <Button
                  key={x}
                  kind="quiet"
                  aria-pressed={x === pos}
                  onClick={() => {
                    filter(x);
                    open("");
                  }}
                >
                  {x === "All" ? "All positions" : x}
                  {pos === x && <Check />}
                </Button>
              ))}
            </div>
          )}
          {panel === "Search players" && (
            <SearchPicker
              autoFocus
              label="Find a player"
              query={search}
              onQueryChange={searchFor}
              placeholder="Name, team or position"
              items={all}
              itemKey={(p) => p.id}
              searchText={(p) => p.name + " " + p.team + " " + p.pos}
              renderItem={(p) => (
                <>
                  <Person p={p} />
                  <ChevronRight />
                </>
              )}
              onChoose={show}
              empty="No matching players."
            />
          )}
          {panel === "Player profile" && (
            <div className="g-profile">
              <div className="line">
                <Face p={player} />
                <div>
                  <h2>{player.name}</h2>
                  <small>
                    {player.team} · {player.pos} · Age {player.age}
                  </small>
                </div>
              </div>
              <div className="g-stats">
                <div>
                  <small>Week 15</small>
                  <strong>{points(player.proj)}</strong>
                </div>
                <div>
                  <small>Opponent</small>
                  <strong>{player.opp}</strong>
                </div>
                <div>
                  <small>Value</small>
                  <strong>{player.value}</strong>
                </div>
              </div>
              <h3>Dynasty value · 15 days</h3>
              <AreaChart
                label="Dynasty value"
                values={player.trend}
                labels={player.trend.map((_, i) => "Dec " + (i + 1))}
                color="var(--g-green)"
              />
              <p>
                {player.change > 0 ? "+" : ""}
                {player.change} points since Dec 1 ·{" "}
                {player.id < 15
                  ? teams[0]
                  : player.id < 23
                    ? teams[1]
                    : "Player pool"}
              </p>
              {signals
                .filter(([id]) => id === player.id)
                .map(([, title, desc]) => (
                  <Disclosure key={title} label={title} defaultOpen>
                    {desc}
                  </Disclosure>
                ))}
              <Disclosure label="Scoring notes">
                Projections use simulated full PPR scoring. Dynasty value is a
                sample long-term rating on a 100-point scale.
              </Disclosure>
            </div>
          )}
          {panel === "Edit lineup" && (
            <Lineup next={pending} roster={roster} set={stage} />
          )}
        </SurfaceStack>
      )}
    </div>
  );
}
function Lineup({
  next,
  roster,
  set,
}: {
  next: Player[];
  roster: Player[];
  set: (next: Player[]) => void;
}) {
  return (
    <>
      <p>
        Swap starters with eligible bench players. Your changes apply to this
        session.
      </p>
      {next.map((p, i) => (
        <div className="line g-entry" key={i}>
          <Face p={p} />
          <div className="grow">
            <Select
              label={
                (i >= 6 ? "Flex" : p.pos) +
                " · " +
                points(p.proj) +
                " projected"
              }
              value={p.id}
              onChange={(e) =>
                set(next.map((q, j) => (j === i ? all[+e.target.value] : q)))
              }
            >
              {roster
                .filter(
                  (q) =>
                    q === p ||
                    (!next.includes(q) &&
                      q.proj &&
                      (i >= 6 ? q.pos !== "QB" : p.pos === q.pos)),
                )
                .map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.name}
                  </option>
                ))}
            </Select>
          </div>
        </div>
      ))}
    </>
  );
}
