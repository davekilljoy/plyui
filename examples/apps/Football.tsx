import { useState } from "react";
import {
  Pager,
  RecordDialog,
  useViewState,
  type TableQuery,
  FilterBar,
  ActionBar,
  RadioGroup,
  DataTable,
  type DataColumn,
  AnimatedNumber,
} from "@davekilljoy/plyui/react";
import { Radio, Trophy } from "lucide-react";
import "./football.css";
const teams = ["Thunderbirds", "Night Wolves"];
const positions = ["QB", "RB", "RB", "WR", "WR", "TE", "FLEX", "K"];
type Player = [string, string, number, string, number, number];
const roster: Player[][] = [
  [
    ["Jalen Hurts", "PHI", 1, "#18736e", 24.8, 21.3],
    ["Josh Allen", "BUF", 17, "#3867c2", 22.14, 24.6],
  ],
  [
    ["Bijan Robinson", "ATL", 7, "#ba273e", 19.5, 18.5],
    ["Jahmyr Gibbs", "DET", 26, "#1f80c3", 14.4, 16.8],
  ],
  [
    ["James Cook", "BUF", 4, "#3867c2", 12.6, 14.2],
    ["Saquon Barkley", "PHI", 26, "#18736e", 18.2, 16.6],
  ],
  [
    ["Justin Jefferson", "MIN", 18, "#7960bf", 23.4, 17.3],
    ["CeeDee Lamb", "DAL", 88, "#55719a", 15.9, 18.1],
  ],
  [
    ["Puka Nacua", "LAR", 17, "#3859de", 14.2, 15.3],
    ["Malik Nabers", "NYG", 1, "#4059b7", 10.8, 14.2],
  ],
  [
    ["Trey McBride", "ARI", 85, "#c53447", 8.4, 11.9],
    ["Brock Bowers", "LV", 89, "#676976", 13.7, 12.8],
  ],
  [
    ["Ladd McConkey", "LAC", 15, "#298bd4", 11.3, 12.6],
    ["Tee Higgins", "CIN", 5, "#c54f19", 9.6, 12.3],
  ],
  [
    ["Brandon Aubrey", "DAL", 17, "#55719a", 9, 8.4],
    ["Jake Elliott", "PHI", 4, "#18736e", 6, 7.9],
  ],
];
function Jersey({ player: p }: { player: Player }) {
  return (
    <svg className="jersey" viewBox="0 0 50 48" aria-hidden="true">
      <path
        fill={p[3]}
        d="M17 3 6 8 0 20l9 5 3-5-1 24q14 4 28 0l-1-24 3 5 9-5-6-12-11-5q-8 7-16 0"
      />
      <path
        d="M17 3q8 14 16 0M3 15l8 4m28 0 8-4"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      />
      <text
        x="25"
        y="34"
        textAnchor="middle"
        fontFamily="Anton"
        fill="white"
        fontSize="18"
      >
        {p[2]}
      </text>
    </svg>
  );
}
function Crest({ side }: { side: number }) {
  return (
    <svg
      aria-hidden="true"
      className="crest"
      viewBox="0 0 110 100"
      fill="currentColor"
    >
      {side ? (
        <>
          <path d="m10 4 28 19 17-5 17 5 28-19-4 36 10 22-15-4 2 14-17-5-21 30-21-30-17 5 2-14-15 4 10-22Z" />
          <path
            fill="#181628"
            d="m19 17 15 12-13 4zm72 0L76 29l13 4zM22 40l25 9 4 17-20-12 11 2zm66 0L63 49l-4 17 20-12-11 2zM44 68h22L55 82z"
          />
        </>
      ) : (
        <>
          <path d="M0 9h68l32 23-61-9 29 17-46-5zm23 32 54 5-41 12zM40 64l39-16-15 17 12 2-31 30 9-24z" />
          <path d="m62 26 40 10 8 16-15-6-23 7 13-12z" />
          <path fill="#191c15" d="m77 31 17 6-9 1z" />
        </>
      )}
    </svg>
  );
}
const score = (n: number) => n.toFixed(2);
export default function Football() {
  const [week, set] = useState(8),
    [view, filter] = useViewState<string>(week, "Matchup", {
      namespace: "redzone.scoring",
      storage: "session",
      validate: (v): v is string => v === "Matchup" || v === "Projections",
    }),
    [query, changeQuery] = useViewState<TableQuery>(week + ":" + view, {
      search: "",
      direction: "asc",
      page: 0,
    });
  const stat = (p: Player) =>
    week === 8
      ? p[4]
      : Math.round(p[4] * (0.88 + 0.24 * Math.sin(week + p[2])) * 100) / 100;
  const totals = [0, 1].map((s) => roster.reduce((v, r) => v + stat(r[s]), 0));
  const chance = week === 8 ? 64 : totals[0] > totals[1] ? 100 : 0;
  function player(p: Player, s: number, i: number) {
    return (
      <RecordDialog
        title={p[0]}
        triggerProps={{ className: "player" }}
        trigger={
          <>
            <Jersey player={p} />
            <span>
              {p[0]}
              <small>
                {p[1]} &nbsp; · &nbsp;{" "}
                {week === 8 && i % 3 === 0 ? "4th QTR" : "Final"}
              </small>
            </span>
          </>
        }
      >
        <p>
          {teams[s]} · {positions[i]} · {p[1]} #{p[2]}
        </p>
        <p>
          Week {week} · {score(stat(p))} points
        </p>
        <p>{(stat(p) - p[5]).toFixed(2)} vs. projection</p>
        <p className="muted">Simulated PPR scoring</p>
      </RecordDialog>
    );
  }
  const rows = roster.map((pair, index) => ({
    pair,
    index,
    position: positions[index],
  }));
  type Row = (typeof rows)[number];
  const val = (p: Player) => (view === "Matchup" ? stat(p) : p[5]);
  const players = (s: number): DataColumn<Row> => ({
    name: teams[s],
    sortable: false,
    align: s ? "end" : "start",
    value: (r) => r.pair[s][0],
    render: (r) => player(r.pair[s], s, r.index),
  });
  const points = (s: number): DataColumn<Row> => ({
    name: teams[s] + " points",
    header: "Pts",
    id: "team-" + s,
    align: "center",
    width: "var(--stat-column)",
    value: (r) => val(r.pair[s]),
    render: (r) => <AnimatedNumber value={val(r.pair[s])} format={score} />,
    cellClass: (r) => (val(r.pair[s]) > val(r.pair[1 - s]) ? "lead" : ""),
  });
  const columns = [
    players(0),
    points(0),
    {
      name: "Pos",
      sortable: false,
      align: "center",
      width: "var(--stat-column)",
      value: (r) => r.position,
      render: (r) => <span>{r.position}</span>,
    },
    points(1),
    players(1),
  ] satisfies DataColumn<Row>[];
  return (
    <main className="zone">
      <header>
        <div className="line">
          <div className="wordmark grow">
            <i />
            REDZONE
          </div>
          <span className="line">
            <Trophy />
            Sunday Club
          </span>
          <b>DK</b>
        </div>
      </header>
      <section className="match">
        <ActionBar label="Scoring week" className="line match-tools">
          <Pager
            index={week - 1}
            count={8}
            onChange={(i) => set(i + 1)}
            label="Week"
            previous="Previous week"
            next="Next week"
          >
            <h1>Week {week}</h1>
          </Pager>
          <span className="grow" />
          <span className="line cap">
            <Radio />
            {week === 8 ? "Live matchup" : "Final score"}
          </span>
        </ActionBar>
        <section className="board">
          <div className="rivals">
            {[0, 1].map((s) => (
              <div key={s} className="club">
                <Crest side={s} />
                <div className="grow">
                  <h2>{teams[s]}</h2>
                  <small>{s ? "Jordan K." : "Robin M."}</small>
                </div>
                <AnimatedNumber value={totals[s]} format={score} />
              </div>
            ))}
            <span className="versus">VS</span>
          </div>
          <div className="odds">
            <div className="line">
              <b>{chance}%</b>
              <span className="cap grow">Win probability</span>
              <b>{100 - chance}%</b>
            </div>
            <div className="meter">
              <div style={{ width: chance + "%" }} />
            </div>
          </div>
        </section>
        <FilterBar label="Lineup view" className="line rosterbar">
          <h2 className="grow">Starting lineup</h2>
          <RadioGroup
            size="sm"
            segmented
            options={["Matchup", "Projections"]}
            label="Scoring"
            value={view}
            onChange={filter}
          />
        </FilterBar>
        <DataTable
          query={query}
          onQueryChange={changeQuery}
          compact
          searchable={false}
          label="Starting lineups"
          columns={columns}
          rows={rows}
          rowKey={(row) => row.index}
        />
        <p className="muted">Demo league · Simulated scores and rosters</p>
      </section>
    </main>
  );
}
