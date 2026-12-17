import test from "node:test";
import assert from "node:assert/strict";
import { merge, safe } from "../scripts/sources.mjs";
import { onRequestGet } from "../functions/api/feed.js";
import feed from "../public/feed.json" with { type: "json" };
import allowed from "../scripts/approved.json" with { type: "json" };
test("cache integrity and restricted media", () => {
  assert.ok(feed.length);
  assert.equal(merge(feed).length, feed.length);
  for (const m of feed) {
    assert.equal(allowed[m.id], m.url);
    assert.ok(m.link.startsWith("https://"));
    if (m.source === "Imgflip") {
      assert.ok(safe(m.name));
      assert.ok(!m.license);
    } else assert.ok(m.license && m.artist);
  }
  assert.ok(!safe("NSFW"));
  assert.ok(!safe("Drake Hotline Bling nude"));
});
test("duplicates by URL, ID, normalized title and file hash", () => {
  const [a, b] = feed;
  for (const key of ["url", "id", "name", "hash"]) {
    const first = { ...a, hash: "abc" };
    assert.equal(merge([first, { ...b, [key]: first[key] }]).length, 1);
  }
  assert.equal(
    merge([a, { ...b, name: " " + a.name.toUpperCase() }]).length,
    1,
  );
});
test("Worker falls back to packaged metadata", async () => {
  const response = await onRequestGet({
    request: new Request("https://example.org/api/feed"),
    env: {
      ASSETS: {
        fetch: async (url) => {
          assert.equal(url.pathname, "/feed.json");
          return Response.json(feed);
        },
      },
    },
  });
  assert.deepEqual(await response.json(), feed);
});
