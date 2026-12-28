import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { planGrid } from "./dist/index.js";
const catalog = JSON.parse(readFileSync("catalog.json"));
assert.equal(catalog.compositions.length, 8);
const covered = new Set();
for (const guide of catalog.compositions) {
  assert.ok(catalog.experiences.some((x) => x.experience === guide.experience));
  for (const app of guide.examples) {
    assert.ok(catalog.apps.some((x) => x.id === app));
    covered.add(app);
  }
  for (const key of [
    "composition",
    "interaction",
    "continuity",
    "motion",
    "artwork",
    "states",
  ])
    assert.ok(Object.keys(guide[key]).length >= 3);
}
assert.equal(covered.size, catalog.apps.length);
for (const item of catalog.items) {
  assert.ok(item.frameworks.includes("react"));
  assert.equal(item.frameworks.includes("html"), !item.reactOnly);
  if (!item.reactOnly) assert.ok(item.html.trim().length);
}
const modes = ["uniform", "balanced", "fill", "featured"];
for (const width of [150, 358, 750, 1178, 1920])
  for (const height of [182, 617, 661, 980])
    for (const ratio of [2 / 3, 1, 16 / 9])
      for (const n of [1, 2, 3, 4, 5, 7, 10, 16, 25]) {
        let baseline;
        for (const preference of modes) {
          const plan = planGrid(width, height, n, {
            ratio,
            preference,
            gap: 24,
            maxTileWidth: 540,
          });
          assert.equal(plan.tiles.length, n);
          if (preference === "uniform") baseline = plan.coverage;
          if (preference === "fill")
            assert.ok(plan.coverage >= baseline - 1e-6);
          plan.tiles.forEach(({ x, y, width: w, height: h }, i) => {
            assert.ok(
              w > 0 &&
                h > 0 &&
                x >= -1e-6 &&
                y >= -1e-6 &&
                w <= 540 &&
                x + w <= width + 1e-6 &&
                y + h <= height + 1e-6,
            );
            assert.ok(Math.abs(w / h - ratio) < 1e-6);
            for (const t of plan.tiles.slice(0, i))
              assert.ok(
                t.x + t.width <= x + 1e-6 ||
                  t.y + t.height <= y + 1e-6 ||
                  x + w <= t.x + 1e-6 ||
                  y + h <= t.y + 1e-6,
              );
          });
        }
      }
