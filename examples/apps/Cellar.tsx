import { useState, useRef } from "react";
import {
  Palette,
  Hero,
  Spotlight,
  Display,
  Heading,
  Overline,
  Prose,
  DataText,
  Divider,
  Metadata,
  MediaList,
  LedgerRow,
  Button,
  useFormState,
  useUndo,
  UndoAction,
  CollectionView,
  ActionBar,
  Icon,
  Meter,
  RadarChart,
  ImageFrame,
  Dialog,
  Surface,
} from "@davekilljoy/plyui/react";
import bottleArt from "./assets/harbour.svg";
import records from "./ledger.json";
import "./cellar.css";
const palette = {
  background: "#121416",
  panel: "#1c1f22",
  ink: "#f3f4f5",
  accent: "#efb366",
  display: "Fraunces,Georgia,serif",
  reading: "Newsreader,Georgia,serif",
  overrides: {
    "--ply-bg": "#121416",
    "--ply-panel": "#1c1f22",
    "--ply-fg": "#f3f4f5",
    "--ply-muted": "#a1a7ad",
    "--ply-line": "#373c42",
    "--ply-accent": "oklch(0.82 0.12 74)",
    "--ply-solid": "var(--ply-accent)",
    "--ply-on-solid": "var(--ply-bg)",
    "--ply-reading-ink": "#c4c9ce",
    "--ply-good": "oklch(0.80 0.08 152)",
    "--ply-bad": "oklch(0.72 0.12 38)",
    "--gold": "oklch(0.86 0.10 86)",
    "--ply-row-time": "550ms",
  },
};
type Bottle = (typeof records)[number];
type Entry = { name: string; record?: Bottle; source?: string };
const axes = Object.keys(records[0].vector) as (keyof Bottle["vector"])[];
const names: Record<string, string> = {
  Body: "body",
  Sweet: "sweetness",
  Smoky: "smoke",
  Medicinal: "maritime notes",
  Tobacco: "tobacco",
  Honey: "honey",
  Spicy: "spice",
  Winey: "wine",
  Nutty: "nuts",
  Malty: "malt",
  Fruity: "fruit",
  Floral: "floral notes",
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const number = (n: number) => String(n).padStart(3, "0");
function Profile({ bottles }: { bottles: Bottle[] }) {
  const values = axes.map(
    (a) =>
      Math.round(
        (10 * bottles.reduce((sum, b) => sum + b.vector[a], 0)) /
          bottles.length,
      ) / 10,
  );
  const [a, b, c] = axes
    .map((key, i) => ({ key, value: values[i] }))
    .sort((x, y) => y.value - x.value);
  return (
    <section className="house" aria-label="House profile">
      <RadarChart
        label="House profile, out of four"
        values={values}
        max={4}
        labels={axes}
        vertex="var(--gold)"
      />
      <div className="house-index">
        <Metadata>
          <Overline>House profile</Overline>
          <span>Scale 0–4</span>
        </Metadata>
        <Prose>
          <em>{names[a.key][0].toUpperCase() + names[a.key].slice(1)}</em> leads
          the house, with <em>{names[b.key]}</em> and <em>{names[c.key]}</em>{" "}
          close behind.
        </Prose>
        <div className="axis-index">
          {axes.map((axis, i) => (
            <Meter
              key={axis}
              label={axis}
              value={values[i]}
              max={4}
              precision={1}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
function Notes({ b }: { b: Bottle }) {
  return (
    <div className="tasting">
      {b.colour && (
        <Prose>
          <em>{b.colour}</em>
        </Prose>
      )}
      {(["nose", "palate", "finish"] as const).map((key) => (
        <Prose key={key}>
          <Overline>{key}</Overline>
          <span>{b[key]}</span>
        </Prose>
      ))}
    </div>
  );
}
function Source({ url }: { url: string }) {
  return (
    <a href={url} rel="noreferrer" target="_blank">
      Demo data <Icon name="ArrowUpRight" size={13} />
    </a>
  );
}
export default function Cellar() {
  const [entries, set] = useState<Entry[]>(() =>
    records.slice(0, 5).map((record) => ({ name: record.name, record })),
  );
  const [query, type] = useState(""),
    [status, say] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const undo = useUndo();
  const bottles = entries.flatMap((e) => (e.record ? [e.record] : []));
  const form = useFormState(async (data, signal) => {
    const name = String(data.get("bottle")).trim();
    if (!name) return "Enter a bottle name.";
    const record = records.find((b) => norm(b.name) === norm(name));
    if (entries.some((e) => norm(e.name) === norm(name))) {
      return { field: "bottle", message: "Already in the ledger." };
    }
    const closest = records.find((b) =>
      norm(name).startsWith(norm(b.name.split(" ")[0])),
    );
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 430);
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
    if (signal.aborted) return;
    undo.clear();
    set((old) => [
      { name: record?.name ?? name, record, source: closest?.source },
      ...old,
    ]);
    type("");

    say(
      record
        ? "Added to the house profile."
        : "Unverified · excluded from the house profile.",
    );
    input.current?.focus();
  });
  const busy = form.pending;
  return (
    <Palette recipe={palette} className="cellar">
      <Hero>
        <Spotlight at="40% 0%" color="#b5caf0" strength={0.046} />
        <main className="folio">
          <Metadata className="imprint">
            <Overline>Whisky tasting ledger</Overline>
            <Overline>
              Vol. 01 &nbsp; / &nbsp; {number(bottles.length)} profiled
            </Overline>
          </Metadata>
          <div className="mast">
            <div>
              <Display>
                Cellar<span>.</span>
              </Display>
              <Prose>
                <em>Three friends, one whisky shelf.</em>
              </Prose>
            </div>
            <form ref={form.ref} aria-busy={busy}>
              <label htmlFor="accession">
                <Overline>Add a bottle</Overline>
              </label>
              <ActionBar label="Bottle entry" className="line">
                <input
                  id="accession"
                  name="bottle"
                  ref={input}
                  list="expressions"
                  maxLength={100}
                  className="ply-input"
                  value={query}
                  readOnly={busy}
                  placeholder="Try Willow 10"
                  onChange={(e) => {
                    type(e.target.value);
                    say("");
                  }}
                />
                <datalist id="expressions">
                  {records
                    .filter((r) => !bottles.includes(r))
                    .map((r) => (
                      <option key={r.name} value={r.name} />
                    ))}
                </datalist>
                <Button type="submit" disabled={!query.trim() || busy}>
                  <Icon name="Plus" size={15} />
                  {busy ? "Resolving…" : "Add"}
                </Button>
              </ActionBar>
              <DataText role="status">{form.error || status}</DataText>
            </form>
          </div>
          <Divider double />
          {bottles.length > 0 ? (
            <Profile bottles={bottles} />
          ) : (
            <Prose className="blank">
              <em>
                Add a bottle with matching notes to see the shape of your house
                profile.
              </em>
            </Prose>
          )}
          <Divider double />
          <div className="collection-title">
            <Heading>Collection</Heading>
            <DataText>
              {number(entries.length)}{" "}
              {entries.length === 1 ? "entry" : "entries"}
            </DataText>
          </div>
          <UndoAction history={undo} />
          <CollectionView
            count={entries.length}
            empty="Your ledger is empty."
            emptyAction={
              <Button onClick={() => input.current?.focus()}>
                Add a bottle
              </Button>
            }
          >
            <MediaList aria-label="Collection">
              {entries.map(({ record: b, name, source }, i) => (
                <LedgerRow
                  key={name}
                  number={number(entries.length - i)}
                  order={i}
                  action={
                    <Button
                      kind="quiet"
                      data-icon
                      aria-label={"Remove " + name}
                      onClick={() => {
                        const removed = entries[i];
                        set(entries.filter((e) => e.name !== name));
                        undo.offer("Entry removed", () =>
                          set((current) =>
                            current.some((e) => norm(e.name) === norm(name))
                              ? current
                              : [
                                  ...current.slice(0, i),
                                  removed,
                                  ...current.slice(i),
                                ],
                          ),
                        );
                        say("Removed " + name + ".");
                        input.current?.focus({ preventScroll: true });
                      }}
                    >
                      <Icon name="X" />
                    </Button>
                  }
                  meta={
                    b ? (
                      <>
                        <RadarChart
                          compact
                          label={name}
                          values={axes.map((a) => b.vector[a])}
                          max={4}
                          vertex="var(--gold)"
                        />
                        <Metadata>
                          <Source url={b.source} />
                          <span>{b.vectorSource} profile</span>
                        </Metadata>
                      </>
                    ) : source ? (
                      <Metadata>
                        <a href={source} target="_blank" rel="noreferrer">
                          Closest source <Icon name="ArrowUpRight" size={13} />
                        </a>
                      </Metadata>
                    ) : null
                  }
                >
                  <div className="bottle-title">
                    <Heading as="h3">
                      {b === records[0] ? (
                        <Dialog
                          title={name}
                          trigger={
                            <>
                              {name}
                              <Icon name="Maximize" size={14} />
                            </>
                          }
                          triggerProps={{ kind: "quiet" }}
                        >
                          <Surface>
                            <ImageFrame
                              src={bottleArt}
                              alt="Illustrated Harbour 16 bottle"
                              ratio="1.2"
                              fit="contain"
                              glow
                              fade="bottom"
                            />
                          </Surface>
                          <Notes b={b} />
                        </Dialog>
                      ) : (
                        name
                      )}
                    </Heading>
                    <Overline data-trust={b?.trust ?? "Unverified"}>
                      {b?.trust ?? "Unverified"}
                    </Overline>
                  </div>
                  {b ? (
                    <Notes b={b} />
                  ) : (
                    <Prose>
                      <em>
                        No exact expression in the local sample. This entry has
                        no tasting profile.
                      </em>
                    </Prose>
                  )}
                </LedgerRow>
              ))}
            </MediaList>
          </CollectionView>
          <Divider />
          <Metadata className="colophon">
            <span>Cellar · Local preview</span>
            <span>
              Fictional tasting notes · Demo profiles · Session only
            </span>
          </Metadata>
        </main>
      </Hero>
    </Palette>
  );
}
