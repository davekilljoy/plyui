import { chromium, webkit, firefox } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { structures } from "./docs/structure.mjs";
import { visibleActions } from "./dist/index.js";
const catalog = JSON.parse(readFileSync("catalog.json"));
for (const s of structures) {
  const item = catalog.items.find((i) => i.id === s.id);
  assert.deepEqual(item.frameworks, ["react", "html"]);
  assert.ok(item.react && item.html);
}
assert.deepEqual([...visibleActions([40, 60, 90], [0, 1, 8], 132, 6, 36)], [2]);
assert.deepEqual([...visibleActions([40, 60], [0, 1], 106, 6, 36)], [0, 1]);
const url = (path) => new URL(path, import.meta.url).href;
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 1380, height: 940 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(8500);
    const button = (root, name) =>
      root.getByRole("button", { name, exact: true });
    const hot = (root, name) => button(root, name).click();
    await p.goto(url("./Ply UI.html?component=adaptive-toolbar#playground"));
    const preview = p.locator(".lab-sample");
    async function toolbar(root) {
      const more = button(root, "More actions");
      await more.waitFor();
      await more.focus();
      await more.press("ArrowDown");
      const fly = root.locator(".ply-overflow");
      await fly.waitFor();
      await p.keyboard.press("End");
      assert.equal(
        await p.evaluate(() => document.activeElement.textContent),
        "Archive",
      );
      await p.keyboard.press("Escape");
      await fly.waitFor({ state: "hidden" });
      assert.ok(await more.evaluate((el) => document.activeElement === el));
      await more.click();
      await hot(fly, "Archive");
      assert.equal(
        await root.locator("output").last().textContent(),
        "Archive",
      );
      await root
        .locator(".ply-adaptive-toolbar")
        .evaluate((el) => (el.style.width = "460px"));
      await more.waitFor({ state: "hidden" });
    }
    await toolbar(preview);
    await hot(p.locator(".lab-options"), "Surface stack");
    await hot(preview, "Browse library");
    const query = preview.getByLabel("Find a record");
    await query.fill("daw");
    await hot(preview, "Dawn");
    await hot(preview, "Back");
    assert.equal(await query.inputValue(), "daw");
    await p.keyboard.press("Escape");
    await preview.locator("dialog").waitFor({ state: "detached" });
    await hot(p.locator(".lab-options"), "Detail pane");
    const field = preview.getByLabel("Private notes");
    await field.fill("keep me");
    await field.evaluate((e) => {
      window.original = e;
      e.setSelectionRange(1, 4);
    });
    await preview
      .locator(".ply-workspace")
      .evaluate((e) => (e.style.width = "340px"));
    await preview.locator("dialog[data-presentation=page][open]").waitFor();
    assert.ok(
      await field.evaluate(
        (e) => e === window.original && document.activeElement === e,
      ),
    );
    await preview
      .locator(".ply-workspace")
      .evaluate((e) => (e.style.width = "100%"));
    await preview.locator("dialog[data-presentation=inline][open]").waitFor();
    assert.equal(await field.inputValue(), "keep me");
    assert.ok(
      await field.evaluate(
        (e) => e === window.original && document.activeElement === e,
      ),
    );
    await hot(p.locator(".lab-options"), "Context pill");
    await button(preview, "Clear Ambient genre").press("Enter");
    await p.waitForFunction(
      () => document.activeElement.textContent.trim() === "Filter",
    );
    await p.goto(url("./examples/apps/gridiron.html"));
    const notes = p.getByLabel("Trade rationale");
    await notes.fill("Keep the pick");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator("[data-presentation=sheet][open]").waitFor();
    assert.equal(await notes.inputValue(), "Keep the pick");
    await p.keyboard.press("Escape");
    await hot(p, "Trade notes");
    await p.mouse.click(7, 125);
    await p.locator("dialog[open]").waitFor({ state: "hidden" });
    await p.setViewportSize({ width: 1300, height: 920 });
    assert.equal(await notes.inputValue(), "Keep the pick");
    await p.evaluate(() => {
      dispose();
      document.body.replaceChildren();
    });
    // Exercise the inline fallback in a page without the Popover API.
    await p.evaluate(() =>
      Object.defineProperty(HTMLElement.prototype, "showPopover", {
        value: undefined,
        configurable: true,
      }),
    );
    for (const { id, html, setup } of structures) {
      await p.evaluate(
        ({ html, setup }) => {
          const root = document.createElement("section");
          root.innerHTML = html;
          document.body.append(root);
          const stop = Ply.mount(root);
          new Function("root", "ui", setup || "")(root, Ply);
          window.release = () => {
            stop();
            root.remove();
          };
        },
        { html, setup },
      );
      const root = p.locator("body > section");
      if (id === "app-shell") {
        await hot(root, "Archive");
        assert.equal(
          await root.locator(".ply-workspace-main p").textContent(),
          "Archive",
        );
        await button(root, "Notes").focus();
        await root
          .locator("[data-ply-shell]")
          .evaluate((e) => (e.style.width = "340px"));
        await hot(root, "Folders");
        await hot(root, "Inbox");
        await root.locator("dialog[open]").waitFor({ state: "hidden" });
      }
      if (id === "adaptive-toolbar") await toolbar(root);
      if (id === "surface-stack") {
        await hot(root, "Browse library");
        await root.getByLabel("Notes").fill("draft");
        await hot(root, "Dawn");
        await hot(root, "Back to library");
        assert.equal(await root.getByLabel("Notes").inputValue(), "draft");
        await p.keyboard.press("Escape");
      }
      if (id === "overlay-action") {
        await hot(root, "Save artwork");
        assert.equal(
          await button(root, "Save artwork").getAttribute("aria-pressed"),
          "true",
        );
      }
      if (id === "action-bar") {
        await hot(root, "Select all");
        assert.equal(await button(root, "Archive").isEnabled(), true);
      }
      if (id === "context-pill") {
        await hot(root, "Clear Ambient genre");
        assert.ok((await button(root, "Clear Ambient genre").count()) === 0);
      }
      if (id === "dock-group") {
        await hot(root, "Add note");
        assert.ok(!(await button(root, "Reset").isVisible()));
        await p.keyboard.press("Escape");
        await button(root, "Reset").waitFor();
      }
      await p.evaluate(() => window.release());
    }
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "React and HTML shell, overflow, focus, nested surfaces, retained details and action controls passed",
    );
  } finally {
    await b.close();
  }
}
