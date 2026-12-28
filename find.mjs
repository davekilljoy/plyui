import { readFileSync } from "node:fs";
const { items, usage, experiences, compositions } = JSON.parse(
  readFileSync(new URL("catalog.json", import.meta.url)),
);
const args = process.argv.slice(2);
if (args[0] === "--composition") {
  const result = args[1]
    ? compositions.find((c) => c.name.toLowerCase() === args[1].toLowerCase())
    : compositions.map((c) => [c.name, c.primary_action, c.examples]);
  if (result) console.log(JSON.stringify(result, null, 2));
  else {
    console.error("Unknown composition");
    process.exitCode = 1;
  }
} else if (args[0] === "--experience") {
  const result = args[1]
    ? experiences.find((x) => x.experience === args[1])
    : experiences;
  if (result) console.log(JSON.stringify(result, null, 2));
  else {
    console.error("Unknown experience. Run --experience for the list.");
    process.exitCode = 1;
  }
} else if (args[0] === "--get") {
  const item = items.find((x) => x.id === args[1]);
  if (item) console.log(JSON.stringify({ usage, ...item }, null, 2));
  else {
    console.error("Unknown ID. Run without arguments for the catalog.");
    process.exitCode = 1;
  }
} else {
  const html = args.includes("--html");
  if (html) args.splice(args.indexOf("--html"), 1);
  const matches = items.filter(
    (x) =>
      (!html || x.frameworks.includes("html")) &&
      args.every((q) =>
        [x.id, x.group, x.name, x.note, x.tags]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
      ),
  );
  console.log(
    matches.map((x) => [x.group, x.id, x.name].join("\t")).join("\n"),
  );
  if (!matches.length) process.exitCode = 1;
}
