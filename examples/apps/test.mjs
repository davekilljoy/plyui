import { chromium, webkit, firefox } from "playwright";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const axeFile = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const href = (id) => new URL("index.html?app=" + id, import.meta.url).href;
const errors = [];
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => errors.push(String(e)));
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const click = async (name) => btn(name).click();
    const narrow = () => p.setViewportSize({ width: 390, height: 844 });
    const wide = () => p.setViewportSize({ width: 1440, height: 900 });
    for (const id of [
      "cinema",
      "gridiron",
      "cellar",
      "mealtable",
      "music",
      "calendar",
      "resort",
      "football",
      "harness",
      "",
    ]) {
      await p.goto(href(id));
      await p.waitForSelector("main");
      await p.evaluate(() => document.fonts.ready);
      for (const width of [
        320, 375, 390, 660, 768, 900, 1024, 1160, 1280, 1440,
      ]) {
        await p.setViewportSize({ width, height: 860 });
        // ResizeObserver delivers the new container size at the next layout pass.
        await p.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              ),
            ),
        );
        const w = await p.evaluate(() => document.body.scrollWidth);
        if (w > width + 1) errors.push([id, engine.name(), width, w]);
        if (engine === chromium && [390, 1440].includes(width)) {
          if (width === 390) await p.addScriptTag({ path: axeFile });
          const violations = await p.evaluate(async () =>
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
                .slice(0, 3)
                .map((n) => [n.target, n.failureSummary.slice(-150)]),
            ]),
          );
          if (violations.length) errors.push([id, width, violations]);
        }
      }
      if (id === "gridiron") {
        const headings = () => p.locator(".g-table th:visible").count();
        assert.equal(await headings(), 8);
        await narrow();
        await p
          .locator('.g-table th[data-priority="secondary"]')
          .first()
          .waitFor({ state: "hidden" });
        assert.equal(await headings(), 3);
        await wide();
        await click("Edit lineup");
        await p.locator("dialog select").first().selectOption("8");
        await click("Save lineup");
        await p
          .locator("tbody tr")
          .first()
          .getByText("Drake Maye", { exact: false })
          .waitFor();
        await click("Unwatch Drake Maye");
        await click("Watch Drake Maye");
        await p.getByRole("button", { name: /^Watchlist/ }).click();
        await p.locator("tbody tr").first().waitFor();
        await p.getByRole("button",{name:/^Players/}).first().click();
        const playerFilter=p.locator(".g-table input").first();
        await playerFilter.fill("bijan");
        await p.getByRole("button", { name: /^Watchlist/ }).click();
        await p.getByRole("button",{name:/^Players/}).first().click();
        assert.equal(await playerFilter.inputValue(),"bijan");
        await click("Trade lab");
        await p.getByLabel("Josh Allen", { exact: true }).check();
        await p.getByLabel("Joe Burrow", { exact: true }).check();
        await p.getByText("Austin gains 11 points").waitFor();
        await click("Draft room");
        await click("Draft Isaiah Banks");
        await click("Undo pick");
        await narrow();
        await click("Open navigation");
        await click("My team");
        await p.getByRole("button", { name: /^Search players/ }).click();
        const search = p.getByRole("searchbox", { name: "Find a player" });
        await search.waitFor();
        assert.ok(await search.evaluate((el) => el === document.activeElement));
        await search.fill("bijan");
        await p.locator("dialog .ply-search-result").first().click();
        await p.getByText("Dynasty value · 15 days").waitFor();
        await p.keyboard.press("Escape");
        await search.waitFor();
        assert.equal(await search.inputValue(),"bijan");
        await click("Close");
        await click("Change theme");
        assert.equal(
          await p.locator(".gridiron").getAttribute("data-theme"),
          "dark",
        );
      }
      if (id === "cellar") {
        await narrow();
        const index = p.locator(".house .ply-meter");
        assert.equal(await index.count(), 12);
        await click("Harbour 16");
        await p.locator("dialog[open] img").waitFor();
        await click("Close");
        const add = async (name) => {
          await p.locator("#accession").fill(name);
          await click("Add");
          await p
            .locator(".ply-ledger")
            .first()
            .filter({ hasText: name })
            .waitFor();
        };
        await add("Willow 10");
        assert.equal(await p.locator(".ply-ledger .ply-radar").count(), 6);
        await add("Willow 999");
        assert.equal(
          await p.locator(".ply-ledger").first().locator(".ply-radar").count(),
          0,
        );
        await click("Remove Willow 999");
        assert.equal(await p.locator(".ply-ledger").count(), 6);
      }
      if (id === "mealtable") {
        await click("Increase servings");
        assert.match(await p.locator(".mt-row").first().textContent(), /450 g/);
        await click("Start cooking");
        await p.keyboard.press("ArrowRight");
        await p.locator("dialog[open]").getByText("Step 2 of 4").waitFor();
        await click("Next step");
        await click("Next step");
        await click("Finish cooking");
        await btn("Cook again").waitFor();
        await click("Save recipe");
        await p.locator(".mt-top nav button").last().click();
        await p.getByRole("searchbox").fill("linguine");
        await p.getByRole("checkbox", { name: "Linguine" }).check();
        await p.getByText("450 g", { exact: true }).click();
        await p.getByLabel("Quantity", { exact: true }).fill("1 pack");
        await click("Save quantity");
        await p.getByText("1 pack", { exact: true }).click();
        await click("Remove from list");
        await p.getByText("Removed items (1)").click();
        await click("Restore");
        await p.getByText("1 pack", { exact: true }).waitFor();
        await narrow();
        await click("Plan");
        await click("Week menu");
        await p.locator("dialog[open] .mt-day").nth(1).click();
        await p
          .getByRole("heading", { name: "Salmon with avocado salsa" })
          .waitFor();
        await click("Swap");
        await p
          .locator("dialog[open] .mt-options button")
          .filter({ hasText: "Black bean tacos" })
          .click();
        await p.locator("h1").filter({ hasText: "Black bean tacos" }).waitFor();
        await click("Recipes");
        await p.getByRole("radio", { name: "Saved", exact: true }).check();
        await p.getByText("Garlic shrimp linguine", { exact: true }).click();
        await btn("Unsave recipe").waitFor();
        await click("New plan");
        await click("Decrease dinners");
        await click("Create plan");
        await click("Week menu");
        assert.equal(await p.locator("dialog[open] .mt-day").count(), 4);
        await p.keyboard.press("Escape");
      }
      if (id === "music") {
        await click("Play");
        await p.waitForSelector('[aria-label="Pause"]');
        await click("Next track");
        await p.getByText("Amber Steps", { exact: true }).first().waitFor();
        await click("Pause");
        await click("Favorite track");
        assert.equal(
          await btn("Favorite track").getAttribute("aria-pressed"),
          "true",
        );
      }
      if (id === "calendar") {
        await narrow();
        await click("New event");
        await p.getByLabel("Event name").fill("Lunch break");
        await click("Add event");
        await p
          .locator(".ply-agenda .ply-event")
          .filter({ hasText: "Lunch break" })
          .waitFor();
        await wide();
        await p
          .locator(".ply-day .ply-event")
          .filter({ hasText: "Lunch break" })
          .click();
        await click("Remove event");
        assert.equal(await p.getByText("Lunch break").count(), 0);
        await p.getByRole("radio", { name: "Day", exact: true }).check();
        assert.equal(await p.locator(".ply-day").count(), 1);
      }
      if (id === "resort") {
        await click("Next view");
        await p.locator(".tour").first().click();
        await click("Add to itinerary");
        await p.keyboard.press("Escape");
        await click("My itinerary");
        assert.equal(await p.locator(".tour").count(), 3);
        await p.locator(".tour").first().click();
        await click("Remove from itinerary");
        await p.waitForFunction(()=>document.activeElement.textContent.trim()==="My itinerary");
      }
      if (id === "football") {
        await click("Previous week");
        assert.equal(await p.locator("h1").textContent(), "Week 7");
        await p.getByRole("radio", { name: "Projections" }).check();
        const pts = p.locator(".ply-table th button").first();
        await pts.click();
        const values = await p
          .locator(".ply-table tbody td:nth-child(2)")
          .allTextContents();
        assert.deepEqual(
          values.map(Number),
          values.map(Number).sort((a, b) => a - b),
        );
        await p.locator(".player").first().click();
        await click("Close");
      }
      if (id === "harness") {
        await narrow();
        await click("Review patch");
        await p.locator("dialog[open] .ply-review > button").last().click();
        await p.keyboard.press("Escape");
        await wide();
        await p
          .locator(
            ".ply-workspace-panel .ply-review > button[aria-pressed=true]",
          )
          .filter({ hasText: "queue.ts" })
          .waitFor();
        const draft=p.getByLabel("Message",{exact:true});
        await draft.fill("private draft");
        await p.locator(".thread").nth(1).click();
        assert.equal(await draft.inputValue(),"");
        await p.locator(".thread").first().click();
        assert.equal(await draft.inputValue(),"private draft");
        await click("Review patch");
        assert.equal(
          await p.locator(".ply-workspace-panel[data-panel=end]").isVisible(),
          false,
        );
        await click("Review patch");
        await narrow();
        await click("Allow once");
        await p.getByText("12 tests passed").waitFor();
        await p.getByLabel("Message", { exact: true }).fill("Review again");
        await click("Send");
        await p.locator(".exchange").waitFor();
      }
    }
    await p.goto(new URL("../../index.html#sizes", import.meta.url).href);
    await p.waitForSelector("#sizes");
    const heights = () =>
      p
        .locator("#sizes .sample button")
        .evaluateAll((es) => es.map((e) => e.offsetHeight));
    assert.deepEqual(await heights(), [28, 32, 36]);
    async function checkControls(page) {
      const sizes = await page
        .locator("#sizes .sample [data-ply-size]")
        .evaluateAll((regions) =>
          regions.map((region) => {
            const probe = region.cloneNode(false);
            probe.style.display = "block";
            probe.innerHTML = `<input class="ply-input"><input type="date" class="ply-input">
        <select class="ply-input"><option>Pick</option></select>
        <button class="ply-btn" data-icon>+</button><button class="ply-chip">Chip</button>
        <label class="ply-choice"><input type="checkbox" class="ply-switch">Switch</label>
        <input class="ply-range" type="range">
        <div class="ply-segments"><label>One<input type="radio"></label></div>
        <div class="ply-tabs"><button>One</button></div>
        <button class="ply-btn"><svg width="18" height="18"></svg>Add</button>
        <label class="ply-choice"><input type="checkbox">Check</label>`;
            region.after(probe);
            const values = Array.from(probe.children, (el) => el.offsetHeight);
            values.push(probe.querySelector("[data-icon]").offsetWidth);
            probe.remove();
            return values;
          }),
        );
      assert.deepEqual(
        sizes,
        [28, 32, 36].map((n) => Array(12).fill(n)),
      );
    }
    await checkControls(p);
    if (engine !== firefox) {
      const touch = await b.newPage({ hasTouch: true });
      await touch.goto(new URL("../../index.html#sizes", import.meta.url).href);
      await checkControls(touch);
      assert.deepEqual(
        await touch
          .locator("#sizes .sample button")
          .evaluateAll((es) => es.map((e) => e.offsetHeight)),
        [28, 32, 36],
      );
    }
    console.log(engine.name(), "done", JSON.stringify(errors));
  } catch (e) {
    console.error(e);
    errors.push(engine.name());
  } finally {
    await b.close();
  }
}
assert.deepEqual(errors, []);
