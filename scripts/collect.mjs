export async function collect(old, onFailure) {
  const rows = [];
  async function get(url) {
    const r = await fetch(url, {
      signal: AbortSignal.timeout(18000),
      headers: {
        "User-Agent": "MemeHub/1.0 (https://github.com/poorsol/MemeHub)",
      },
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.json();
  }
  const sources = {
    async Bluesky() {
      const feed =
        "at://did:plc:vjyot2w7zeomrslomwpfxirl/app.bsky.feed.generator/aaaklnttvaage";
      const data = await get(
        "https://public.api.bsky.app/xrpc/app.bsky.feed.getFeed?limit=50&feed=" +
          encodeURIComponent(feed),
      );
      return data.feed.flatMap(({ post: p }) => {
        const image = p.embed?.images?.[0];
        if (
          !image ||
          p.labels?.length ||
          p.author.labels?.length ||
          p.record.labels?.values?.length ||
          p.record.reply ||
          !image.thumb.startsWith("https://cdn.bsky.app/")
        )
          return [];
        return [
          {
            author: p.author.handle,
            text: p.record.text || image.alt || "",
            url: image.thumb,
            link:
              "https://bsky.app/profile/" +
              p.author.did +
              "/post/" +
              p.uri.split("/").pop(),
            date: p.record.createdAt,
            likes: p.likeCount,
            shares: p.repostCount,
          },
        ];
      });
    },
    async Mastodon() {
      const data = await get(
        "https://mastodon.social/api/v1/timelines/tag/memes?limit=40",
      );
      return data.flatMap((p) => {
        const image = p.media_attachments[0];
        if (
          p.sensitive ||
          p.spoiler_text ||
          p.visibility !== "public" ||
          p.reblog ||
          p.in_reply_to_id ||
          image?.type !== "image" ||
          !image.preview_url?.startsWith("https://files.mastodon.social/")
        )
          return [];
        return [
          {
            author: p.account.acct,
            text:
              p.content.replace(/<[^>]*>/g, " ").replace(/&\w+;/g, " ") +
              " " +
              (image.description || ""),
            url: image.preview_url,
            link: "https://mastodon.social/@" + p.account.acct + "/" + p.id,
            date: p.created_at,
            likes: p.favourites_count,
            shares: p.reblogs_count,
          },
        ];
      });
    },
  };
  for (const [source, fn] of Object.entries(sources)) {
    try {
      const filtered = (await fn()).filter(
        (p) =>
          Number.isInteger(p.likes) &&
          Number.isInteger(p.shares) &&
          Date.parse(p.date) > 0 &&
          !/nsfw|porn|gore|nude|sex|explicit|18\+|fetish|hentai|onlyfans|fuck|boobs|naked|erotic/i.test(
            p.author + p.text,
          ),
      );
      if (!filtered.length) throw Error("No eligible posts");
      console.log(source, filtered.length, filtered[0].date);
      rows.push(
        ...filtered.map((p) => ({
          ...p,
          source,
          text: p.text.trim().slice(0, 150),
        })),
      );
    } catch (e) {
      console.warn(source, e.message);
      onFailure(source);
      rows.push(
        ...old.filter(
          (p) =>
            p.source === source &&
            Date.now() - Date.parse(p.date) < 7 * 86400000,
        ),
      );
    }
  }
  const seen = new Set();
  const result = rows.filter((p) => {
    const key = p.text.length > 35 ? p.text.toLowerCase() : p.url;
    if (seen.has(key) || seen.has(p.link) || seen.has(p.url)) return false;
    seen.add(key);
    seen.add(p.link);
    seen.add(p.url);
    return true;
  });
  return result;
}
