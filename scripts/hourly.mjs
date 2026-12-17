import { collect } from "./collect.mjs";
import { sources, merge } from "./sources.mjs";
import approved from "./approved.json";
export default {
  async scheduled(event, env) {
    const failed = [];
    const read = async (key) =>
      (await env.CACHE.get(key, "json")) ??
      (await (
        await fetch(
          "https://raw.githubusercontent.com/poorsol/MemeHub/main/public/" +
            key +
            ".json",
        )
      ).json());
    const old = await read("feed"),
      rows = [],
      now = new Date().toISOString();
    for (const [adapter, get] of Object.entries(sources)) {
      try {
        const allowed = (
          await get("MemeHub/1.0 (https://github.com/poorsol/MemeHub)")
        ).filter((m) => approved[m.id] === m.url);
        if (!allowed.length) throw Error();
        for (const row of allowed)
          rows.push({
            ...row,
            adapter,
            added: old.find((m) => m.id === row.id)?.added ?? now,
          });
      } catch {
        failed.push(adapter);
        rows.push(
          ...old.filter(
            (m) => m.adapter === adapter && approved[m.id] === m.url,
          ),
        );
      }
    }
    const feed = merge(rows);
    const social = await collect(await read("social"), (source) =>
      failed.push(source),
    );
    for (const [key, value] of Object.entries({ feed, social }))
      if (value.length)
        await env.CACHE.put(key, JSON.stringify(value), {
          expirationTtl: 7200,
        });
    await env.CACHE.put(
      "status",
      JSON.stringify({
        updated: now,
        feed: feed.length,
        social: social.length,
        failed,
      }),
    );
  },
};
