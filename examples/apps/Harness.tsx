import { useState, useEffect } from "react";
import {
  Button,
  DecisionCard,
  ActivityList,
  FollowLatest,
  GroupedList,
  Conversation,
  Message,
  Pill,
  InlineCard,
  Composer,
  useDraft,
  StreamActions,
  useStreamingChat,
  AppShell,
  CodeReview,
  type PatchFile,
  Disclosure,
  Badge,
} from "@davekilljoy/plyui/react";
import {
  PanelLeft,
  GitBranch,
  SquarePen,
  Check,
  Folder,
  ShieldCheck,
  Circle,
  Clock3,
  Files,
  ChevronRight,
} from "lucide-react";
import "./harness.css";
const files: PatchFile[] = [
  {
    path: "src/retry.ts",
    lines: [
      { text: "export async function send(job) {", kind: "context" },
      { text: "  return fetchJob(job)", kind: "remove" },
      { text: "  for (let i = 0; i < 3; i++) {", kind: "add" },
      { text: "    try {", kind: "add" },
      { text: "      return await fetchJob(job)", kind: "add" },
      { text: "    } catch (error) {", kind: "add" },
      { text: "      if (i === 2) throw error", kind: "add" },
      { text: "      await wait(250 * 2 ** i)", kind: "add" },
      { text: "    }", kind: "add" },
      { text: "  }", kind: "add" },
      { text: "}", kind: "context" },
    ],
  },
  {
    path: "src/retry.test.ts",
    lines: [
      { text: 'test("recovers on retry", async () => {', kind: "context" },
      { text: "  expect(calls).toBe(1)", kind: "remove" },
      { text: "  failOnce(503)", kind: "add" },
      { text: "  await send(job)", kind: "add" },
      { text: "  expect(calls).toBe(2)", kind: "add" },
      { text: "})", kind: "context" },
    ],
  },
  {
    path: "src/queue.ts",
    lines: [
      { text: 'import { parse } from "./format"', kind: "context" },
      { text: 'import { send } from "./legacy"', kind: "remove" },
      { text: 'import { send } from "./retry"', kind: "add" },
      { text: "export { send, parse }", kind: "context" },
    ],
  },
];
const sessions = [
  "Retry failed jobs",
  "Triage flaky tests",
  "Document the worker",
  "Review API limits",
  "Simplify queue metrics",
];
const history = [
  "",
  "Two tests share a fake timer. Reset the timer after each test.",
  "The worker reads from the queue, runs the job and acknowledges the result.",
  "The worker accepts 60 jobs per minute. Retry delays count toward that limit.",
  "Keep queue depth, oldest job age and retry count on the dashboard.",
];
function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
      <g fill="currentColor">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect
            key={i}
            x="11"
            y="0"
            width="6"
            height="12"
            rx="2"
            transform={"rotate(" + i * 60 + " 14 14)"}
          />
        ))}
      </g>
    </svg>
  );
}
export default function Harness() {
  const [active, open] = useState(0),
    [file, pick] = useState(files[0].path),
    [decision, answer] = useState(""),
    [titles, rename] = useState<Record<number, string>>({}),
    [newest, create] = useState(0);
  const draft = useDraft(active);

  const chat = useStreamingChat(async function* (_, signal) {
    const text =
      active === 0
        ? "This preview can review the three local changes. Open Changes to inspect the patch."
        : "Draft saved in this local session. No tools were called.";
    for (const word of text.split(" ")) {
      await new Promise((r) => setTimeout(r, 75));
      if (signal.aborted) return;
      yield word + " ";
    }
  }, String(active));
  const conversation = chat.turns;
  const task =
    active >= 0
      ? sessions[active]
      : conversation[0]?.prompt.slice(0, 24) || "New session";
  const run = () => {
    answer("running");
  };
  useEffect(() => {
    if (decision === "running") {
      const t = setTimeout(() => answer("passed"), 950);
      return () => clearTimeout(t);
    }
  }, [decision]);
  function sidebar() {
    return (
      <>
        <div className="line relay-logo">
          <Mark /> Relay
        </div>
        <Button
          className="new"
          onClick={(e) => {
            create(newest - 1);
            open(newest - 1);
            e.currentTarget.closest("dialog")?.close();
          }}
        >
          <SquarePen />
          New session
        </Button>
        <h2 className="line">
          <Folder /> task-runner
        </h2>
        <GroupedList
          label="Sessions"
          items={Array.from(
            { length: sessions.length - newest },
            (_, i) => newest + i,
          )}
          itemKey={(s) => s}
          groupBy={(s) => (s <= 0 ? "Recent" : "Earlier")}
          renderItem={(s) => (
            <button
              className="line thread"
              key={s}
              aria-pressed={active === s}
              onClick={(e) => {
                open(s);
                e.currentTarget.closest("dialog")?.close();
              }}
            >
              <Circle />
              <span className="grow">
                {s < 0 ? titles[s] || "New session" : sessions[s]}
              </span>
              <small>{s <= 0 ? "now" : ["", "2h", "4h", "1d", "2d"][s]}</small>
            </button>
          )}
        />
        <div className="grow" />
        <div className="line local">
          <ShieldCheck />
          Local simulation
        </div>
      </>
    );
  }
  const inspector = (
    <CodeReview files={files} value={file} onChange={pick}>
      {" "}
      <Disclosure label="Test output">
        <code>
          {decision === "passed"
            ? "12 passed · 0 failed"
            : decision === "running"
              ? "Running…"
              : "No tests run"}
        </code>
      </Disclosure>
    </CodeReview>
  );
  return (
    <main className="relay">
      <AppShell
        navigation={{
          title: "Sessions",
          content: sidebar(),
          trigger: <PanelLeft />,
          width: 236,
        }}
        detail={
          active === 0
            ? {
                title: "Review patch",
                content: inspector,
                trigger: <Files />,
                width: "max(345px,29%)",
                collapseAt: 1160,
                collapsible: true,
              }
            : undefined
        }
      >
        {({ navigationToggle, detailToggle }) => (
          <section className="desk">
            <header className="line">
              {navigationToggle}{" "}
              <div className="line project">
                task-runner <ChevronRight />
              </div>
              <h1 className="grow">{task}</h1>
              {detailToggle}{" "}
            </header>
            <div className="stream" key={active}>
              <FollowLatest thread={active}>
                <Conversation label="Session messages">
                  {active >= 0 && (
                    <Message author="human">
                      {active === 0 ? (
                        <>
                          Retry failed jobs with exponential backoff. Keep it to
                          three attempts and add a test.
                        </>
                      ) : (
                        task
                      )}
                    </Message>
                  )}
                  <div className="line agent">
                    <Mark />
                    Relay <span>·</span>
                    <span>Agent</span>
                  </div>
                  {active === 0 ? (
                    <Message author="assistant" name="">
                      <p>
                        I’ll check the worker and its tests, then update the
                        retry logic.
                      </p>
                      <ActivityList
                        items={[
                          "Read queue.ts and retry.ts",
                          "Updated 3 files",
                          "Added retry coverage",
                        ].map((label, i) => ({
                          id: label,
                          label,
                          state: "done",
                          meta: [2, 8, 4][i] + "s",
                        }))}
                      />
                      <p>
                        Failed jobs now wait <Pill>250 ms</Pill> and then{" "}
                        <Pill>500 ms</Pill> before the last attempt. The new
                        test covers recovery after one failure.
                      </p>
                      <InlineCard>
                        <DecisionCard
                          title="Run the test suite?"
                          status={
                            decision && (
                              <Badge
                                tone={decision === "passed" ? "good" : "active"}
                              >
                                {decision === "passed"
                                  ? "12 tests passed"
                                  : decision === "running"
                                    ? "Running tests…"
                                    : "Skipped"}
                              </Badge>
                            )
                          }
                          actions={
                            !decision ? (
                              <>
                                <Button
                                  kind="accent"
                                  effect="glint"
                                  onClick={run}
                                >
                                  <Check /> Allow once
                                </Button>
                                <Button
                                  kind="quiet"
                                  onClick={() => answer("skipped")}
                                >
                                  Skip
                                </Button>
                              </>
                            ) : (
                              decision !== "running" && (
                                <Button kind="quiet" onClick={() => answer("")}>
                                  Reset
                                </Button>
                              )
                            )
                          }
                        >
                          <code>npm test -- retry</code>
                        </DecisionCard>
                      </InlineCard>
                    </Message>
                  ) : (
                    <Message author="assistant" name="">
                      {history[active] || "What would you like to work on?"}
                    </Message>
                  )}
                  {conversation.map((turn, i) => (
                    <div key={i} className="exchange">
                      <Message author="human">{turn.prompt}</Message>
                      <Message author="assistant" name="Relay">
                        {turn.reply || turn.phase}
                      </Message>
                    </div>
                  ))}
                </Conversation>
              </FollowLatest>
              <div className="write">
                <StreamActions chat={chat} />
                <Composer
                  {...draft}
                  busy={conversation.at(-1)?.phase === "Streaming"}
                  onSend={(text) => {
                    if (!conversation.length)
                      rename({ ...titles, [active]: text });
                    void chat.send(text);
                  }}
                />
                <div className="line status">
                  <GitBranch />
                  fix/retry <span className="grow" />
                  <Clock3 />
                  Simulation
                </div>
              </div>
            </div>
          </section>
        )}
      </AppShell>{" "}
    </main>
  );
}
