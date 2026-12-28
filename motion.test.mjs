import { chromium, firefox, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const url = process.env.PLY_TEST_URL || pathToFileURL("Ply UI.html").href;
async function sweep(engine) {
  const browser = await engine.launch();
  const issues = [];
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: engine !== firefox,
    });
    p.on("pageerror", (e) => issues.push(e.message));
    p.setDefaultTimeout(5000);
    const response = await p.goto(url);
    if (process.env.PLY_TEST_URL)
      assert.ok((await response.body()).equals(readFileSync("Ply UI.html")));
    await p.waitForSelector(".ply-data");
    await p.evaluate(() => document.fonts.ready);
    await p.tap(".mobile");
    assert(
      !(await p
        .locator(".search input")
        .evaluate((e) => e === document.activeElement)),
    );
    await p.tap('nav a[href="#disclosure"]');
    for (const mode of [".sample", ".react-preview"]) {
      if (mode === ".react-preview") await p.tap("#disclosure .code-toggle");
      const panel = p.locator("#disclosure " + mode);
      const row = panel.locator("details").first();
      await row.waitFor();
      const heights = await row.evaluate(async (row) => {
        const height = () => row.getBoundingClientRect().height;
        const summary = row.querySelector("summary");
        const low = height();
        summary.click();
        const anim = row
          .getAnimations()
          .find((a) => a.effect.getKeyframes()[0].height);
        if (!anim) return [low, height(), height(), 0, 0];
        anim.pause();
        anim.currentTime = 85;
        const mid = height();
        anim.finish();
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const high = height();
        summary.click();
        const close = row
          .getAnimations()
          .find((a) => a.effect.getKeyframes()[0].height);
        close.pause();
        close.currentTime = 90;
        const closing = height();
        summary.click();
        return [low, mid, high, closing, height()];
      });
      const [low, mid, high, closing, reversal] = heights;
      assert(
        low < mid &&
          mid < high &&
          low < closing &&
          closing < high &&
          Math.abs(closing - reversal) < 1.5,
        engine.name() + mode + heights,
      );
      await panel.locator("summary").nth(1).focus();
      await p.keyboard.press("Enter");
      await panel
        .locator("details:nth-child(2)[open]:not([data-expanding])")
        .waitFor();
      assert.equal(await panel.locator("details[open]").count(), 1);
      await p.keyboard.press("Space");
      await panel.locator("details[open]").waitFor({ state: "detached" });
    }
    await p.tap("#disclosure .code-toggle");
    assert(
      !/[↑↓↕▶Ⅱ]/u.test((await p.locator(".ply-data").allInnerTexts()).join("")),
    );
    await p.selectOption("#data-table select", "2 desc");
    assert.equal(await p.textContent("#data-table tbody td"), "Mile End");
    const action = p.locator("#async .sample button");
    const measure = () =>
      action.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
    const idle = await measure();
    assert.equal(idle[1], 32);
    for (const phase of ["error", "success"]) {
      await action.tap();
      await p.waitForSelector("#async [data-phase=pending]");
      assert.deepEqual(await measure(), idle);
      await p.waitForSelector("#async [data-phase=" + phase + "]");
      assert.deepEqual(await measure(), idle);
    }
    await p.tap("#number .sample label:last-child");
    await p.tap("#number .sample label:first-of-type");
    await p.waitForTimeout(360);
    assert.equal(
      await p.textContent("#number .sample [aria-hidden=true]"),
      "128",
    );
    await p.focus("#compare .sample input");
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.inputValue("#compare .sample input"), "51");
    const stage = p.locator("#transitions .sample .ply-transition");
    await stage.scrollIntoViewIfNeeded();
    const gpu = await p.evaluate(
      () => !!document.createElement("canvas").getContext("webgl2"),
    );
    for (const kind of ["ripple", "dissolve", "flute", "prism"]) {
      const renderer = await p.evaluate((kind) => {
        const root = document.querySelector("#transitions .sample");
        root.querySelector("[data-transition=" + kind + "]").click();
        const host = root.querySelector(".ply-transition");
        return [host.dataset.renderer, host.querySelectorAll("canvas").length];
      }, kind);
      if (gpu) assert.deepEqual(renderer, ["webgl2", 1]);
      else assert.deepEqual(renderer, ["css", 0]);
      await p.waitForTimeout(68);
    }
    await p.waitForTimeout(730);
    assert.equal(await stage.locator("canvas").count(), 0);
    assert.equal(
      await stage.locator("img:not([hidden])").getAttribute("alt"),
      "Sunrise over an amber river",
    );
    for (const fx of ["glint", "pulse", "spark", "silk"]) {
      const result = await p
        .locator("#flourish [data-ply-fx=" + fx + "]")
        .evaluate((b) => {
          b.click();
          return b.dataset.renderer;
        });
      assert.equal(result, gpu ? "webgl2" : "css");
    }
    await p.tap("#transitions .code-toggle");
    const reactStage = p.locator("#transitions .react-preview .ply-transition");
    await reactStage.waitFor();
    await p.tap("#transitions .react-preview button");
    await reactStage.locator("img:nth-child(2):not([hidden])").waitFor();
    assert.equal(
      await reactStage.getAttribute("data-renderer"),
      gpu ? "webgl2" : "css",
    );
    await p.tap("#transitions .code-toggle");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.waitForFunction(() => document.querySelector("#motion").disabled);
    await p.tap("#transitions .sample button");
    await p.tap("#disclosure .sample summary");
    assert.equal(
      await p.locator("canvas.ply-fx-layer,details[data-expanding]").count(),
      0,
    );
    assert.equal(
      await p.locator("#disclosure .sample details[open]").count(),
      1,
    );
    assert.equal(
      await stage.locator("img:not([hidden])").getAttribute("alt"),
      "Moonlight over a blue fjord",
    );
    if (engine === chromium) {
      const fallback = await browser.newPage();
      await fallback.addInitScript(() => {
        const context = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
          return name === "webgl2" ? null : context.call(this, name, ...args);
        };
      });
      await fallback.goto(url);
      await fallback.click("#transitions .sample button");
      assert.equal(
        await fallback
          .locator("#transitions .sample .ply-transition")
          .getAttribute("data-renderer"),
        "css",
      );
      assert.equal(
        await fallback.locator("#transitions img:visible").getAttribute("alt"),
        "Moonlight over a blue fjord",
      );
    }
    assert.deepEqual(issues, []);
    console.log(
      engine.name(),
      gpu ? "WebGL2" : "CSS fallback",
      "motion, interruption, touch, reduced motion and keyboard passed",
    );
  } finally {
    await browser.close();
  }
}
const checks = await Promise.allSettled([chromium, firefox, webkit].map(sweep));
for (const r of checks)
  if (r.status === "rejected") {
    console.error(r.reason);
    process.exitCode = 1;
  }
