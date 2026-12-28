import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const catalog = JSON.parse(readFileSync("catalog.json"));
mkdirSync("output", { recursive: true });
async function check(engine) {
  const b = await engine.launch();
  const name = engine.name(),
    errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 940 } });
    p.setDefaultTimeout(3500);
    p.on("pageerror", (err) => errors.push(err.message));
    await p.goto(pathToFileURL("index.html").href);
    await p.waitForSelector(".ply-data");
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator("article").count(), catalog.items.length);
    assert.equal(
      await p.locator("article .code-toggle").count(),
      catalog.items.length,
    );
    await p.waitForTimeout(300);
    const actual = await p.evaluate(() => {
      const selectors = [
        ".search",
        "#async .sample .ply-async",
        "#form .sample .ply-btn[data-kind=solid]",
        "#data-table .sample input[type=search]",
        "#rich-table .sample input[type=search]",
        "#theme",
      ];
      return selectors.map((s) => [s, document.querySelector(s)?.offsetHeight]);
    });
    for (const [selector, height] of actual) assert.equal(height, 32, selector);
    if (name === "chromium") await p.screenshot({ path: "output/desktop.png" });
    await p.click("[data-play]");
    await p.waitForFunction(
      () => document.querySelector("audio").currentTime > 0,
    );
    await p.click("[data-play]");
    await p.click("#theme");
    assert.equal(await p.locator("body").getAttribute("data-theme"), "dark");
    if (name === "chromium") {
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      for (const theme of ["dark", "light"]) {
        const v = await p.evaluate(async () =>
          (
            await axe.run(document, {
              runOnly: {
                type: "tag",
                values: [
                  "wcag2a",
                  "wcag2aa",
                  "wcag21a",
                  "wcag21aa",
                  "wcag22aa",
                ],
              },
            })
          ).violations.map((v) => [
            v.id,
            v.nodes
              .slice(0, 4)
              .map((n) => [n.target, n.failureSummary.slice(0, 200)]),
          ]),
        );
        if (v.length) errors.push([theme, v]);
        if (theme === "dark") {
          await p.screenshot({ path: "output/dark.png" });
          await p.click("#theme");
        }
      }
    }
    await p.click("#data-table th button");
    assert.equal(await p.textContent("#data-table tbody td"), "Amber Coast");
    await p.click("#data-table .ply-toolbar button:last-child");
    assert.match(await p.textContent("#data-table output"), /5–8/);
    await p.fill("#data-table input", "no results");
    assert.match(await p.textContent("#data-table output"), /No matches/);
    await p.fill("#data-table input", "");
    await p.click("#conversation textarea");
    await p.fill("#conversation textarea", "<b>hello</b>");
    await p.keyboard.press("Enter");
    assert.equal(
      await p
        .locator("#conversation [data-author=human] p")
        .last()
        .textContent(),
      "<b>hello</b>",
    );
    await p.click("#suggestions .ply-chip");
    assert.equal(await p.inputValue("#suggestions textarea"), "Summarize");
    await p.click("#segment label:last-child input");
    assert(await p.isChecked("#segment label:last-child input"));
    await p.click("#tabs #recent");
    await p.keyboard.press("ArrowRight");
    assert(await p.isVisible("#favorites"));
    await p.click("#list-0");
    await p.keyboard.press("ArrowDown");
    assert(await p.isVisible("#editor-1"));
    await p.click("#sheet .sample>button");
    assert.deepEqual(
      await p
        .locator("#demo-sheet .ply-dismiss")
        .evaluate((e) => [e.offsetWidth, e.offsetHeight]),
      [32, 32],
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector("#demo-sheet", { state: "hidden" });
    assert(
      await p
        .locator("#sheet .sample>button")
        .evaluate((e) => e === document.activeElement),
    );
    await p.click("#command .sample>button");
    await p.fill("#commands input", "queue");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() =>
      document.querySelector("#command output").textContent.includes("queue"),
    );
    await p.click("#queue li:first-child button:last-child");
    assert.match(await p.textContent("#queue li:nth-child(2)"), /Amber/);
    await p.click("#chart .ply-bar:last-child");
    await p.keyboard.press("ArrowLeft");
    assert.match(await p.textContent("#chart output"), /Sat/);
    await p.click("#voice .code-toggle");
    assert(await p.isVisible("#source-voice"));
    await p.click("#voice .code-toggle");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(() => document.querySelector("#motion").disabled);
    await p.click("#switch label");
    assert.equal(
      await p
        .locator("#switch input")
        .first()
        .evaluate((e) => getComputedStyle(e, "::after").transitionDuration),
      "0s",
    );
    for (const width of [1440, 1024, 946, 768, 721, 480, 390, 320]) {
      await p.setViewportSize({ width, height: 820 });
      const over = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            "body,article,.sample,.ply-toolbar,.ply-player,.ply-composer,.ply-mic,.ply-split,.ply-data,.ply-form,.ply-pagehead,.ply-table",
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 2 && e.clientWidth)
          .map((e) => e.closest("article")?.id || e.tagName),
      );
      if (over.length) errors.push({ width, over });
    }
    await p.selectOption("#data-table select", "2 desc");
    assert.equal(await p.textContent("#data-table tbody td"), "Mile End");
    await p.click(".mobile");
    await p.fill(".search input", "voice");
    await p.press(".search input", "Enter");
    assert.equal(new URL(p.url()).hash, "#voice");
    await p.evaluate(() => window.scrollTo(0, 0));
    if (name === "chromium") {
      await p.screenshot({ path: "output/mobile.png" });
      await p.evaluate(() => {
        Object.defineProperty(navigator, "mediaDevices", {
          value: {
            getUserMedia: async () => {
              throw new DOMException("Denied", "NotAllowedError");
            },
          },
          configurable: true,
        });
      });
      await p.click("[data-mic]");
      await p.waitForFunction(() =>
        document
          .querySelector("#voice [role=status]")
          .textContent.includes("denied"),
      );
    }
    console.log(name, JSON.stringify(errors));
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
}
const results = await Promise.allSettled(
  [chromium, firefox, webkit].map(check),
);
for (const r of results)
  if (r.status === "rejected") {
    console.error(r.reason);
    process.exitCode = 1;
  }
