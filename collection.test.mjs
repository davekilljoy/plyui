import assert from "node:assert/strict";
import { chromium, webkit, firefox } from "playwright";
import {
  collectionRows,
  facetCounts,
  collectionPhase,
  selectionState,
  groupRows,
  createUndo,
  viewStore,
} from "./dist/index.js";
const source = Object.freeze(["Oak", "Ash", "Elm", "Oak"]);
assert.deepEqual(
  collectionRows(source, {
    query: "  A ",
    compare: (a, b) => a.localeCompare(b),
  }).items,
  ["Ash", "Oak", "Oak"],
);
assert.deepEqual(
  groupRows(source, (x) => x[0]).map((g) => g.rows.length),
  [2, 1, 1],
);
const albums = Object.freeze([
  { format: "lp", tags: ["live", "new"] },
  { format: "cd", tags: ["new"] },
  { format: "lp", tags: [] },
  { format: "cd", tags: [] },
]);
const choices = { format: ["lp", "cd"], tags: ["live", "new", "old"] };
const matches = (row, k, v) =>
  k === "tags" ? row.tags.includes(v) : row.format === v;
assert.deepEqual(
  facetCounts(
    albums,
    choices,
    Object.freeze({ format: "lp", tags: "new" }),
    matches,
  ),
  { format: { lp: 1, cd: 1 }, tags: { live: 1, new: 1, old: 0 } },
);
assert.deepEqual(
  facetCounts(albums, choices, { format: "cd", tags: "live" }, matches),
  { format: { lp: 1, cd: 0 }, tags: { live: 0, new: 1, old: 0 } },
);
assert.deepEqual(facetCounts([], choices, {}, matches), {
  format: { lp: 0, cd: 0 },
  tags: { live: 0, new: 0, old: 0 },
});
assert.deepEqual(facetCounts(albums, choices, {}, matches).format, {
  lp: 2,
  cd: 2,
});
const scoped = selectionState([1, 3, 1], [1, 2, 2]);
assert.equal(scoped.partial, true);
assert.deepEqual(scoped.setVisible(true), [1, 3, 2]);
assert.deepEqual(scoped.setVisible(false), [3]);
assert.equal(selectionState([], []).all, false);
for (const [input, phase] of [
  [{ count: 0, total: 0, filtered: true }, "empty"],
  [{ count: 0, total: 8, filtered: true }, "filtered"],
  [{ count: 1, error: true }, "stale"],
  [{ count: 1, loading: true }, "refreshing"],
  [{ count: 0, loading: true, error: true }, "loading"],
  [{ count: 0, error: true }, "error"],
])
  assert.equal(collectionPhase(input), phase);
const history = createUndo(2),
  restored = [];
