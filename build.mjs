import { recipe } from "./docs/recipes.mjs";
import { build } from "esbuild";
import {
  mkdirSync,
  readFileSync as read,
  writeFileSync as write,
  copyFileSync as copy,
} from "node:fs";
import { items, icon, dialogHead } from "./docs/items.mjs";
import { sample } from "./docs/music.mjs";
import { format } from "prettier";
mkdirSync("output", { recursive: true });
const css = read("src/core.css", "utf8")+"\n"+read("src/scroll.css","utf8");
write("dist/core.css", css);
write(
  "dist/styles.css",
  css +
    "\n" +
    read("src/extended.css", "utf8") +
    "\n" +
    read("src/compositions.css", "utf8") +
    "\n" +
    read("src/visual.css", "utf8") + "\n" + read("src/patterns.css","utf8") + "\n" + read("src/experience.css","utf8")+"\n"+read("src/structure.css","utf8")+"\n"+read("src/collection.css","utf8")+"\n"+read("src/interaction.css","utf8"),
);
copy(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "docs/inter.woff2",
);
copy(
  "node_modules/@fontsource-variable/inter/LICENSE",
  "docs/inter-license.txt",
);
copy("node_modules/lucide/LICENSE", "docs/icons-license.txt");
copy("node_modules/lucide/LICENSE", "dist/icons-license.txt");
write("docs/sample.wav", sample());
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
import {vanilla} from "./docs/vanilla.mjs";
const liveReact=items.filter(x=>x.reactOnly).map(x=>x.id);
const setup = items
  .map(
    (x) =>
      `{const root=document.querySelector('#${x.id} .sample');${x.setup}\n}`,
  )
  .join("\n");

for (const item of items) {
 if(vanilla[item.id]){[item.html,item.setup=""]=vanilla[item.id];item.reactOnly=false}
 item.frameworks=item.reactOnly?["react"]:["react","html"];
  item.react = await format(recipe(item.id), {
    parser: "typescript",
    semi: false,
  });
  item.html = await format(item.html, {
    parser: "html",
    printWidth: 95,
    htmlWhitespaceSensitivity: "ignore",
  });
  if (item.setup)
    item.setup = await format(item.setup, { parser: "babel", semi: false });
}
const previews = items
  .map((x, i) =>
    x.react
      .replace(/^import .*$/gm, "")
      .replace(
        "export default function Example()",
        "function Preview" + i + "()",
      )
      .replace("./sample.wav", "docs/sample.wav")
      .replaceAll("./cover.svg", "docs/cover.svg")
      .replaceAll("./dawn.svg", "docs/dawn.svg")
      .replaceAll("./night.svg", "docs/night.svg"),
  )
  .join("\n");
const previewMap = items
  .map((x, i) => JSON.stringify(x.id) + ": Preview" + i)
  .join(",");
