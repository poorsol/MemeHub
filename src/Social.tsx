import { useState, useEffect } from "react";
import { Heart, Repeat2, ExternalLink } from "lucide-react";
type Post = {
  author: string;
  text: string;
  source: string;
  url: string;
  link: string;
  likes: number;
  shares: number;
  date: string;
};
export default function Social({ query }: { query: string }) {
  const [tab, set] = useState("Templates"),
    [posts, save] = useState<Post[]>([]),
    [failed, fail] = useState(false),
    [url, input] = useState(""),
    [id, embed] = useState(""),
    [latest, sort] = useState(false);
  useEffect(() => {
    if (tab === "Templates" || tab === "X embed" || posts.length) return;
    async function load() {
      for (const path of ["/api/social", "/social.json"]) {
        try {
          const r = await fetch(path, { signal: AbortSignal.timeout(7000) });
          const data = await r.json();
          if (r.ok && Array.isArray(data) && data.length) {
            save(data);
            return;
          }
        } catch {}
      }
      fail(true);
    }
    load();
  }, [tab]);
  const match = url
    .trim()
    .match(
      /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/[\w]{1,15}\/status\/(\d{1,20})(?:[?#].*)?$/i,
    );
  const rank = (p: Post) =>
    (p.likes + 2 * p.shares) /
    Math.pow(2 + Math.max(0, (Date.now() - Date.parse(p.date)) / 3600000), 1.2);
  const items = posts
    .filter(
      (p) =>
        (tab === "Viral" || tab === p.source) &&
        (p.text + " " + p.author + " " + p.source)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      latest ? Date.parse(b.date) - Date.parse(a.date) : rank(b) - rank(a),
    );
  return (
    <section className="social">
      <div className="chips">
        {["Templates", "Viral", "Bluesky", "Mastodon", "X embed"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === "X embed" ? (
        <div className="max-w-xl mx-auto py-8">
          <h2 className="text-2xl font-bold mb-3">Preview a public X post</h2>
          <p className="text-zinc-400 mb-4">
            Loading connects to X. Your link stays in this browser and is not
            published.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (match) embed(match[1]);
            }}
            className="flex gap-2"
          >
            <input
              className="search min-w-0"
              type="url"
              placeholder="https://x.com/user/status/…"
              value={url}
              onChange={(e) => {
                input(e.target.value);
                embed("");
              }}
            />
            <button className="primary" disabled={!match}>
              Load post
            </button>
          </form>
          {url && !match && <p>Enter a valid X or Twitter status URL.</p>}
          {id && (
            <>
              <a
                className="block my-4 accent"
                href={url}
                target="_blank"
                rel="noreferrer"
              >
                Open original on X ↗
              </a>
              <iframe
                title="X post"
                className="w-full h-[650px]"
                src={
                  "https://platform.twitter.com/embed/Tweet.html?theme=dark&dnt=true&id=" +
                  id
                }
              />
            </>
          )}
        </div>
      ) : (
        tab !== "Templates" && (
          <>
            <div className="row mb-5">
              <p className="text-sm text-zinc-400">
                Public posts · Community labels can miss sensitive content.
                Select a preview to reveal it.
              </p>
              <button className="shrink-0" onClick={() => sort(!latest)}>
                {latest ? "Latest ↓" : "Viral ↓"}
              </button>
            </div>
            {!items.length && (
              <p>
                {posts.length
                  ? "No matching posts"
                  : failed
                    ? "Social feed unavailable"
                    : "Loading posts…"}
              </p>
            )}
            <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4">
              {items.map((p) => (
                <article key={p.link} className="break-inside-avoid p-4">
                  <a
                    className="row accent text-sm"
                    href={p.link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {p.source}
                    <ExternalLink />
                  </a>
                  <p className="break-all text-sm my-2">@{p.author}</p>
                  <details>
                    <summary className="cursor-pointer bg-zinc-800 p-3 rounded-xl">
                      Show preview
                    </summary>
                    <img
                      className="rounded-lg w-full mt-3"
                      src={p.url}
                      loading="lazy"
                      alt={p.text}
                    />
                    <p className="my-2 break-words">{p.text}</p>
                  </details>
                  <div className="flex items-center gap-2 mt-4 text-sm text-zinc-400">
                    <Heart />
                    {p.likes}
                    <Repeat2 />
                    {p.shares}
                    <time className="ml-auto">
                      {new Date(p.date).toLocaleDateString()}
                    </time>
                  </div>
                </article>
              ))}
            </div>
          </>
        )
      )}
    </section>
  );
}
