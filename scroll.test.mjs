import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 760 },
      hasTouch: true,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      new URL("./Ply UI.html?component=scroll-area#playground", import.meta.url)
        .href,
    );
    const sample = p.locator(".lab-sample"),
      area = sample.locator(".ply-scroll-area"),
      viewport = area.locator(".ply-scroll-viewport");
    const edges = (start, end) =>
      p.waitForFunction(
        ([s, e]) => {
          const root = document.querySelector(".lab-sample .ply-scroll-area");
          return (
            root?.style.getPropertyValue("--ply-scroll-start") === String(s) &&
            root.style.getPropertyValue("--ply-scroll-end") === String(e)
          );
        },
        [start, end],
      );
    const select = async (id) => {
      await p.selectOption(".lab-picker", id);
      await edges(0, 1);
    };
    const positions = () =>
      area.evaluate((el) =>
        Array.from(el.querySelectorAll(".ply-scroll-dock"), (d) =>
          Math.round(
            d.getBoundingClientRect().top - el.getBoundingClientRect().top,
          ),
        ),
      );
    await edges(0, 1);
    assert.equal(await viewport.getAttribute("tabindex"), "0");
    const pinned = await positions();
    assert.equal(pinned.length, 2);
    await viewport.evaluate((el) => (el.scrollTop = 18));
    await edges(0.5, 1);
    assert.equal(
      await area
        .locator(".ply-scroll-dock")
        .first()
        .evaluate((el) => getComputedStyle(el, "::before").opacity),
      "0.5",
    );
    await viewport.evaluate((el) => (el.scrollTop = 82));
    await edges(1, 1);
    await viewport.press("End");
    await edges(1, 0);
    assert.deepEqual(await positions(), pinned);
    assert.equal(
      await area.getByRole("progressbar").getAttribute("aria-valuenow"),
      "100",
    );
    await viewport.press("Home");
    await edges(0, 1);
    await area.getByText("Show one").tap();
    await edges(0, 0);
    assert.equal(await viewport.getAttribute("tabindex"), "-1");
    assert.equal(await area.getByRole("progressbar").count(), 0);
    await area.getByText("Show all").tap();
    await edges(0, 1);
    await area.evaluate((el) => (el.style.height = "1400px"));
    await edges(0, 0);
    await select("scroll-fade");
    await viewport.press("ArrowRight");
    await edges(1, 1);
    for (const mode of ["gradient", "blur"]) {
      await sample.getByLabel(mode, { exact: true }).check();
      const overlay = area.locator(".ply-scroll-effect");
      assert.equal(await overlay.getAttribute("data-treatment"), mode);
      assert.equal(
        await overlay.evaluate((el) => getComputedStyle(el).pointerEvents),
        "none",
      );
    }
    await viewport.evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await edges(1, 0);
    await area.evaluate((el) => (el.dir = "rtl"));
    await viewport.evaluate((el) => (el.scrollLeft = 0));
    await edges(0, 1);
    await viewport.evaluate((el) => (el.scrollLeft = -el.scrollWidth));
    await edges(1, 0);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await select("collapsing-header");
    await viewport.evaluate((el) => (el.scrollTop = 60));
    await edges(1, 1);
    assert.deepEqual(
      await area
        .locator(".ply-scroll-compact")
        .evaluate((el) => [
          getComputedStyle(el).transform,
          getComputedStyle(el).opacity,
        ]),
      ["none", "1"],
    );
    for (const id of [
      "sticky-header",
      "sticky-footer",
      "scroll-progress",
      "scroll-shadow",
    ]) {
      await select(id);
      assert.ok(await area.evaluate((el) => el.scrollWidth <= el.clientWidth));
    }
    await p.emulateMedia({ forcedColors: "active" });
    assert.equal(await area.locator(".ply-scroll-effect").isVisible(), false);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "Scroll edges, pinned bars, overflow, progress, RTL, keyboard and accessibility modes passed",
    );
  } finally {
    await browser.close();
  }
}
