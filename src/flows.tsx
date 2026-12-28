import { useState, useEffect, useRef } from "react";
import { Button, Message, Conversation, Composer } from "./controls.js";
import { MotionList } from "./layout.js";
export type UploadHandler = (
  file: File,
  context: { signal: AbortSignal; progress: (fraction: number) => void },
) => Promise<void>;
type Job = {
  id: string;
  file: File;
  phase: "Queued" | "Uploading" | "Complete" | "Failed" | "Cancelled";
  fraction: number;
};
export function UploadQueue({
  upload,
  accept,
  concurrency = 2,
  label = "Add files",
}: {
  upload: UploadHandler;
  accept?: string;
  concurrency?: number;
  label?: string;
}) {
  const [jobs, set] = useState<Job[]>([]),
    counter = useRef(0),
    picker = useRef<HTMLInputElement>(null);
  const active = useRef(new Map<string, AbortController>());
  function patch(id: string, change: Partial<Job>) {
    set((all) => all.map((j) => (j.id === id ? { ...j, ...change } : j)));
  }
  function cancel(id: string) {
    const work = active.current.get(id);
    active.current.delete(id);
    work?.abort();
    patch(id, { phase: "Cancelled" });
  }
  useEffect(
    () => () => {
      const tasks = [...active.current.values()];
      active.current.clear();
      tasks.forEach((a) => a.abort());
    },
    [],
  );
  useEffect(() => {
    for (const job of jobs) {
      if (active.current.size >= Math.max(1, Math.floor(concurrency))) break;
      const { file, id } = job;
      if (job.phase !== "Queued" || active.current.has(id)) continue;
      const ctl = new AbortController();
      active.current.set(id, ctl);
      const current = () => active.current.get(id) === ctl;
      patch(id, { phase: "Uploading" });
      const finish = (ok: boolean) => {
        if (current()) {
          active.current.delete(id);
          patch(
            id,
            ok ? { phase: "Complete", fraction: 1 } : { phase: "Failed" },
          );
        }
      };
      Promise.resolve()
        .then(() =>
          current()
            ? upload(file, {
                signal: ctl.signal,
                progress: (f) => {
                  if (current() && Number.isFinite(f))
                    patch(id, { fraction: Math.max(0, Math.min(1, f)) });
                },
              })
            : undefined,
        )
        .then(
          () => finish(true),
          () => finish(false),
        );
    }
  }, [jobs, concurrency, upload]);
  return (
    <div className="ply-upload">
      <input
        ref={picker}
        type="file"
        accept={accept}
        hidden
        multiple
        onChange={(e) => {
          const entries = Array.from(e.target.files ?? [], (file) => ({
            id: String(++counter.current),
            file,
            phase: "Queued" as const,
            fraction: 0,
          }));
          set((old) => old.concat(entries));
          e.target.value = "";
        }}
      />
      <Button onClick={() => picker.current?.click()}>{label}</Button>
      <MotionList label="File transfers" items={jobs} itemKey={(j) => j.id}>
        {(j) => {
          const action =
            j.phase === "Queued" || j.phase === "Uploading"
              ? "Cancel"
              : j.phase === "Complete"
                ? "Remove"
                : "Retry";
          const remove = () => set((list) => list.filter((x) => x.id !== j.id));
          return (
            <div className="ply-transfer">
              <div>
                <strong>{j.file.name}</strong>
                <div className="ply-help" role="status">
                  {j.phase} · {Math.round(j.fraction * 100)}%
                </div>
              </div>
              <Button
                size="sm"
                aria-label={action + " " + j.file.name}
                onClick={() =>
                  action === "Remove"
                    ? remove()
                    : action === "Cancel"
                      ? cancel(j.id)
                      : patch(j.id, { phase: "Queued", fraction: 0 })
                }
              >
                {action}
              </Button>
              {action === "Retry" && (
                <Button
                  size="sm"
                  kind="quiet"
                  onClick={remove}
                  aria-label={"Remove " + j.file.name}
                >
                  Remove
                </Button>
              )}
              <progress
                className="ply-progress"
                aria-label={j.file.name}
                value={j.fraction}
                max={1}
              />
            </div>
          );
        }}
      </MotionList>
    </div>
  );
}

