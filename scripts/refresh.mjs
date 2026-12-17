import approved from "./approved.json" with { type: "json" };
import { readFile, writeFile, rename } from "node:fs/promises";
import { sources, merge, safe } from "./sources.mjs";
const path = "public/feed.json";
let old = [];
try {
  old = JSON.parse(await readFile(path, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
const previous = new Map(old.map((m) => [m.id, m]));
const items = [],
  now = new Date().toISOString();
for (const [adapter, get] of Object.entries(sources)) {
  try {
    const rows = await get(
      "MemeHub/1.0 (" +
        (process.env.GITHUB_REPOSITORY
          ? "https://github.com/" + process.env.GITHUB_REPOSITORY
          : "interactive local development") +
        ")",
    );
    const eligible = rows.filter((m) => approved[m.id] === m.url);
    if (!eligible.length) throw Error("No permitted items");
    console.log(adapter, rows.length);
    for (const row of eligible)
      items.push({
        ...row,
        adapter,
        added: previous.get(row.id)?.added ?? now,
      });
  } catch (e) {
    console.warn(adapter, e.message);
    process.exitCode = 1;
    items.push(
      ...old.filter(
        (m) =>
          approved[m.id] === m.url &&
          m.adapter === adapter &&
          (adapter !== "commons" ? safe(m.name) : true),
      ),
    );
  }
}
const feed = merge(items);
if (!feed.length) throw Error("No usable cache");
await writeFile(path + ".tmp", JSON.stringify(feed, null, 2) + "\n");
await rename(path + ".tmp", path);
