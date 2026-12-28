import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const apps = JSON.parse(
  readFileSync(new URL("manifest.json", import.meta.url)),
);
const browser = await chromium.launch();
for (const [mode, width, height] of [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mode === "phone",
    isMobile: mode === "phone",
  });
  page.on("pageerror", console.error);
  for (const { id } of apps) {
    const url = new URL("index.html?app=" + id, import.meta.url);
    await page.goto(url.href);
    await page.waitForSelector("main");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await page.waitForTimeout(id==="cellar"?850:400);
    console.log(
      id,
      mode,
      await page.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
    await page.screenshot({
      path: fileURLToPath(
        new URL("shots/" + id + "-" + mode + ".png", import.meta.url),
      ),
    });
  }
  await page.close();
}
const p = await browser.newPage({ viewport: { width: 1296, height: 648 } });
await p.goto(new URL("index.html", import.meta.url).href);
await p.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => i.decode()));
});
await p.addStyleTag({
  content:
    ".gallery{max-width:none;padding:0}.gallery section{border:0;margin:0;padding:24px 32px 34px;background:#f2f2f1}.gallery section p,.gallery section .ply-btn{display:none}.gallery h2{margin-bottom:24px}",
});
for (const { id } of apps)
  await p.locator("#" + id).screenshot({ path: "output/ply-" + id + ".png" });
await p.setViewportSize({ width: 320, height: 200 });
for (const { id } of apps) {
  await p.setContent(
    '<style>body{margin:0}img{width:100%}</style><img src="shots/' +
      id +
      '-desktop.png">',
  );
  await p.screenshot({
    path: fileURLToPath(new URL("shots/" + id + "-thumb.jpg", import.meta.url)),
    quality: 88,
  });
}
for (const [name, width, height, n] of [
  ["desktop", 720, 450, 2],
  ["phone", 312, 675, 3],
]) {
  await p.setViewportSize({
    width: width * n + 16 * (n + 1),
    height: (height + 16) * Math.ceil(apps.length / n) + 16,
  });
  await p.setContent(
    "<style>body{display:grid;grid-template-columns:repeat(" +
      n +
      ",1fr);background:#e4e4e4;gap:16px;margin:16px}img{width:100%;border-radius:8px;box-shadow:0 2px 7px #0002}</style>" +
      apps
        .map((a) => '<img src="shots/' + a.id + "-" + name + '.png">')
        .join(""),
  );
  await p.screenshot({ path: "output/apps-" + name + ".png" });
}
await browser.close();
