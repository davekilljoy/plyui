import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fitGrid } from "./dist/react.js";
const catalog = JSON.parse(readFileSync("catalog.json"));
assert.equal(catalog.experiences.length, 6);
for (const pattern of catalog.experiences) {
  assert.ok(catalog.apps.some((a) => a.id === pattern.app));
  for (const id of pattern.components)
    assert.ok(
      catalog.items.some((c) => c.id === id),
      id,
    );
}
for (const ratio of [2 / 3, 1, 16 / 9])
  for (let n = 1; n <= 24; n++) {
    for (const [w, h] of [
      [82, 70],
      [340, 588],
      [722, 166],
      [1366, 650],
    ]) {
      const g = fitGrid(w, h, n, ratio, 12);
      assert.ok(g.width * g.columns + g.gap * (g.columns - 1) <= w + 0.01);
      assert.ok(g.height * g.rows + g.gap * (g.rows - 1) <= h + 0.01);
      assert.ok(g.rows * g.columns >= n && g.width > 0 && g.height > 0);
    }
  }
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => p.getByRole("button", { name, exact: true });
    const field = p.getByRole("textbox", { name: "Movie mood" });
    await p.goto(
      new URL("./examples/apps/index.html?app=cinema", import.meta.url).href,
    );
    await p.locator(".cn-stage").waitFor();
    async function fits() {
      await p.waitForFunction(() => {
        const rect = (selector) =>
          document.querySelector(selector)?.getBoundingClientRect();
        const top = rect(".cn-switch"),
          bottom = rect(".cn-note") ?? rect(".cn-actions"),
          viewport = rect(".cinema");
        const tiles = Array.from(
          document.querySelectorAll(".ply-artwork"),
          (e) => e.getBoundingClientRect(),
        );
        return (
          tiles.length === 4 &&
          tiles.every(
            (r) =>
              r.width > 5 &&
              r.top >= top.bottom - 1 &&
              r.bottom <= bottom.top + 1 &&
              r.left >= -1 &&
              r.right <= innerWidth + 1 &&
              Math.abs(r.height - r.width * 1.5) < 1.5,
          ) &&
          rect(".cn-actions").bottom <= viewport.bottom + 1 &&
          document.documentElement.scrollHeight <= innerHeight + 1
        );
      });
    }
    await fits();
    await button("Save Baylight").click();
    await button("Baylight").click();
    await button("Mark watched").click();
    await p.getByLabel("Track", { exact: true }).check();
    await button("Baylight").waitFor();
    await p.getByLabel("Saved", { exact: true }).check();
    await button("Baylight").waitFor();
    await p.getByLabel("Suggest", { exact: true }).check();
    await button("Shuffle").click();
    assert.equal(await button("Baylight").count(), 0);
    await button("Set a mood").tap();
    await field.fill("space");
    await p.getByLabel("Track", { exact: true }).check();
    await p.getByLabel("Suggest", { exact: true }).check();
    await button("Set a mood").tap();
    assert.equal(await field.inputValue(), "space");
    await field.press("Escape");
    await button("Set a mood").tap();
    assert.equal(await field.inputValue(), "space");
    // Simulate the visible rectangle above an on-screen keyboard, including browser pan.
    await p.evaluate(() => {
      const vv = window.visualViewport;
      Object.defineProperties(vv, {
        height: { configurable: true, value: 383 },
        offsetTop: { configurable: true, value: 23 },
      });
      vv.dispatchEvent(new Event("resize"));
    });
    await p.waitForFunction(
      () =>
        Math.abs(
          document.querySelector(".cinema").getBoundingClientRect().bottom -
            406,
        ) < 1,
    );
    await fits();
    await button("Send").click();
    await button("Starlane").waitFor();
    await p.evaluate(() => {
      const vv = window.visualViewport;
      delete vv.height;
      delete vv.offsetTop;
      vv.dispatchEvent(new Event("resize"));
    });
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [844, 390],
      [768, 1024],
      [1440, 900],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(90);
      await fits();
    }
    await button("Search movies").click();
    const input = p.getByRole("searchbox", { name: "Movie search" });
    await input.fill("my neigh");
    await p.locator(".ply-search-result").first().waitFor();
    await input.press("Enter");
    await p.getByRole("dialog", { name: "My Neighbour Pine" }).waitFor();
    await p.keyboard.press("Escape");
    await input.waitFor();
    assert.equal(await input.inputValue(), "my neigh");
    await p.goto(
      new URL(
        "./Ply UI.html?component=async-search-picker#playground",
        import.meta.url,
      ).href,
    );
    const root = p.locator(".lab-sample"),
      picker = root.getByRole("searchbox");
    await picker.fill("day");
    await p.waitForTimeout(350);
    await picker.fill("night");
    await root.getByText("Night ferry", { exact: true }).waitFor();
    await p.waitForTimeout(450);
    assert.equal(await root.getByText("Daylight").count(), 0);
    await picker.fill("error");
    await root.getByRole("alert").waitFor();
    await root.getByRole("button", { name: "Retry" }).click();
    await root.getByText("Searching…").first().waitFor({ state: "attached" });
    await picker.fill("daylight");
    await root.getByText("Daylight", { exact: true }).waitFor();
    await picker.press("Enter");
    assert.equal(await root.locator("output").innerText(), "Daylight");
    await p.selectOption(".lab-picker", "artwork-card");
    const zoom = root.getByRole("button", { name: "Zoom Night ferry", exact: true });
    assert.deepEqual(await root.locator(".ply-artwork button").allTextContents(), ["Save"]);
    await root.getByRole("button", {name:"Save",exact:true}).click();
    await root.getByRole("button", {name:"Saved",exact:true}).waitFor();
    assert.equal(await zoom.getAttribute("aria-pressed"), "false");
    await zoom.click();
    assert.equal(await zoom.getAttribute("aria-pressed"), "true");
    assert(
      await root
        .locator(".ply-art-zoomed")
        .evaluate((el) => el.scrollWidth >= el.clientWidth * 1.9),
    );
    await zoom.press("Escape");
    assert.equal(await zoom.getAttribute("aria-pressed"), "false");
    await zoom.press("Space");
    assert.equal(await zoom.getAttribute("aria-pressed"), "true");
    await zoom.press("Enter");
    assert.equal(await zoom.getAttribute("aria-pressed"), "false");
    await root.getByLabel("Missing artwork").check();
    await root.getByText("Artwork unavailable").waitFor();
    await root.getByLabel("Missing artwork").uncheck();
    await root.locator("img").waitFor();
    await p.selectOption(".lab-picker", "app-viewport");
    assert.equal(await root.locator(".ply-viewport-header").isVisible(), false);
    await root.getByLabel("Immersive", { exact: true }).uncheck();
    await root.locator(".ply-viewport-header").waitFor();
    await p.selectOption(".lab-picker", "app-cinema");
    const cinema = p.frameLocator("iframe.lab-app");
    await cinema.locator(".cn-stage").waitFor();
    await cinema.getByRole("button", { name: "Shuffle" }).click();
    assert.equal(await cinema.locator(".ply-artwork").count(), 4);
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.getByLabel("360px", { exact: true }).check();
    await p.waitForFunction(
      () => document.querySelector("iframe.lab-app")?.clientWidth <= 360,
    );
    await cinema.getByRole("button", { name: "Set a mood" }).click();
    await cinema.getByRole("textbox", { name: "Movie mood" }).waitFor();
    // The HTML renderer uses the image as its only target, even after remount.
    await p.goto("about:blank");
    await p.setContent(`<main class="ply" style="width:200px">
      <div data-ply-artwork data-zoom-label="Zoom"><img alt="Cover"></div>
      <div data-ply-artwork data-zoom-label="Zoom"><img alt="Poster">
        <button class="ply-artwork-open">Details</button>
      </div>
    </main>`);
    await p.addStyleTag({ path: "dist/styles.css" });
    await p.addScriptTag({ path: "dist/ply.global.js" });
    const svg = "data:image/svg+xml;base64," + readFileSync("docs/night.svg", "base64");
    await p.evaluate((src) => {
      for (const image of document.images) image.src = src;
      window.dispose = Ply.mount(document.querySelector("main"));
    }, svg);
    const cover = p.getByRole("button", { name: "Zoom Cover" });
    await cover.waitFor();
    assert.equal(await p.locator(".ply-art-inspect").count(), 1);
    assert.equal(await p.locator("button").count(), 1);
    await cover.tap();
    assert.equal(await cover.getAttribute("aria-pressed"), "true");
    await cover.press("ArrowLeft");
    assert(await cover.evaluate((el) => el.scrollLeft < el.clientWidth / 2));
    await cover.tap();
    assert.equal(await cover.getAttribute("aria-pressed"), "false");
    await cover.tap();
    await p.locator("img").first().evaluate((el) => { el.src = "data:,"; });
    await p.locator(".ply-image-error").first().waitFor();
    assert.equal(await cover.count(), 0);
    await p.locator("img").first().evaluate((el, src) => { el.src = src; }, svg);
    await cover.waitFor();
    assert.equal(await cover.getAttribute("aria-pressed"), "false");
    await p.evaluate(() => window.dispose());
    assert.equal(await p.locator(".ply-art-inspect").count(), 0);
    await p.evaluate(() => { window.dispose = Ply.mount(document.querySelector("main")); });
    await cover.tap();
    assert.equal(await cover.getAttribute("aria-pressed"), "true");
    await p.evaluate(() => window.dispose());
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "experience contracts, rotation, keyboard geometry, mood, tracking, asynchronous search and image recovery passed",
    );
  } finally {
    await b.close();
  }
}
