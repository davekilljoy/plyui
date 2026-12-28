import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
import { interactions } from "./docs/interactions.mjs";
import { versionHistory, pagerState, createUndo } from "./dist/index.js";
const history = versionHistory(2);
history.push("first");
history.push("second");
history.push("third");
assert.equal(history.restore(0), "second");
assert.deepEqual(history.current(), []);
assert.equal(pagerState(0, 4, true).next(-1), 3);
assert.equal(pagerState(0, 0).canNext, false);
const undo = createUndo(2);
undo.offer("slot one", () => {}, "one");
undo.offer("slot two", () => {}, "two");
undo.invalidate("two");
assert.equal(undo.current().label, "slot one");
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 720 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.setDefaultTimeout(6200);
    const go = async (id) => {
      await p.goto(
        new URL("./examples/apps/index.html?app=" + id, import.meta.url).href,
      );
      await p.waitForSelector("main");
    };
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const key = async (locator) => {
      await locator.focus();
      await p.keyboard.press("Enter");
    };
    const settle = () =>
      p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
    const focused = async () => {
      await settle();
      assert.ok(
        await p.evaluate(() => document.activeElement !== document.body),
        "Focus lost in " + p.url(),
      );
    };
    await go("calendar");
    await btn("New event").click();
    const title = p.getByLabel("Event name");
    await title.fill("Office hour");
    await btn("Add event").click();
    await p
      .locator(".ply-event")
      .filter({ hasText: "Office hour" })
      .first()
      .click();
    await btn("Remove event").click();
    await focused();
    await btn("New event").click();
    assert.equal(await title.inputValue(), "");
    await title.fill("Replacement");
    await btn("Add event").click();
    await settle();
    assert.equal(await btn("Undo").count(), 0);
    await btn("New event").click();
    await title.fill("Conflict");
    await btn("Add event").click();
    await p.getByText(/hour is booked/).waitFor();
    await p.keyboard.press("Escape");
    await go("cinema");
    await p.getByRole("radio", { name: "Track" }).check();
    await p.getByRole("radio", { name: "Saved" }).check();
    await key(p.locator(".cn-shelf .cn-bookmark").first());
    await focused();
    await key(p.locator(".cn-shelf .cn-bookmark").first());
    await focused();
    await go("mealtable");
    await btn("Shopping").click();
    const edit = p.locator('[aria-label*="Edit Linguine"]').first(),
      field = p.getByRole("textbox", { name: "Quantity" });
    await edit.click();
    const old = await field.inputValue();
    await field.fill("cancelled");
    await p.keyboard.press("Escape");
    await settle();
    await edit.click();
    assert.equal(await field.inputValue(), old);
    await p.keyboard.press("Escape");
    await settle();
    await btn("Recipes").click();
    await p.getByRole("radio", { name: "Saved" }).check();
    await key(btn("Unsave recipe").first());
    await focused();
    await p.setViewportSize({ width: 1440, height: 900 });
    await go("gridiron");
    await p
      .getByRole("button", { name: /Watchlist/ })
      .first()
      .click();
    await key(p.locator("button[aria-label^=Unwatch]").first());
    await focused();
    for (const id of ["calendar", "football", "resort"]) {
      await go(id);
      assert.equal(await p.locator("dialog:not([open])").count(), 0, id);
    }
    await p.setViewportSize({ width: 375, height: 610 });
    await go("harness");
    const input = p.locator("input:visible,textarea:visible").first();
    await input.fill("Summarize");
    await input.press("Enter");
    await p.locator(".exchange").waitFor();
    await p.waitForFunction(
      () =>
        !document
          .querySelector(".exchange")
          ?.textContent.includes("Streaming") &&
        document.querySelector(".exchange")?.textContent.length > 50,
    );
    await settle();
    const log = p.locator('[role="log"]');
    assert.ok(
      await log.evaluate(
        (el) => el.scrollHeight - el.scrollTop - el.clientHeight < 3,
      ),
    );
    await log.evaluate((el) => {
      el.scrollTop = 0;
    });
    await settle();
    await log.evaluate((el) =>
      el.append(
        Object.assign(document.createElement("p"), {
          textContent: "New activity",
        }),
      ),
    );
    await settle();
    assert.equal(await log.evaluate((el) => el.scrollTop), 0);
    await btn("Jump to latest").click();
    await settle();
    assert.ok(
      await log.evaluate(
        (el) => el.scrollHeight - el.scrollTop - el.clientHeight < 3,
      ),
    );
    await p.goto(
      new URL("./examples/apps/gridiron.html", import.meta.url).href,
    );
    const mount = async (id) => {
      const { html, setup } = interactions.find((r) => r.id === id);
      await p.evaluate(
        ({ html, setup }) => {
          window.stopPreview?.();
          document.body.innerHTML = '<main class="ply"></main>';
          const root = document.querySelector("main");
          root.innerHTML = html;
          window.stopPreview = Ply.mount(root);
          new Function("root", "ui", setup)(root, Ply);
        },
        { html, setup },
      );
    };
    await mount("form-dialog");
    await btn("Edit title").click();
    await p.locator("dialog input").fill("  ");
    await btn("Save").click();
    await p.getByText("Enter a title.").waitFor();
    await p.locator("dialog input").fill("New mix");
    await btn("Save").click();
    await p.getByText("New mix", { exact: true }).waitFor();
    await btn("Edit title").click();
    assert.equal(await p.locator("dialog input").inputValue(), "New mix");
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    await mount("shortcuts");
    await btn("Next").focus();
    await p.keyboard.press("ArrowRight");
    await p.getByText("2 / 4").waitFor();
    await mount("toggle-action");
    await btn("Bookmark").click();
    assert.equal(await btn("Bookmark").getAttribute("aria-pressed"), "true");
    const check = await p.evaluate(async () => {
      const form = document.createElement("form");
      form.innerHTML = '<input name="test" value="draft">';
      document.body.append(form);
      let latest,
        job,
        count = 0,
        commits = 0;
      const ctrl = Ply.bindForm(
        form,
        (_, signal) => {
          count++;
          job = signal;
          return new Promise((resolve) => setTimeout(resolve, 10));
        },
        (s) => (latest = s),
        () => commits++,
      );
      form.requestSubmit();
      form.requestSubmit();
      ctrl.reset();
      await new Promise((r) => setTimeout(r, 25));
      ctrl.dispose();
      const block = document.createElement("div");
      document.body.append(block);
      let page = 0;
      const stop = Ply.swipeNavigation(block, (d) => (page += d));
      const touch = (type, x, y) =>
        block.dispatchEvent(
          Object.assign(new Event(type), {
            touches: [{ clientX: x, clientY: y, identifier: 1 }],
            changedTouches: [{ clientX: x, clientY: y, identifier: 1 }],
          }),
        );
      touch("touchstart", 100, 0);
      touch("touchend", 0, 130);
      touch("touchstart", 100, 0);
      touch("touchcancel", 0, 1);
      touch("touchend", 0, 1);
      touch("touchstart", 100, 0);
      touch("touchend", 0, 1);
      stop();
      return [count, job.aborted, commits, latest.dirty, latest.pending, page];
    });
    assert.deepEqual(check, [1, true, 0, false, false, 1]);
    await mount("content-transition");
    await btn("Change step").click();
    assert.equal(await p.locator("[data-ply-exiting]").count(), 0);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    const motion = await p.evaluate(async () => {
      const box = document.querySelector("main>div"),
        controller = Ply.ContentTransition(box);
      const presets = [
        "forward",
        "back",
        "replace",
        "success",
        "expand",
        "reflow",
        "shared",
        "remove",
        "crossfade",
      ];
      let animated = 0;
      for (const style of presets) {
        controller.update(() => (box.textContent = style), style);
        if (box.getAnimations().length) animated++;
      }
      const ghosts = document.querySelectorAll("[data-ply-exiting]").length;
      controller.dispose();
      box.closest("main").dataset.motion = "off";
      controller.update(() => (box.textContent = "Done"), "forward");
      return [
        animated,
        ghosts,
        document.querySelectorAll("[data-ply-exiting]").length,
        box.getAnimations().length,
      ];
    });
    assert.deepEqual(motion, [9, 1, 0, 0]);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "edit lifecycle, lazy details, conflict, focus and streaming passed",
    );
  } finally {
    await browser.close();
  }
}
