import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch();
  try {
    const url =
      process.env.PLY_ROUTE_URL ??
      new URL("./examples/apps/index.html?app=mealtable", import.meta.url).href;
    for (const mode of ["default", "fallback", "reduce"]) {
      const p = await b.newPage({
        viewport: { width: 390, height: 760 },
        reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
      });
      p.setDefaultTimeout(5000);
      const failures = [];
      p.on("pageerror", (err) => failures.push(err.message));
      await p.addInitScript((mode) => {
        window.transitions = 0;
        const start = document.startViewTransition?.bind(document);
        window.native = !!start;
        if (mode === "fallback")
          Object.defineProperty(document, "startViewTransition", {
            value: undefined,
          });
        else if (start)
          document.startViewTransition = (...args) => {
            window.transitions++;
            return start(...args);
          };
      }, mode);
      await p.goto(url);
      await p
        .locator(".mt-top nav button")
        .filter({ hasText: "Recipes" })
        .click();
      const card = p.locator('[data-recipe-index="4"]');
      await card.click();
      await p.locator(".mt-back").waitFor();
      await p.waitForFunction(
        () => !document.documentElement.dataset.plyNavigating,
      );
      assert.equal(
        await p.evaluate(() => window.transitions),
        mode === "default" && (await p.evaluate(() => window.native)) ? 1 : 0,
      );
      assert.equal(
        await p.evaluate(() => document.activeElement.tagName),
        "H1",
      );
      if (mode === "reduce")
        assert.equal(
          await p
            .locator(".ply-page")
            .evaluate((el) => el.getAnimations().length),
          0,
        );
      await p.goBack();
      await card.waitFor();
      assert.ok(await card.evaluate((el) => el === document.activeElement));
      await p.goForward();
      await p.locator(".mt-back").waitFor();
      await p.reload();
      await p.locator(".mt-back").click();
      await card.waitFor();
      assert.deepEqual(failures, []);
      await p.close();
    }
    console.log(
      engine.name(),
      "navigation, back, forward, reload, focus and fallbacks passed",
    );
  } finally {
    await b.close();
  }
}
