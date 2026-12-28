import { strict as assert } from "node:assert";
import { chromium } from "playwright";
import { build } from "esbuild";
import {
  calendarDays,
  calendarLayout,
  shiftDate,
  shiftMonth,
  patchRows,
  patchStats,
  tableRows,
  tablePage,
} from "./dist/index.js";
assert.equal(shiftDate("2024-02-28", 1), "2024-02-29");
assert.equal(shiftDate("2026-03-08", 1), "2026-03-09");
assert.equal(shiftMonth("2026-12-31", 1), "2027-01-01");
assert.throws(() => calendarDays("2026-02-29"), RangeError);
const date = "2027-01-01";
assert.equal(calendarDays(date, 0)[0], "2026-12-27");
assert.equal(calendarDays(date, 1, true).length, 42);
const events = [
  [600, 690],
  [465, 555],
  [555, 645],
  [690, 760],
  [780, 810],
].map(([start, end], i) => ({
  id: String(i),
  title: "Job " + i,
  date,
  start,
  end,
}));
assert.deepEqual(
  calendarLayout(events, date, 480, 720).map((s) => [
    s.start,
    s.end,
    s.lane,
    s.lanes,
  ]),
  [
    [480, 555, 0, 1],
    [555, 645, 0, 2],
    [600, 690, 1, 2],
    [690, 720, 0, 1],
  ],
);
const file = {
  path: "static/example.txt",
  oldStart: 7,
  newStart: 14,
  lines: ["remove", "context", "remove", "add", "context"].map((kind) => ({
    kind,
    text: "<img src=x>",
  })),
};
assert.deepEqual(patchStats([file]), { added: 1, removed: 2 });
assert.deepEqual(
  patchRows(file).map((r) => [r.before, r.after]),
  [
    [7, undefined],
    [8, 14],
    [9, undefined],
    [undefined, 15],
    [10, 16],
  ],
);
assert.deepEqual(tablePage(5, 9, 2), { start: 4, end: 5, page: 2 });
assert.deepEqual(
  tableRows(
    [11, 2, 35],
    [{ name: "Value", value: (v) => v, format: (v) => v + " m" }],
    "m",
    0,
    1,
  ),
  [2, 11, 35],
);
// Exercise a second consumer with external pagination and a fixed parent viewport.
const {
  outputFiles: [bundle],
} = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
 import {useState} from "react"
 import {createRoot} from "react-dom/client"
 import {Ply,Workspace,CalendarGrid,CodeDiff,DataTable} from "./dist/react.js"
 function Fixture(){
 const [query,change]=useState({page:0,direction:"asc",search:""})
 const [day,pick]=useState("2027-01-01")
 return <Ply><Workspace end={{title:"Inspect",width:220,collapseAt:600,content:<CodeDiff file={${JSON.stringify(file)}}/>}}>
 {({endToggle})=><>{endToggle}
 <DataTable label="Tickets" query={query} onQueryChange={change} totalRows={25} pageSize={2} rows={[11+query.page*2,12+query.page*2]} columns={[{id:"count",name:"Count",value:n=>n}]} />
 <output id="query">{JSON.stringify(query)}</output>
 <CalendarGrid date={day} onDateChange={pick} events={${JSON.stringify(events)}} onEvent={e=>pick(e.date)}/>
 </>}</Workspace></Ply>
 }
 createRoot(document.getElementById("app")).render(<Fixture/>)
 `,
  },
  bundle: true,
  jsx: "automatic",
  write: false,
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(4000);
  await page.setContent('<div id="app" style="width:1300px"></div>');
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ content: bundle.text });
  await page.locator(".ply-week-grid").waitFor();
  assert.equal(await page.locator(".ply-diff img").count(), 0);
  assert.match(await page.locator(".ply-diff").textContent(), /<img/);
  const rows = page.locator("tbody td");
  await page.getByRole("button", { name: "Next" }).click();
  assert.deepEqual(await rows.allTextContents(), ["13", "14"]);
  await page.locator("thead button").click();
  assert.equal(
    JSON.parse(await page.locator("#query").textContent()).sort,
    "count",
  );
  assert.deepEqual(await rows.allTextContents(), ["11", "12"]);
  await page.getByRole("searchbox").fill("other");
  assert.equal(
    JSON.parse(await page.locator("#query").textContent()).search,
    "other",
  );
  assert.equal(await rows.count(), 2);
  const setWidth = (n) =>
    page
      .locator("#app")
      .evaluate((el, width) => (el.style.width = width + "px"), n);
  await setWidth(360);
  await page.locator(".ply-agenda").waitFor();
  const inspect = page.getByRole("button", { name: "Inspect" });
  await inspect.click();
  await page.getByRole("dialog").waitFor();
  assert.equal(await page.locator(".ply-diff").count(), 1);
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () => document.activeElement.textContent === "Inspect",
  );
  await setWidth(1300);
  await page.locator(".ply-week-grid").waitFor();
  assert.equal(await page.locator(".ply-diff").count(), 1);
  await page.goto(new URL("index.html", import.meta.url).href);
  const demo = page.locator("#rich-table .sample");
  await demo.locator("th button").last().click();
  assert.match(await demo.locator("tbody tr").first().textContent(), /Canvas/);
  await demo.getByRole("button", { name: "Next" }).click();
  await page.waitForFunction(
    () => document.activeElement.textContent === "Previous",
  );
  await demo.getByRole("button", { name: "A1" }).click();
  await demo.getByRole("dialog").waitFor();
  console.log(
    "Calendar arithmetic, overlaps, container resizing, escaped patches, custom cells and external paging passed",
  );
} finally {
  await browser.close();
}
