import "./illustrations.mjs";
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { sample } from "../../docs/music.mjs";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL(".", import.meta.url));
// Browsers can keep playing the fixture during a rebuild on Windows.
const out = (name, data) => {
  try {
    if (readFileSync(dir + name).equals(Buffer.from(data))) return;
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  writeFileSync(dir + name, data);
};
const audio = JSON.parse(readFileSync(dir + "tracks.json"));
audio.forEach(({ seconds, id }, i) =>
  out(
    "assets/" + id + ".wav",
    sample(seconds, [0, 3, -4, 7, -2][i], [2, 2.4, 1.6, 2.25, 1.85][i]),
  ),
);
await build({
  absWorkingDir: dir,
  entryPoints: ["main.tsx"],
  bundle: true,
  jsx: "automatic",
  outfile: "apps.js",
  minify: true,
  loader: { ".svg":"dataurl", ".woff2": "dataurl" },
  legalComments: "inline",
  define: { "process.env.NODE_ENV": '"production"' },
});
out(
  "licenses.txt",
  [
    "@fontsource-variable/newsreader","@fontsource-variable/fraunces",
    "@fontsource-variable/inter",
    "@fontsource/anton",
    "react",
    "react-dom",
    "scheduler",
    "lucide-react",
  ]
    .map(
      (x) =>
        x +
        "\n" +
        readFileSync(dir + "../../node_modules/" + x + "/LICENSE", "utf8"),
    )
    .join("\n\n"),
);