const codeView = `import * as UI from './dist/react.js'
import {useState,useId,useRef} from 'react'
import {createRoot} from 'react-dom/client'
${previews}
const components={${previewMap}}
for(const id of ${JSON.stringify(liveReact)}){
 const Component=components[id]; createRoot(document.querySelector("#"+id+" .sample")).render(<Component/>)
}
const rendered=new Map()
function preview(article,open){
 const target=article.querySelector('.react-preview')
 const Component=components[article.id]
 if(open&&!rendered.has(article)){
  const live=createRoot(target)
  rendered.set(article,live)
  live.render(<Component/>)
 }else if(!open&&rendered.has(article)){rendered.get(article).unmount();rendered.delete(article)}
 target.hidden=!open
}
`;
await build({
  stdin: {
    contents:
      codeView +
      `\nimport * as ui from './dist/index.js';ui.mount(document);${setup}\n${read("docs/page.js", "utf8")}\n${read("docs/playground.tsx", "utf8")}`,
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  jsx: "automatic",
  bundle: true,
  outfile: "docs/view.js",
  minify: true,
  legalComments: "inline",
});
const apps = JSON.parse(read("examples/apps/manifest.json", "utf8")).map(
  (a) => ({
    ...a,
    url: "examples/apps/index.html?app=" + a.id,
    source: "examples/apps/" + a.id[0].toUpperCase() + a.id.slice(1) + ".tsx",
  }),
);
const experiences=JSON.parse(read("docs/experiences.json","utf8"));
const catalog = {
  experiences,
  compositions:JSON.parse(read("docs/compositions.json","utf8")),
  apps,
  name: "@davekilljoy/plyui",
  version: JSON.parse(read("package.json")).version,
  usage:
    "Use the react field with @davekilljoy/plyui/react inside Ply. Items marked reactOnly require React. For HTML recipes import styles.css and * as ui from @davekilljoy/plyui. Wrap in .ply. Set root to your preview container, insert the HTML, call const dispose = ui.mount(root), then run setup. Dispose on unmount. Use unique IDs and radio names. Setup handlers demonstrate local behavior. Wire them to your app.",
  items,
};
write("catalog.json", JSON.stringify(catalog, null, 2));
const groups = ["Core", "Foundations", "Compositions", "Chat", "Extended"];
const featured = [
  "transitions",
  "flourish",
  "buttons",
  "sizes",
  "compare",
  "async",
  "number",
];
const order = [
  ...featured.map((id) => items.find((x) => x.id === id)),
  ...groups.flatMap((group) =>
    items.filter((x) => x.group === group && !featured.includes(x.id)),
  ),
];
const nav = groups
  .map(
    (g) =>
      `<div class="group"><h2>${g}<span>${items.filter((x) => x.group === g).length}</span></h2>${order
        .filter((x) => x.group === g)
        .map((x) => `<a href="#${x.id}">${icon(x.glyph, 17)}${x.name}</a>`)
        .join("")}</div>`,
  )
  .join("");

const examples = order
  .map((x, i) => {
    const code =
      '<section class="ply" id="example-' +
      x.id +
      '">\n' +
      x.html +
      "</section>\n" +
      ('\n<script type="module">\nimport * as ui from "@davekilljoy/plyui"\n// Import @davekilljoy/plyui/styles.css in your app entry point.\nconst root = document.getElementById("example-' +
        x.id +
        '")\nconst dispose = ui.mount(root)\n' +
        x.setup +
        "</script>");
    return `${!i || x.group !== order[i - 1].group ? '<h2 class="section">' + x.group + "</h2>" : ""}<article data-group="${x.group}" id="${x.id}" data-tags="${x.tags} ${x.group}">
 <div class="head"><h3><a href="#${x.id}">${x.name}</a></h3><button type="button" class="code-toggle" aria-label="View ${x.name} code" aria-expanded="false" aria-controls="source-${x.id}">${icon("CodeXml", 17)}<span>Code</span></button></div>
 <div class="sample">${vanilla[x.id]?"":x.html.replaceAll("./dawn.svg", "docs/dawn.svg").replaceAll("./night.svg", "docs/night.svg").replace("cover.svg", "docs/cover.svg").replace('src="sample.wav"', 'src="docs/sample.wav"')}</div>
 <div class="source" id="source-${x.id}" hidden><div class="ply-toolbar"><button class="lang ply-btn" aria-pressed="true">React</button>${x.reactOnly ? "" : '<button class="lang ply-btn" aria-pressed="false">HTML</button>'}<button type="button" class="copy ply-btn">Copy</button></div><div class="react-preview" hidden></div><pre tabindex="0"><code>${escape(x.react)}</code>${x.reactOnly ? "" : "<code hidden>" + escape(code) + "</code>"}</pre></div>
 <p class="note">${x.note}</p>${x.examples?`<div class="structure-links">${x.examples.map(id=>`<a href="?component=app-${id}#playground">${apps.find(a=>a.id===id).name}</a>`).join("")}</div>`:""}</article>`;
  })
  .join("");
const logo =
  '<svg width="32" height="32" aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" d="M1 22 16 14l15 8-15 8z"/><path fill="var(--ply-panel)" d="M0 17 16 8l16 9-16 9z"/><path fill="currentColor" d="M1 15 16 7l15 8-15 8z"/><path fill="var(--ply-panel)" d="M0 10 16 1l16 9-16 9z"/><path fill="var(--ply-bright)" d="M1 8 16 0l15 8-15 8z"/></svg>';
write(
  "index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ply UI · Component library</title><link rel="stylesheet" href="dist/styles.css"><link rel="stylesheet" href="docs/page.css"><script defer src="docs/view.js"></script></head>
<body class="ply" id="top"><a class="skip" href="#main">Skip to components</a>
<aside><a class="brand" href="#top">${logo} Ply UI <small>v${catalog.version}</small></a>
<label class="search">${icon("Search", 17)}<input type="search" placeholder="Find a component" aria-label="Find a component"><kbd>/</kbd></label>
<nav aria-label="Components"><a href="#top" aria-current="location">${icon("LayoutGrid", 17)}Overview</a><a href="#experiences">${icon("Compass",17)}Experiences</a><a href="#apps">${icon("PanelsTopLeft", 17)}App examples</a><a href="#playground">${icon("SlidersHorizontal", 17)}Playground</a><a href="#coverage">${icon("ClipboardList", 17)}Coverage notes</a>${nav}</nav></aside>
<main id="main">
<header><button class="mobile ply-btn" data-kind="quiet" data-icon aria-label="Toggle navigation" aria-expanded="false">${icon("Menu")}</button>
<div class="crumb">${icon("LibraryBig", 18)} Library ${icon("ChevronRight", 14)} <strong>Components</strong></div>
<div class="tools"><a class="ply-btn" href="#playground">${icon("SlidersHorizontal", 16)} Playground</a><button class="ply-btn" data-icon data-kind="quiet" id="theme" aria-label="Dark theme" aria-pressed="false">${icon("Moon")}${icon("Sun")}</button>
<button class="ply-btn" data-kind="quiet" data-ply-open="install">${icon("BookOpen", 17)} Get started</button></div></header>
<div class="wrap"><div class="intro"><div><h1>Component library</h1><p>${items.length} examples · React and HTML</p></div>
<label class="ply-choice">Motion<input type="checkbox" class="ply-switch" id="motion" role="switch" checked></label></div>
<section id="experiences" aria-label="Experience patterns"><h2>Experience patterns</h2>
<div class="experience-grid">${experiences.map(({experience,goal,components,app,acceptance,...contract})=>{
const example=apps.find(a=>a.id===app)
return `<details><summary>${experience[0].toUpperCase()+experience.slice(1)}</summary><p>${goal}</p><dl>${Object.entries(contract).map(([k,v])=>`<div><dt>${k.replace("_"," ")}</dt><dd>${v}</dd></div>`).join("")}</dl>
<div class="experience-links">${components.map(id=>`<a href="?component=${id}#playground">${items.find(i=>i.id===id).name}</a>`).join("")}</div><p>${acceptance}</p><a class="ply-btn" href="${example.url}">Open ${example.name} ${icon("ArrowUpRight",15)}</a></details>`
}).join("")}</div>
<h2>Composition decisions</h2><div class="experience-grid">${catalog.compositions.map(c=>`<details><summary>${c.name.replace(/([a-z])([A-Z])/g,"$1 $2")}</summary><p>${c.primary_action} · ${c.primary_content}</p><dl>${[["Navigation",c.composition.navigation],["Hierarchy",c.composition.hierarchy],["Sparse",c.composition.sparse_content],["Overflow",c.composition.overflow],["Continuity",c.continuity.drafts],["Motion",c.motion.collection],["Artwork",c.artwork.fit]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><div class="experience-links">${c.examples.map(id=>`<a href="?component=app-${id}#playground">${apps.find(a=>a.id===id).name}</a>`).join("")}</div></details>`).join("")}</div></section>
<section id="apps" aria-labelledby="apps-title"><div class="head"><h2 id="apps-title">App examples</h2><a href="examples/apps/index.html">All screenshots ${icon("ArrowUpRight", 16)}</a></div>
<div class="app-links">${apps.map((a) => `<a href="${a.url}" data-name="${a.name}"><img width="320" height="200" alt="" src="examples/apps/shots/${a.id}-thumb.jpg"><span>${a.category}</span></a>`).join("")}</div></section>
<div class="grid">${examples}</div><p id="none" hidden>No matches. Try “slider” or “navigation”.</p>
<section id="coverage">
<h2>Coverage notes</h2>
<p>Version ${catalog.version} · ${items.length} React examples · ${items.filter((x) => !x.reactOnly).length} HTML examples</p>
<details class="ply-details"><summary>Motion and fallbacks</summary><div class="ply-detail-body">Try a transition, then interrupt it. The image label shows the rendering path used on this device. With WebGL2 unavailable, Ply uses a short fade. Reduced motion switches images immediately.</div></details>
<details class="ply-details"><summary>What needs app integration</summary><div class="ply-detail-body">Uploads and streaming replies use local simulations. Supply a transport and honor its abort signal. The grid virtualizes fixed-height rows. DataTable accepts externally paged records. Page motion is optional and leaves history, titles and scroll restoration to the app. Mic mode shows levels without recording or transcribing audio.</div></details>
</section>
<footer class="end"><a href="#top">Back to top</a><a href="README.md">Integration notes</a><a href="catalog.json">JSON catalog</a></footer></div></main>
<dialog class="ply-dialog ply-surface" id="install" aria-labelledby="start">${dialogHead("Use Ply UI", "start")}<div class="ply-dialog-body">
<p>From your web project, install the local package.</p><pre>npm install "../plyui"</pre>
<p>For React 19, import { Ply } from @davekilljoy/plyui/react and wrap the examples in &lt;Ply&gt;. Code shows typed components first. The composition generator uses React. Test the HTML bundle in <a href="examples/apps/cinema.html">Cinema</a> or <a href="examples/apps/gridiron.html">Gridiron</a>. Each available HTML version has its own source tab.</p><p>For plain HTML, import the styles and mount once on a container with the <code>ply</code> class. Keep the cleanup function for unmount.</p>
<pre>import '@davekilljoy/plyui/styles.css'
import * as ui from '@davekilljoy/plyui'
const root = document.querySelector('.ply')
const dispose = ui.mount(root)</pre>
<p>Open Code on any example for its markup and behavior. Replace demo handlers, IDs and assets for your app.</p>
</div></dialog>
<dialog id="playground" aria-label="Component playground"><div id="lab"></div></dialog></body></html>`,
);

await build({
  entryPoints: ["dist/index.js"],
  bundle: true,
  format: "iife",
  globalName: "Ply",
  outfile: "dist/ply.global.js",
});
const inline = (file, mime) =>
  "data:" + mime + ";base64," + read(file).toString("base64");
const standaloneJS = read("docs/view.js", "utf8")
  .replaceAll("docs/dawn.svg", inline("docs/dawn.svg", "image/svg+xml"))
  .replaceAll("docs/night.svg", inline("docs/night.svg", "image/svg+xml"))
  .replaceAll("docs/cover.svg", inline("docs/cover.svg", "image/svg+xml"))
  .replaceAll("docs/sample.wav", inline("docs/sample.wav", "audio/wav"));
const single = read("index.html", "utf8")
  .replace(/examples\/apps\/shots\/[a-z]+-thumb\.jpg/g, (p) =>
    inline(p, "image/jpeg"),
  )
  .replace(
    '<link rel="stylesheet" href="dist/styles.css">',
    () => "<style>" + read("dist/styles.css", "utf8") + "</style>",
  )
  .replace(
    '<link rel="stylesheet" href="docs/page.css">',
    () =>
      "<style>" +
      read("docs/page.css", "utf8").replace(
        "inter.woff2",
        inline("docs/inter.woff2", "font/woff2"),
      ) +
      "</style>",
  )
  .replace('<script defer src="docs/view.js"></script>', "")
  .replaceAll("docs/dawn.svg", inline("docs/dawn.svg", "image/svg+xml"))
  .replaceAll("docs/night.svg", inline("docs/night.svg", "image/svg+xml"))
  .replace("docs/cover.svg", inline("docs/cover.svg", "image/svg+xml"))
  .replace("docs/sample.wav", inline("docs/sample.wav", "audio/wav"))
  .replace(
    '<a href="README.md">Integration notes</a><a href="catalog.json">JSON catalog</a>',
    '<a download="catalog.json" href="' +
      inline("catalog.json", "application/json") +
      '">Save JSON catalog</a>',
  )
  .replace(
    "</body>",
    () =>
      "<script>" +
      standaloneJS.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
write(
  "Ply UI.html",
  single +
    "\n<!-- " +
    read("LICENSE", "utf8") + "\n" +
    read("docs/icons-license.txt", "utf8") +
    "\n" +
    read("docs/inter-license.txt", "utf8") +
    read("node_modules/react/LICENSE", "utf8") +
    " -->",
);
