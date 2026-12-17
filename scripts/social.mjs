import { collect } from "./collect.mjs";
import { readFile, writeFile } from "node:fs/promises";
const path = "public/social.json";
const old = JSON.parse(await readFile(path, "utf8").catch(() => "[]"));
const result = await collect(old, () => {
  process.exitCode = 1;
});
await writeFile(path, JSON.stringify(result, null, 2) + "\n");
