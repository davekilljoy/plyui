import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import apps from "./examples/apps/manifest.json" with { type: "json" };
import { items } from "./docs/items.mjs";
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 1180, height: 810 },
      hasTouch: engine !== firefox,
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    await p.goto(new URL("./index.html#playground", import.meta.url).href);
    const lab = p.locator("#lab"),
      sample = lab.locator(".lab-sample");
    const click = (name) =>
      lab.getByRole("button", { name, exact: true }).click();
    async function checkClose(container) {
      const button = container.locator(".ply-dismiss").first();
      await button.waitFor();
      const rect = await container.boundingBox(),
        x = await button.boundingBox();
      const gap = rect.x + rect.width - x.x - x.width;
      assert.ok(gap >= 0 && gap < 30 && x.y - rect.y < 52);
    }
    const rows = sample.locator("li");
    await rows.first().waitFor();
    await checkClose(lab);
    assert.equal(
      await lab.locator(".lab-options button").count(),
      items.length + apps.length,
    );
    await click("Play Sundial first");
    assert.match(await rows.first().innerText(), /Sundial/);
    await click("Remove Sundial");
    await click("Undo");
    await p.waitForTimeout(350);
    assert.equal(await rows.count(), 3);
    assert.equal(await rows.first().getAttribute("inert"), null);
    await click("Remove Amber Coast");
    await lab.getByLabel("Dark", { exact: true }).check();
    await lab.getByLabel("L", { exact: true }).check();
    await click("Code");
    assert.match(
      await lab.locator(".lab-source code").innerText(),
      /size="lg" theme="dark"/,
    );
    await click("Preview");
    await p.waitForTimeout(340);
    assert.equal(await rows.count(), 2);
    await click("Reset");
    assert.equal(await rows.count(), 3);
    await click("Shared layout");
    const cover = sample.locator("img");
    await click("Expand artwork");
    assert.ok(await cover.evaluate((el) => el.getAnimations().length));
    await click("Collapse artwork");
    await p.waitForTimeout(370);
    assert.equal(Math.round((await cover.boundingBox()).width), 72);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("Expand artwork");
    assert.equal(await cover.evaluate((el) => el.getAnimations().length), 0);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await click("Bottom sheet");
    await click("Playback settings");
    const sheet = sample.locator("dialog");
    await p.waitForTimeout(350);
    const box = await sheet.locator(".ply-grip").boundingBox();
    const pull = async (n) => {
      await p.mouse.move(box.x + 40, box.y + 12);
      await p.mouse.down();
      await p.mouse.move(box.x + 40, box.y + 12 + n, { steps: 6 });
      await p.mouse.up();
      await p.waitForTimeout(340);
    };
    await pull(15);
    assert.equal(await sheet.isVisible(), true);
    await pull(120);
    assert.equal(await sheet.isVisible(), false);
    for (const [name, trigger] of [
      ["Dialog", "Details"],
      ["Side sheet", "Playback settings"],
      ["Bottom sheet", "Playback settings"],
    ]) {
      await click(name);
      const open = async () => {
        await sample.getByRole("button", { name: trigger }).click();
        await p.waitForTimeout(320);
      };
      await open();
      const rect = await sheet.boundingBox();
      await checkClose(sheet);
      await p.mouse.move(rect.x + 15, rect.y + 65);
      await p.mouse.down();
      await p.mouse.move(5, 5, { steps: 6 });
      await p.mouse.up();
      assert.ok(await sheet.evaluate((d) => d.open));
      await p.mouse.click(5, 5);
      await sheet.waitFor({ state: "hidden" });
      assert.ok(await lab.isVisible());
      assert.equal(
        await p.evaluate(() => document.activeElement.textContent.trim()),
        trigger,
      );
      await open();
      await sheet.getByRole("button", { name: "Close" }).click();
      await sheet.waitFor({ state: "hidden" });
    }
    await p.setViewportSize({ width: 320, height: 690 });
    if (engine !== firefox) {
      await sample.getByRole("button", { name: "Playback settings" }).tap();
      await p.waitForTimeout(320);
      await checkClose(sheet);
      await p.touchscreen.tap(120, 40);
      await sheet.waitFor({ state: "hidden" });
    }
    await lab.locator("select.lab-picker").selectOption("motion-list");
    await rows.first().waitFor();
    await checkClose(lab);
    assert.ok(await lab.evaluate((e) => e.scrollWidth <= e.clientWidth));
    if (engine !== firefox) await sample.getByLabel("Remove Sundial").tap();
    await p.keyboard.press("Escape");
    await lab.waitFor({ state: "hidden" });
    await p.locator("#sheet .sample>button").click();
    await p.waitForTimeout(340);
    await checkClose(p.locator("#demo-sheet"));
    await p.mouse.click(2, 120);
    await p.locator("#demo-sheet").waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "playground, undo, shared layout, reduced motion and drag passed",
    );
  } finally {
    await b.close();
  }
}
