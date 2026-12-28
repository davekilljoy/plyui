import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
  mkdirSync,
} from "node:fs";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
mkdirSync("output", { recursive: true });
const tmp = mkdtempSync("output/verify-");
const catalog = JSON.parse(readFileSync("catalog.json"));
const plan = {
  version: catalog.version,
  theme: "light",
  sections: catalog.items.map((x) => ({ id: x.id, span: "half" })),
};
writeFileSync(tmp + "/plan.json", JSON.stringify(plan));
const target = tmp + "/app";
function run(args, status = 0, cwd = process.cwd()) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
  assert.equal(result.status, status, result.stderr + result.stdout);
}
const cmd = (mode, expected) =>
  run(["compose.mjs", mode, tmp + "/plan.json", target], expected);
cmd("create");
cmd("verify");
cmd("create", 1);
run([resolve("node_modules/typescript/bin/tsc")], 0, target);
await build({ root: target, base: "./", logLevel: "error" });
appendFileSync(target + "/main.tsx", "\n// changed");
cmd("verify", 1);
writeFileSync(
  tmp + "/plan.json",
  JSON.stringify({ ...plan, sections: [{ id: "../untrusted" }] }),
);
run(["compose.mjs", "create", tmp + "/plan.json", tmp + "/other"], 1);
const b = await chromium.launch();
try {
  const p = await b.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.setDefaultTimeout(4000);
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("request", (req) => {
    if (/^http/.test(req.url())) errors.push(req.url());
  });
  await p.goto(pathToFileURL("Ply UI.html").href);
  await p.waitForSelector(".ply-data");
  await p.tap("#switch .sample label");
  assert.equal(await p.isChecked("#switch .sample input"), false);
  await p.tap("#player .code-toggle");
  await p.waitForSelector("#player .react-preview audio", {
    state: "attached",
  });
  await p.waitForFunction(
    () =>
      document.querySelector("#player .react-preview audio").duration === 24,
  );
  await p.tap("#player .react-preview [data-play]");
  await p.waitForFunction(
    () =>
      document.querySelector("#player .react-preview audio").currentTime > 0,
  );
  await p.tap("#player .lang:nth-child(2)");
  assert.equal(await p.locator("#player .react-preview audio").count(), 0);
  await p.tap("#player .lang:first-child");
  await p.evaluate(() =>
    document
      .querySelectorAll(".code-toggle[aria-expanded=false]")
      .forEach((el) => el.click()),
  );
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll(".react-preview")).every(
      (e) => e.childElementCount,
    ),
  );
  for (const width of [320, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 920 });
    const over = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          "article,.react-preview,.ply-composer,.ply-form,.ply-player",
        ),
      ]
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.closest("article").id),
    );
    assert.deepEqual(over, [], String(width) + " " + over);
  }
  await p.tap("#conversation .react-preview textarea");
  await p.fill("#conversation .react-preview textarea", "hello");
  await p.tap("#conversation .react-preview [type=submit]");
  assert.equal(
    await p.textContent(
      "#conversation .react-preview [role=log]>:last-child div",
    ),
    "hello",
  );
  await p.tap("#data-table .react-preview th button");
  await p.fill("#data-table .react-preview input", "low tide");
  assert.equal(
    await p.locator("#data-table .react-preview tbody tr").count(),
    1,
  );
  await p.tap("#queue .react-preview li:first-child button:last-child");
  assert.equal(
    await p.textContent("#queue .react-preview li:nth-child(2) span"),
    "Amber Coast",
  );
  await p.tap("#segment .react-preview label:last-child input");
  assert.equal(
    await p.isChecked("#segment .react-preview label:last-child input"),
    true,
  );
  await p.evaluate(() => {
    const ctx = new AudioContext();
    const media = ctx.createMediaStreamDestination();
    window.testTrack = media.stream.getTracks()[0];
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: async () => media.stream },
    });
  });
  await p.tap("#voice .react-preview [data-mic]");
  await p.waitForSelector("#voice .react-preview [aria-pressed=true]");
  await p.tap("#voice .code-toggle");
  await p.waitForFunction(() => window.testTrack.readyState === "ended");
  await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const issues = await p.evaluate(async () =>
    (
      await axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map((x) => [
      x.id,
      x.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
  );
  assert.deepEqual(issues, []);
  assert.deepEqual(errors, []);
  console.log(
    "React examples, local playback, simulated touch and mic cleanup, Vite, generator and drift checks passed.",
  );
} finally {
  await b.close();
}