export type ReplyStream = (
  prompt: string,
  signal: AbortSignal,
) => AsyncIterable<string>;
export type Turn = {
  prompt: string;
  reply: string;
  phase: "Streaming" | "Stopped" | "Failed" | "Complete";
};
/** One active response per thread. Keep partial text on cancellation and replace it on retry. */
export function useStreamingChat(stream: ReplyStream, thread = "main") {
  const [threads, set] = useState<Map<string, Turn[]>>(() => new Map());
  const active = useRef(new Map<string, AbortController>());
  const turns = threads.get(thread) ?? [];
  function change(f: (list: Turn[]) => Turn[]) {
    set((old) => new Map(old).set(thread, f(old.get(thread) ?? [])));
  }
  function patch(f: (last: Turn) => Turn) {
    change((list) => [...list.slice(0, -1), f(list[list.length - 1])]);
  }
  useEffect(
    () => () => {
      const running = [...active.current.values()];
      active.current.clear();
      running.forEach((a) => a.abort());
    },
    [],
  );
  async function run(prompt: string, retry = false) {
    if (active.current.has(thread) || !prompt.trim()) return;
    const ctl = new AbortController();
    active.current.set(thread, ctl);
    const current = () => active.current.get(thread) === ctl;
    change((list) => [
      ...(retry ? list.slice(0, -1) : list),
      { prompt, reply: "", phase: "Streaming" },
    ]);
    try {
      for await (const chunk of stream(prompt, ctl.signal)) {
        if (!current()) break;
        patch((t) => ({ ...t, reply: t.reply + chunk }));
      }
      if (current()) patch((t) => ({ ...t, phase: "Complete" }));
    } catch {
      if (current()) patch((t) => ({ ...t, phase: "Failed" }));
    } finally {
      if (current()) active.current.delete(thread);
    }
  }
  const last = turns.at(-1);
  return {
    turns,
    send: (text: string) => run(text),
    retry: () => last && run(last.prompt, true),
    stop: () => {
      const ctl = active.current.get(thread);
      if (!ctl) return;
      active.current.delete(thread);
      ctl.abort();
      patch((t) => ({ ...t, phase: "Stopped" }));
    },
  };
}
export function StreamActions({
  chat,
}: {
  chat: ReturnType<typeof useStreamingChat>;
}) {
  const phase = chat.turns.at(-1)?.phase;
  if (!phase) return null;
  return (
    <div className="ply-toolbar ply-stream">
      <span role="status" className="ply-help">
        {phase === "Failed" ? "Reply failed" : phase}
      </span>
      <Button
        size="sm"
        onClick={phase === "Streaming" ? chat.stop : chat.retry}
      >
        {phase === "Streaming" ? "Stop" : "Retry"}
      </Button>
    </div>
  );
}
export function StreamingChat({
  stream,
  label = "Messages",
}: {
  stream: ReplyStream;
  label?: string;
}) {
  const chat = useStreamingChat(stream);
  const last = chat.turns.at(-1);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = end.current?.closest(".ply-chat");
    if (log && log.scrollHeight - log.scrollTop - log.clientHeight < 100)
      log.scrollTop = log.scrollHeight;
  }, [last]);
  return (
    <div className="ply-stream-chat">
      <Conversation label={label}>
        {chat.turns.map((t, i) => (
          <div key={i}>
            <Message author="human">{t.prompt}</Message>
            <Message author="assistant">
              <span aria-busy={t.phase === "Streaming"}>
                {t.reply || t.phase}
              </span>
            </Message>
          </div>
        ))}
        <div ref={end} />
      </Conversation>
      <StreamActions chat={chat} />
      <Composer busy={last?.phase === "Streaming"} onSend={chat.send} />
    </div>
  );
}
