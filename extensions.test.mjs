import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 790 },
      hasTouch: engine !== firefox,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4500);
    await p.goto(
      new URL("./index.html?component=combobox#playground", import.meta.url)
        .href,
    );
    const root = p.locator(".lab-sample");
    const select = async (id) => {
      await p.selectOption(".lab-picker", id);
      await root.waitFor();
    };
    const btn = (name) => root.getByRole("button", { name, exact: true });
    const combo = root.getByRole("combobox");
    await combo.fill("lis");
    await combo.press("ArrowDown");
    await combo.press("Enter");
    assert.equal(await combo.inputValue(), "Lisle");
    await select("multi-select");
    await combo.fill("jaz");
    await combo.press("Enter");
    await btn("Remove Jazz").waitFor();
    await combo.press("Backspace");
    assert.equal(await btn("Remove Jazz").count(), 0);
    await combo.press("Escape");
    await select("date-range");
    await root.locator("button").first().click();
    await root.locator('[data-day="2028-02-29"]').click();
    assert.ok(await btn("Apply").isDisabled());
    await btn("Next month").click();
    await root.locator('[data-day="2028-03-17"]').click();
    await btn("Apply").click();
    await root.locator("dialog").waitFor({ state: "hidden" });
    assert.match(await root.innerText(), /Feb 29.*Mar 17/);
    await select("date-picker");
    await root.locator("button").first().click();
    await root.locator('[data-day="2028-02-29"]').press("ArrowRight");
    await p.keyboard.press("Enter");
    await btn("Apply").click();
    await root.locator("dialog").waitFor({ state: "hidden" });
    assert.match(await root.innerText(), /Mar 1/);
    await select("upload-queue");
    await root
      .locator("input[type=file]")
      .setInputFiles(
        ["one", "two", "three"].map((name) => ({
          name,
          mimeType: "text/plain",
          buffer: Buffer.from(name),
        })),
      );
    await btn("Cancel one").click();
    await btn("Retry one").click();
    await btn("Cancel two").click();
    await btn("Remove two").click();
    await btn("Remove three").waitFor();
    await btn("Remove one").waitFor();
    assert.equal(await root.getByText(/Complete/).count(), 2);
    await select("streaming-chat");
    await root.locator("textarea").fill("Test");
    await btn("Send").click();
    await btn("Stop").click();
    await root.getByRole("status").filter({ hasText: "Stopped" }).waitFor();
    await btn("Retry").click();
    await root
      .getByText("Complete", { exact: true })
      .waitFor({ timeout: 8000 });
    assert.equal(await root.locator("[data-author=human]").count(), 1);
    await select("virtual-grid");
    const grid = root.locator(".ply-virtual");
    const x = await grid.getByRole("columnheader").first().boundingBox();
    await grid.evaluate((e) => {
      e.scrollLeft = 300;
      e.scrollTop = e.scrollHeight;
    });
    await grid.getByText("Track 10000", { exact: true }).waitFor();
    assert.ok((await grid.getByRole("row").count()) < 30);
    assert.ok(
      Math.abs(
        x.x - (await grid.getByRole("columnheader").first().boundingBox()).x,
      ) < 1,
    );
    await select("queue");
    const grip = await root.locator("[data-grab]").first().boundingBox();
    const drag = async (cancel) => {
      await p.mouse.move(grip.x + 10, grip.y + 12);
      await p.mouse.down();
      await p.mouse.move(grip.x + 10, grip.y + 115, { steps: 10 });
      if (cancel) await p.keyboard.press("Escape");
      await p.mouse.up();
      await p.waitForTimeout(340);
    };
    await drag(true);
    assert.match(await root.locator("li").first().textContent(), /Amber/);
    await drag(false);
    assert.match(await root.locator("li").last().textContent(), /Amber/);
    await select("snap-sheet");
    await btn("Show queue").click();
    const dialog = root.locator("dialog");
    await p.waitForTimeout(340);
    const start = await dialog.boundingBox();
    await btn("Expand").click();
    await p.waitForTimeout(340);
    assert.ok((await dialog.boundingBox()).height > start.height + 90);
    const handle = await dialog.locator(".ply-grip").boundingBox();
    await p.mouse.move(handle.x + 90, handle.y + 13);
    await p.mouse.down();
    await p.mouse.move(handle.x + 90, handle.y - 140, { steps: 8 });
    await p.mouse.up();
    await btn("Collapse").waitFor();
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await select("page-transition");
    await btn("Open Amber Coast").click();
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "Amber Coast",
    );
    await btn("Back to library").click();
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "Library",
    );
    await p.emulateMedia({ reducedMotion: "reduce" });
    await btn("Open Amber Coast").click();
    assert.equal(
      await root
        .locator(".ply-page")
        .evaluate((el) => el.getAnimations().length),
      0,
    );
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "inputs, transfers, streaming, virtualization, drag, snap and route tests passed",
    );
  } finally {
    await browser.close();
  }
}
