import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(
      new URL("./Ply UI.html?component=entity#playground", import.meta.url)
        .href,
    );
    const root = page.locator(".lab-sample");
    const select = async (id) => page.selectOption(".lab-picker", id);
    const btn = (name) => root.getByRole("button", { name, exact: true });
    const focus = (el) => el.evaluate((e) => e === document.activeElement);
    await root.locator(".ply-avatar").first().waitFor();
    assert.equal(await root.locator(".ply-avatar").nth(1).innerText(), "ME");
    await root
      .locator(".ply-avatar img")
      .evaluate((e) => e.dispatchEvent(new Event("error")));
    await root.getByText("AP", { exact: true }).waitFor();
    assert.equal(await root.locator(".ply-avatar").first().innerText(), "AP");
    await select("navigation-rail");
    const workspace = root.locator(".ply-workspace");
    await workspace.evaluate((e) => (e.style.width = "320px"));
    await root.locator(".ply-workspace-panel").waitFor();
    await btn("Folders").click();
    await root.locator('[data-compact="true"]').waitFor();
    await btn("Saved").click();
    assert.equal(await btn("Saved").getAttribute("aria-current"), "page");
    await workspace.evaluate((e) => (e.style.width = "260px"));
    await root.locator('[aria-haspopup="dialog"]').waitFor();
    await btn("Folders").click();
    await btn("Archive").click();
    await root.locator("dialog").waitFor({ state: "hidden" });
    await root.getByText("3 older mixes").waitFor();
    await workspace.evaluate((e) => (e.style.width = "320px"));
    await root.locator('[data-compact="true"]').waitFor();
    assert.equal(await btn("Archive").getAttribute("aria-current"), "page");
    await select("search-picker");
    const input = root.getByRole("searchbox");
    await input.fill("no results");
    await root.getByText("No matches").waitFor();
    await input.fill("Arden");
    await input.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    const result = root.locator(".ply-search-result").nth(1);
    assert.ok(await focus(result));
    await page.keyboard.press("Enter");
    await root.getByRole("dialog", { name: "Sunrise" }).waitFor();
    await page.keyboard.press("Escape");
    await root.locator("dialog").waitFor({ state: "detached" });
    assert.ok(await focus(result));
    await select("open-dialog");
    await btn("Details").click();
    await root.getByRole("dialog", { name: "Details" }).waitFor();
    await btn("Close").click();
    await root.locator("dialog").waitFor({ state: "detached" });
    await select("comparison-bar");
    await root.getByRole("slider").press("End");
    assert.equal(
      await root.locator(".ply-comparison>div").evaluate((e) => e.style.width),
      "100%",
    );
    await select("selection-board");
    const check = (name) => root.getByRole("checkbox", { name, exact: true });
    await check("Research").uncheck();
    await check("Build").uncheck();
    assert.equal(
      await root.locator(".ply-comparison").getAttribute("data-empty"),
      "true",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await check("Prototype").check();
    const animated = root.locator(".ply-selection-columns .ply-number").first();
    const frames = await animated.evaluate(async (e) => {
      const samples = [];
      for (let i = 0; i < 6; i++) {
        await new Promise(requestAnimationFrame);
        samples.push(e.firstElementChild.textContent);
      }
      return samples;
    });
    assert.ok(
      frames.every((s) => /^\d+ h$/.test(s)),
      frames.join(", "),
    );
    await check("Test").check();
    await root.getByText("11 hours planned").waitFor();
    const board = root.locator(".ply-selection-board");
    assert.equal(
      await board
        .locator(".ply-selection-summary")
        .evaluate((e) => getComputedStyle(e).position),
      "sticky",
    );
    await page.setViewportSize({ width: 320, height: 700 });
    assert.ok(await board.evaluate((e) => e.scrollWidth === e.clientWidth));
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "identity fallbacks, rail, search focus, dialogs and selection totals passed",
    );
  } finally {
    await browser.close();
  }
}
