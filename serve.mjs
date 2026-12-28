import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

// Exact public file list. No URL is ever joined to a filesystem path.
const files = new Map([
  ["/", "Ply UI.html"],
  ["/index.html", "Ply UI.html"],
]);
const root = "examples/apps/";
for(const path of ["dist/styles.css","dist/ply.global.js"])files.set("/"+path,path);
const allow = (part) => files.set("/" + root + part, root + part);
for (const name of [
  "index.html",
  "apps.js","cinema.html","gridiron.html","cinema.css",
  "apps.css",
  "licenses.txt",
  "credits.txt",
])
  allow(name);
for (const id of [
  "cinema","gridiron","cellar","mealtable",
  "music",
  "calendar",
  "resort",
  "football",
  "harness",
]) {
  for (const suffix of ["-desktop.png", "-phone.png", "-thumb.jpg"])
    allow("shots/" + id + suffix);
}
for(const id of ["robot","coco","luca","wall","inside","totoro","zoo","nemo","flow","dragon","rat","toy"]) allow("assets/cinema/"+id+".svg");
for (const id of ["dive", "awake", "bloom", "migration", "spaces"]) {
  allow("assets/" + id + ".wav");
  allow("assets/" + id + ".svg");
}
for (const name of [
  "linguine",
  "salmon",
  "soup",
  "tacos",
  "pesto",
  "pizza",
  "salad",
])
  allow("assets/" + name + ".svg");
for (const i of [0, 1, 2, 4, 5, 8, 10]) allow("assets/" + i + ".svg");
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  png: "image/png",
  svg: "image/svg+xml",
  jpg: "image/jpeg",
  wav: "audio/wav",
};
const compressed = new Map();
const port = Number(process.env.PLY_PORT || 18446);
createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method))
    return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  const name = files.get(req.url.split("?")[0]);
  if (!name) return res.writeHead(404).end();
  try {
    const data = await readFile(new URL(name, import.meta.url));
    const ext = name.split(".").pop();
    let body = data,
      status = 200;
    if (ext === "wav") {
      res.setHeader("Accept-Ranges", "bytes");
      if (req.headers.range) {
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if (!range || (!range[1] && !range[2]))
          return res
            .writeHead(416, { "Content-Range": "bytes */" + data.length })
            .end();
        const start = range[1]
          ? Number(range[1])
          : Math.max(0, data.length - Number(range[2]));
        const end =
          range[1] && range[2]
            ? Math.min(data.length - 1, Number(range[2]))
            : data.length - 1;
        if (start > end)
          return res
            .writeHead(416, { "Content-Range": "bytes */" + data.length })
            .end();
        status = 206;
        body = data.subarray(start, end + 1);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${data.length}`);
      }
    } else if (
      types[ext].startsWith("text/") &&
      /\bgzip\b/.test(req.headers["accept-encoding"] || "")
    ) {
      if (!compressed.get(name)?.data.equals(data))
        compressed.set(name, { data, bytes: gzipSync(data) });
      res.setHeader("Content-Encoding", "gzip");
      body = compressed.get(name).bytes;
    }
    res.writeHead(status, {
      "Content-Type": types[ext],
      "Content-Length": body.length,
      "Cache-Control": "private, no-cache",
      Vary: "Accept-Encoding",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": name.startsWith(root)&&ext==="html" ? "SAMEORIGIN" : "DENY",
      "Permissions-Policy": "camera=(), geolocation=(), microphone=(self)",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(503).end("Ply UI is rebuilding. Refresh in a moment.");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Ply UI ready at http://127.0.0.1:" + port + "/"),
);
