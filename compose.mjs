import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const base = path.dirname(fileURLToPath(import.meta.url));
const load = (file) => fs.readFileSync(path.join(base, file));
const catalog = JSON.parse(load("catalog.json"));
const pkg = JSON.parse(load("package.json"));
const [command, spec, directory] = process.argv.slice(2);
const requireValid = (condition, message) => {
  if (!condition) throw new Error(message);
};
const json = (o) => JSON.stringify(o, null, 2) + "\n";
const allowed = (obj, keys) =>
  obj &&
  typeof obj === "object" &&
  !Array.isArray(obj) &&
  Object.keys(obj).every((k) => keys.includes(k));
function generate(plan) {
  requireValid(
    allowed(plan, ["version", "theme", "sections"]),
    "Unexpected plan properties",
  );
  requireValid(
    plan.version === catalog.version && plan.version === pkg.version,
    "Library version mismatch",
  );
  requireValid(["light", "dark"].includes(plan.theme), "Choose light or dark");
  requireValid(
    Array.isArray(plan.sections) &&
      plan.sections.length > 0 &&
      plan.sections.length <= catalog.items.length,
    `Expected 1–${catalog.items.length} sections`,
  );
  const files = new Map();
  const put = (name, value) => files.set(name, Buffer.from(value));
  const sources = [],
    views = [];
  for (const [i, section] of plan.sections.entries()) {
    requireValid(
      allowed(section, ["id", "span"]) &&
        [undefined, "half", "full"].includes(section.span),
      "Invalid section " + i,
    );
    const entry = catalog.items.find((x) => x.id === section.id);
    requireValid(entry, "Unknown component at position " + i);
    const name = "Block" + i;
    const file = name + "-" + entry.id;
    const react = entry.react
      .replaceAll("@davekilljoy/plyui/react", "./ply/react.js")
      .replaceAll("@davekilljoy/plyui/styles.css", "./ply/styles.css");
    put(file + ".tsx", react);
    sources.push(`import ${name} from './${file}'`);
    views.push(
      `<section aria-label="${entry.name}" data-ply="${entry.id}" className="${section.span ?? "full"}"><${name}/></section>`,
    );
    for (const asset of ["cover.svg", "night.svg", "dawn.svg", "sample.wav"])
      if (entry.react.includes("./" + asset))
        put("public/" + asset, load("docs/" + asset));
  }
  for (const name of [
    ...[
      "visual",
      "charts","chart-core","chart-dom","artwork-zoom",
      "glyphs",
      "collections",
      "layout",
      "scroll",
      "inputs",
      "flows",
      "controls",
      "calendar",
      "workspace",
      "patterns",
      "experience","runtime","dom","reflow","continuity","shell","structure","collection-core","collection-ui","collection-dom","interaction","interaction-ui","interaction-dom",
      "review",
      "table",
    ].flatMap((x) => [x + ".js", x + ".d.ts"]),
    "react.js",
    "core.js",
    "effects.js",
    "effects.d.ts",
    "extended.js",
    "react.d.ts",
    "core.d.ts",
    "extended.d.ts",
    "styles.css",
    "icons-license.txt",
  ])
    put("ply/" + name, load("dist/" + name));
  put("ply/LICENSE", load("LICENSE"));
  put("composition.json", json(plan));
  put(
    "index.html",
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ply workspace</title></head><body style="margin:0"><div id="app"></div><script type="module" src="./main.tsx"></script></body></html>',
  );
  put(
    "main.tsx",
    `import { StrictMode } from 'react'
import {createRoot} from 'react-dom/client'
import {Ply} from './ply/react.js'
import './layout.css'
${sources.join("\n")}
createRoot(document.getElementById('app')!).render(
 <StrictMode>
  <Ply theme="${plan.theme}">
   <main className="workspace">
    ${views.join("\n    ")}
   </main>
  </Ply>
 </StrictMode>
)
`,
  );
  put(
    "layout.css",
    `.workspace {margin:auto;max-width:1060px;min-height:100dvh;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;align-content:start;padding:clamp(12px,3vw,32px)}
.workspace section {min-width:0;padding:clamp(14px,2vw,26px);background:var(--ply-panel);border:1px solid var(--ply-line);border-radius:18px;overflow-wrap:anywhere}
.full {grid-column:1/-1}
@media(max-width:760px){.workspace{grid-template-columns:minmax(0,1fr)}}
`,
  );
  put(
    "tsconfig.json",
    json({
      compilerOptions: {
        strict: true,
        jsx: "react-jsx",
        module: "ESNext",
        moduleResolution: "Bundler",
        target: "ES2022",
        noEmit: true,
        skipLibCheck: true,
      },
      include: ["*.tsx"],
    }),
  );
  put(
    "package.json",
    json({
      name: "ply-workspace",
      private: true,
      type: "module",
      scripts: {
        dev: "vite",
        check: "tsc",
        build: "tsc && vite build --base=./",
      },
      dependencies: { react: "19.3.1", "react-dom": "19.3.1" },
      devDependencies: {
        "@types/react": "19.3.4",
        "@types/react-dom": "19.3.0",
        typescript: "5.9.3",
        vite: "8.4.5",
      },
    }),
  );
  return files;
}
try {
  requireValid(
    ["create", "verify"].includes(command) && spec && directory,
    "Usage: node compose.mjs create|verify plan.json folder",
  );
  const files = generate(
    JSON.parse(fs.readFileSync(spec, "utf8").replace(/^\\uFEFF/, "")),
  );
  const target = path.resolve(directory);
  if (command === "create") {
    requireValid(
      !fs.existsSync(target),
      "Use a new destination to protect existing work",
    );
    fs.mkdirSync(target);
    for (const [file, bytes] of files) {
      fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
      fs.writeFileSync(path.join(target, file), bytes, { flag: "wx" });
    }
  } else {
    const diff = [];
    for (const [file, bytes] of files) {
      const actual = path.join(target, file);
      if (!fs.existsSync(actual) || !bytes.equals(fs.readFileSync(actual)))
        diff.push(file);
    }
    requireValid(!diff.length, "Changed or missing: " + diff.join(", "));
  }
  console.log(command + " · " + files.size + " managed files · " + target);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