assert.ok(
  planGrid(1178, 661, 4, { gap: 24, preference: "fill" }).coverage > 0.9,
);
assert.equal(
  planGrid(358, 617, 4, { gap: 14, preference: "fill" }).mode,
  "uniform",
);
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const goto = (name) =>
      p.goto(
        new URL("./examples/apps/" + name + ".html", import.meta.url).href,
      );
    const button = (name) => p.getByRole("button", { name, exact: true });
    await goto("cinema");
    assert.equal(await p.evaluate(() => typeof React), "undefined");
    assert.ok(
      await p.evaluate(() =>
        [
          "AppViewport",
          "FloatingDock",
          "AdaptiveLayout",
          "FitGrid",
          "ArtworkCard",
          "Composer",
          "ScrollArea",
          "NavigationRail",
          "SelectionBoard",
          "Entity",
          "Avatar",
          "AsyncSearchPicker",
          "LayoutGroup",
        ].every((name) => typeof Ply[name] === "function"),
      ),
    );

    await p.locator("[data-arrangement=fill]").waitFor();
    for (const [width, height] of [
      [1280, 900],
      [320, 568],
      [844, 390],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForFunction(() => {
        const tiles = Array.from(
          document.querySelectorAll(".ply-artwork"),
          (el) => el.getBoundingClientRect(),
        );
        const top = document
          .querySelector(".cn-switch")
          .getBoundingClientRect().bottom;
        const bottom = document
          .querySelector(".cn-actions")
          .getBoundingClientRect().top;
        return (
          tiles.length === 4 &&
          tiles.every(
            (r) =>
              r.width > 32 &&
              r.top >= top - 1 &&
              r.bottom <= bottom + 1 &&
              r.left >= -1 &&
              r.right <= innerWidth + 1 &&
              Math.abs(r.width * 1.5 - r.height) < 1,
          ) &&
          document.documentElement.scrollWidth <= innerWidth + 1
        );
      });
    }
    await button("Save Baylight").click();
    await button("Saved").click();
    await button("Baylight").click();
    await p.keyboard.press("Escape");
    await button("Suggest").click();
    await button("Set a mood").click();
    const field = p.getByLabel("Movie mood");
    await field.fill("space");
    await field.press("Escape");
    await button("Set a mood").click();
    assert.equal(await field.inputValue(), "space");
    await button("Pick").click();
    await button("Starlane").waitFor();
    await p.evaluate(() => {
      dispose();
      window.dispose2 = Ply.mount(document);
    });
    assert.equal(await p.locator(".ply-artwork img").count(), 4);
    await button("Shuffle").click();
    await p.evaluate(() => {
      window.dispose2();
      window.dispose2();
    });
    assert.equal(await p.locator(".ply-artwork").count(), 0);
    assert.equal(await p.locator("[data-ply-artwork] img").count(), 4);
    await goto("gridiron");
    await p.locator('[data-layout="narrow"]').waitFor();
    assert.ok(
      await p
        .locator('[aria-label="Trade workspace"]')
        .evaluate((el) => el.clientHeight >= innerHeight - 2),
    );
    await p.getByRole("checkbox").nth(1).check();
    assert.equal(await p.locator("output").first().innerText(), "40.2");
    await button("Selected").click();
    assert.equal(await p.getByRole("checkbox").count(), 3);
    await button("Clear selections").click();
    assert.equal(await p.getByRole("checkbox").count(), 0);
    await p.evaluate(() => {
      const box = document.createElement("section");
      box.innerHTML = '<input type="search" aria-label="Lookup">';
      document.body.replaceChildren(box);
      window.stopSearch = Ply.AsyncSearchPicker(box, {
        debounce: 5,
        search: async (q, s) => {
          if (q === "bad") throw Error();
          if (q === "old") {
            window.started = true;
            s.onabort = () => (window.cancelled = true);
            await new Promise((r) => setTimeout(r, 260));
          }
          return [q];
        },
        label: (x) => x,
        onSelect: (x) => (window.pick = x),
      });
    });
    const input = p.getByRole("searchbox");
    await input.fill("old");
    await p.waitForFunction(() => window.started);
    await input.fill("new");
    await button("new").waitFor();
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => window.cancelled));
    assert.equal(await button("old").count(), 0);
    await input.press("ArrowDown");
    await p.keyboard.press("Enter");
    assert.equal(await p.evaluate(() => window.pick), "new");
    await input.fill("bad");
    await button("Retry").waitFor();
    await p.evaluate(() => window.stopSearch());
    await p.goto(
      new URL("./Ply UI.html?component=app-cinema#playground", import.meta.url)
        .href,
    );
    await p.getByLabel("HTML", { exact: true }).check();
    await p.frameLocator(".lab-app").locator("[data-ply-grid]").waitFor();
    await p.getByLabel("Grid strategy").selectOption("Uniform");
    await p.waitForFunction(() =>
      document.querySelector(".lab-app").src.includes("fit=uniform"),
    );
    for (const [name, w, h] of [
      ["Phone", 390, 844],
      ["Landscape", 844, 390],
      ["Desktop", 1280, 900],
      ["Keyboard space", 390, 383],
    ]) {
      await p.getByLabel("Preview viewport").selectOption(name);
      await p.waitForFunction(
        ([w, h]) => {
          const f = document.querySelector(".lab-app");
          return (
            f.clientWidth === w &&
            f.clientHeight === h &&
            f.getBoundingClientRect().width <= innerWidth
          );
        },
        [w, h],
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "HTML apps, rotation, disposal, keyboard, stale requests, runtime toggle passed",
    );
  } finally {
    await b.close();
  }
}
