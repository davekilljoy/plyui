import { chromium } from "playwright";
import assert from "node:assert/strict";
import {
  createPalette,
  contrastRatio,
  iconNames,
  registerIcon,
} from "./dist/react.js";
for (const recipe of [
  { background: "#14171b", ink: "#ffffff", accent: "#101010" },
  { background: "#efeff5", ink: "#a2b2d0", accent: "#fffbbb" },
]) {
  const p = createPalette(recipe);
  for (const surface of ["--ply-bg", "--ply-panel"])
    for (const color of ["--ply-muted", "--ply-accent", "--ply-fg"])
      assert.ok(contrastRatio(p[surface], p[color]) >= 4.5);
  assert.ok(contrastRatio(p["--ply-solid"], p["--ply-on-solid"]) >= 4.5);
}
assert.ok(iconNames.includes("Music"));
assert.throws(() => registerIcon("Music", "M0 0"));
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 320, height: 740 } });
  const errors = [];
  const html = await b.newPage();
  await html.setContent('<div class="ply"></div>');
  await html.addScriptTag({ path: "dist/ply.global.js" });
  const results = await html.evaluate(() => {
    const root = document.querySelector(".ply");
    const radar = Ply.RadarChart({
      label: "Room",
      values: [4, 0, 5],
      max: 5,
      labels: ["<b>Room</b>", "Space", "Tone"],
    });
    root.append(
      radar,
      Ply.Meter({ label: "Depth", value: 3.2, max: 5, precision: 1 }),
    );
    return [
      radar
        .querySelector("polygon[stroke]")
        .getAttribute("points")
        .split(" ")[0],
      radar.querySelector("text").textContent,
      root.querySelector("[role=meter]").getAttribute("aria-valuenow"),
      radar.querySelectorAll("g polygon").length,
    ];
  });
  assert.deepEqual(results, ["190,68", "<b>Room</b>", "3.2", 4]);
  await html.addStyleTag({path:"dist/styles.css"});
  await html.setViewportSize({width:320,height:700});
  assert.deepEqual(await html.evaluate(()=>{
    const opts={label:"Tone",labels:["<b>Room</b>","Air","Weight"],values:[0,null,3],max:5};
    const partial=Ply.ProfileChart(opts),full=Ply.ProfileChart({...opts,values:[0,2,3]});
    document.querySelector(".ply").replaceChildren(partial,full);
    return [partial.querySelectorAll("svg").length,partial.querySelectorAll("[role=meter]").length,partial.querySelector("[role=meter]").getAttribute("aria-valuenow"),partial.textContent.includes("Air · Not recorded"),full.querySelectorAll("svg").length,full.scrollWidth<=full.clientWidth+1];
  }),[0,2,"0",true,1,true]);
  await html.close();
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(
    new URL("./Ply UI.html?component=radar#playground", import.meta.url).href,
  );
  const root = p.locator(".lab-sample");
  const plot = root.locator("polygon[stroke=currentColor]");
  await plot.waitFor();
  await root.getByLabel("Room B", { exact: true }).check();
  await root.getByLabel("Room A", { exact: true }).check();
  await p.waitForTimeout(810);
  assert.equal((await plot.getAttribute("points")).split(" ")[0], "190,68");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await root.getByLabel("Room B", { exact: true }).check();
  assert.equal((await plot.getAttribute("points")).split(" ")[0], "190,91");
  const select = (id) => p.selectOption(".lab-picker", id);
  await select("icons");
  await root.locator("input").fill("Wine");
  await root.getByRole("button", { name: "Wine", exact: true }).click();
  assert.match(await root.locator("code").innerText(), /Wine/);
  await select("art-direction");
  await p.waitForFunction(() =>
    document
      .querySelector(".lab-sample .ply-atmosphere")
      ?.style.background.includes("rgb"),
  );
  await select("ledger");
  assert.equal(await root.getByRole("listitem").count(), 3);
  for (const id of [
    "palette",
    "surfaces",
    "sparkline",
    "donut",
    "line-chart",
    "area-chart",
    "meter",
    "editorial",
  ]) {
    await select(id);
    assert.ok(
      await p
        .locator(".lab-scroll")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      id,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Palette contrast, responsive foundations, radar reversal, artwork sampling and icon search passed.",
  );
} finally {
  await b.close();
}