const forget = history.offer("A", () => restored.push(1));
history.offer("B", () => restored.push(2));
history.offer("C", () => restored.push(3));
forget();
history.undo();
history.undo();
history.undo();
assert.deepEqual(restored, [3, 2]);
assert.equal(viewStore("off").write("draft"), false);
const url = (p) => new URL(p, import.meta.url).href;
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.setDefaultTimeout(7000);
    const preview = page.locator(".lab-sample"),
      pick = (id) => page.locator(".lab-picker").selectOption(id);
    const button = (root, name) =>
      root.getByRole("button", { name, exact: true });
    await page.goto(url("./Ply UI.html?component=collection-view#playground"));
    await button(preview, "Clear filters").click();
    await preview.getByText("Cedar · Pine · Oak").waitFor();
    await pick("filter-bar");
    await button(preview, "Library filters").click();
    await button(preview, "Saved only").click();
    await button(preview, "Done").click();
    await preview.getByText("3 albums").waitFor();
    await pick("selection-toolbar");
    await button(preview, "Select page").click();
    await preview.getByText("3 selected · 1 hidden").waitFor();
    await button(preview, "Unselect page").click();
    await preview.getByText("1 selected · 1 hidden").waitFor();
    await pick("undo-action");
    await button(preview, "Archive note").click();
    await button(preview, "Undo").press("Enter");
    assert.equal(await button(preview, "Archive note").isEnabled(), true);
    await pick("async-boundary");
    await preview.getByText("Last sync yesterday").waitFor();
    await button(preview, "Retry").click();
    await preview.getByText("Up to date").waitFor();
    await pick("focus-restore");
    await button(preview, "Open track").click();
    await button(preview, "Back to tracks").click();
    await preview.locator("[data-ply-key]:focus").waitFor();
    await pick("sort-menu");
    await preview.locator("select").selectOption("title");
    await preview.getByText("Amber · Dawn · River").waitFor();
    await page.goto(url("./examples/apps/index.html?app=mealtable"));
    await button(page, "Shopping").click();
    await button(page, "Check page").click();
    const groceries = page.getByRole("searchbox");
    await groceries.fill("linguine");
    await page.getByText("9 selected · 8 hidden").waitFor();
    await button(page, "Uncheck page").click();
    await page.getByText("8 selected · 8 hidden").waitFor();
    await button(page, "Clear selection").press("Enter");
    await page.locator('input[type="search"]:focus').waitFor();
    await groceries.fill("not-in-this-list");
    await button(page, "Clear filters").click();
    assert.equal(await groceries.inputValue(), "");
    await page.goto(url("./examples/apps/gridiron.html"));
    await button(page, "Clear selections").click();
    await button(page, "Undo").click();
    assert.equal(
      await page.locator("[data-ply-board] input:checked").count(),
      2,
    );
    await page.route("https://ply.test/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<body></body>" }),
    );
    await page.goto("https://ply.test/");
    await page.addScriptTag({ path: "dist/ply.global.js" });
    await page.setViewportSize({ width: 850, height: 720 });
    await page.addStyleTag({ path: "dist/styles.css" });
    await page.evaluate(() => {
      document.body.className = "ply";
      document.body.innerHTML =
        '<div style="width:300px" data-ply-filter-bar data-collapse-at="420"><button data-filter-trigger hidden>Refine</button><dialog data-filter-panel data-side="bottom" aria-label="Filter list"><div class="ply-dialog-body" tabindex="-1"><input aria-label="Tag"></div><div class="ply-dialog-foot"><button data-pane-close>Done</button></div></dialog></div>';
      window.stopFilters = Ply.mount(document.body);
    });
    await button(page, "Refine").click();
    const field = page.getByLabel("Tag");
    await field.fill("piano");
    await field.evaluate(
      (el) => (el.closest("[data-ply-filter-bar]").style.width = "530px"),
    );
    await page.waitForSelector('[data-presentation="inline"] input:focus');
    await field.evaluate(
      (el) => (el.closest("[data-ply-filter-bar]").style.width = "300px"),
    );
    await page.waitForSelector("dialog:modal input:focus");
    assert.equal(await field.inputValue(), "piano");
    await field.press("Escape");
    await page.waitForSelector("[data-filter-trigger]:focus");
    await page.evaluate(() => {
      window.stopFilters();
      document.body.replaceChildren();
    });
    await page.evaluate(() => {
      document.body.innerHTML = `<header class="ply-pagehead" data-priority-header style="width:256px">
        <div data-ply-header-search>
          <button data-search-open hidden>Search library</button>
          <div data-search-field><input type="search" aria-label="Keyword"><button data-search-close hidden>Close search</button></div>
        </div>
        <div class="ply-toolbar"><button style="width:112px">Start session</button></div>
      </header>`;
      window.stopHeader = Ply.mount(document.body);
    });
    const keyword = page.getByLabel("Keyword");
    await button(page, "Search library").click();
    await page.waitForSelector("header input:focus");
    assert.equal(await page.getByText("Start session").isVisible(), false);
    await keyword.fill("guitar");
    await keyword.press("Escape");
    await page.waitForSelector("[data-search-open]:focus");
    await page.locator("header").evaluate((el) => (el.style.width = "600px"));
    await page.waitForSelector("header input:focus");
    assert.equal(await keyword.inputValue(), "guitar");
    await page.locator("header").evaluate((el) => (el.style.width = "250px"));
    await button(page, "Close search").click();
    await page.waitForSelector("[data-search-open]:focus");
    await page.evaluate(() => {
      window.stopHeader();
      document.body.replaceChildren();
    });
    const result = await page.evaluate(async () => {
      const policy = {
        storage: "session",
        namespace: "playground",
        validate: (x) => typeof x === "boolean",
      };
      const store = Ply.viewStore("dense", policy);
      store.write(true);
      const saved = store.read(false);
      sessionStorage.setItem(sessionStorage.key(0), '"invalid"');
      const invalid = store.read(false);
      store.clear();
      Object.defineProperty(window, "sessionStorage", {
        get() {
          throw new Error("blocked");
        },
      });
      const blocked = store.write(true);
      const root = document.body;
      root.innerHTML =
        '<section data-ply-async-boundary data-error data-retain="false"><span data-state="ready">Draft</span><button data-state="error" data-retry>Retry</button></section>';
      const box = root.firstElementChild,
        stop = Ply.mount(root),
        ready = box.firstElementChild;
      let retries = 0;
      root.addEventListener("ply:retry", () => retries++);
      const initial = ready.hidden;
      box.dataset.retain = "true";
      await Promise.resolve();
      const kept = !ready.hidden;
      box.lastElementChild.click();
      stop();
      box.lastElementChild.click();
      const disposed = !box.hasAttribute("aria-busy") && !ready.hidden;
      const focus = Ply.createFocusRestore();
      root.innerHTML =
        '<div style="height:50px;overflow:auto"><div style="height:400px"><button data-ply-key="a">First</button></div></div>';
      const owner = root.firstChild;
      owner.scrollTop = 75;
      focus.capture(root.querySelector("button"), owner);
      owner.innerHTML =
        '<div style="height:400px"><button data-ply-key="a">Replaced</button></div>';
      owner.scrollTop = 0;
      const matched = focus.restore(root);
      return {
        saved,
        invalid,
        blocked,
        initial,
        kept,
        retries,
        disposed,
        matched,
        scroll: owner.scrollTop,
      };
    });
    assert.deepEqual(result, {
      saved: true,
      invalid: false,
      blocked: false,
      initial: true,
      kept: true,
      retries: 1,
      disposed: true,
      matched: true,
      scroll: 75,
    });
    await page.reload();
    assert.equal(await page.evaluate(() => sessionStorage.length), 0);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "collection recovery, selection scope, focus, storage and disposal passed",
    );
  } finally {
    await browser.close();
  }
}
