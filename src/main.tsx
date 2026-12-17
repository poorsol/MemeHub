import Social from "./Social";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Bookmark,
  Shuffle,
  Search,
  Flame,
  Clock3,
  TrendingUp,
  Link2,
  Copy,
  Download,
  X,
  SlidersHorizontal,
  ExternalLink,
  LayoutGrid,
  ChevronDown,
  Play,
  AlertCircle,
} from "lucide-react";
import "./style.css";
type Meme = {
  id: string;
  name: string;
  url: string;
  link: string;
  source: string;
  category: string;
  width: number;
  height: number;
  rank?: number;
  captions?: number;
  added: string;
  artist?: string;
  license?: string;
};
const categories = [
  "All",
  "Reaction",
  "Funny",
  "Crypto",
  "Gaming",
  "Anime",
  "Cursed",
  "Wholesome",
  "Shitposting",
];
const faces = ["", "😮", "😂", "🪙", "🎮", "🍥", "💀", "🥹", "💩"];
const video = (m: Meme) => m.url.endsWith(".mp4");
const gif = (m: Meme) => m.url.endsWith(".gif");
const format = (m: Meme) => (video(m) ? "Loop" : gif(m) ? "GIF" : "Image");
function readSaved(): Meme[] {
  try {
    const data = JSON.parse(localStorage.getItem("memehub") || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
async function load() {
  for (const path of ["/api/feed", "/feed.json"]) {
    try {
      const r = await fetch(path, { signal: AbortSignal.timeout(6500) });
      if (r.ok && r.headers.get("content-type")?.includes("application/json")) {
        const data = await r.json();
        if (Array.isArray(data) && data.length) return data as Meme[];
      }
    } catch {
      /* Static hosts can omit the Worker. */
    }
  }
  throw Error("Feed unavailable");
}
function Media({ m, large = false }: { m: Meme; large?: boolean }) {
  const [failed, fail] = useState(false);
  const [loaded, ready] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || large || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [large, m]);
  return (
    <div
      className={"media " + (loaded || failed ? "" : "skeleton")}
      style={{ aspectRatio: m.width / m.height }}
    >
      {failed ? (
        <span className="absolute inset-0 grid place-content-center text-sm text-zinc-400">
          Media unavailable
        </span>
      ) : video(m) ? (
        <video
          ref={ref}
          src={m.url}
          muted
          playsInline
          loop
          controls={large}
          autoPlay={large}
          preload="metadata"
          onLoadedData={() => ready(true)}
          onError={() => fail(true)}
        />
      ) : (
        <img
          alt={m.name}
          loading={large ? "eager" : "lazy"}
          src={m.url}
          onLoad={() => ready(true)}
          onError={() => fail(true)}
        />
      )}
      {!large && format(m) !== "Image" && (
        <span className="badge">
          <Play size={12} fill="currentColor" />
          {format(m)}
        </span>
      )}
    </div>
  );
}
function App() {
  const [feed, setFeed] = useState<Meme[]>([]),
    [saved, setSaved] = useState(readSaved),
    [only, setOnly] = useState(false);
  const [cat, setCat] = useState("All"),
    [query, setQuery] = useState(""),
    [source, setSource] = useState("All sources"),
    [kind, setKind] = useState("All formats"),
    [sort, setSort] = useState("Trending");
  const [active, open] = useState<Meme>(),
    [limit, more] = useState(16),
    [error, setError] = useState(false),
    [notice, tell] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    end = useRef<HTMLDivElement>(null),
    timer = useRef(0);
  const columns = () =>
    innerWidth < 640 ? 2 : innerWidth < 950 ? 3 : innerWidth < 1450 ? 4 : 5;
  const [count, resize] = useState(columns);
  function refresh() {
    setError(false);
    load()
      .then(setFeed)
      .catch(() => setError(true));
  }
  useEffect(() => {
    refresh();
    const handler = () => resize(columns());
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  useEffect(() => {
    if (active) dialog.current?.showModal();
    else dialog.current?.close();
  }, [active]);
  useEffect(() => {
    more(16);
  }, [sort, query, source, cat, kind, only]);
  function toast(s: string) {
    tell(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => tell(""), 2600);
  }
  function reset() {
    setCat("All");
    setQuery("");
    setSource("All sources");
    setKind("All formats");
  }
  const has = (m: Meme) => saved.some((x) => x.id === m.id);
  function save(m: Meme) {
    const next = has(m) ? saved.filter((x) => x.id !== m.id) : [m, ...saved];
    setSaved(next);
    try {
      localStorage.setItem("memehub", JSON.stringify(next));
      toast(has(m) ? "Bookmark removed" : "Saved to bookmarks");
    } catch {
      toast("Storage blocked. Changes last until reload.");
    }
  }
  const list = (only ? saved : feed).filter(
    (m) =>
      (cat === "All" || cat.toLowerCase() === m.category) &&
      (source === "All sources" || source === m.source) &&
      (kind === "All formats" || kind === format(m)) &&
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((q) =>
          [m.name, m.category, m.source, format(m), video(m) ? "gif" : ""]
            .join(" ")
            .toLowerCase()
            .includes(q),
        ),
  );
  if (!only)
    list.sort((a, b) =>
      sort === "Latest"
        ? b.added.localeCompare(a.added)
        : sort === "Popular"
          ? (b.captions ?? -1) - (a.captions ?? -1)
          : (a.rank ?? Infinity) - (b.rank ?? Infinity),
    );
  useEffect(() => {
    const el = end.current;
    if (!el || limit >= list.length) return;
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) more((n) => n + 16);
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [limit, list.length]);
  const grid = Array.from({ length: count }, () => ({
    height: 0,
    items: [] as Meme[],
  }));
  for (const m of list.slice(0, limit)) {
    const col = grid.reduce((a, b) => (a.height <= b.height ? a : b));
    col.items.push(m);
    col.height += m.height / m.width + 0.3;
  }
  const [caption, setCaption] = useState("");
  const prompts = [
    "When the meeting could have been a meme",
    "Me after fixing one bug and creating three",
    "When the group chat goes quiet after your joke",
    "My last two brain cells on a Monday",
    "When you check the price five seconds after buying",
    "Me pretending I understood the tutorial",
    "When the Wi-Fi comes back",
    "Opening the fridge again like the plot changed",
  ];
  function random() {
    const options = prompts.filter((p) => p !== caption);
    setCaption(options[Math.floor(Math.random() * options.length)]);
    const pool = list.filter((m) => m.id !== active?.id);
    open(pool[Math.floor(Math.random() * pool.length)] ?? list[0]);
  }
  async function blob(m: Meme) {
    const r = await fetch(m.url, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw Error();
    return r.blob();
  }
  async function png(m: Meme) {
    const bitmap = await createImageBitmap(await blob(m));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    bitmap.close();
    return new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject())),
    );
  }
  async function action(m: Meme, what: string) {
    try {
      if (what === "Copy URL") await navigator.clipboard.writeText(m.url);
      else if (what === "Copy image")
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": png(m) }),
        ]);
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await blob(m));
        link.download = m.name + ".gif";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }
      toast(
        what === "Download"
          ? "Download started"
          : what === "Copy URL"
            ? "URL copied"
            : "Image copied",
      );
    } catch {
      toast("Action unavailable. Try the source link.");
    }
  }
  function tools(m: Meme) {
    return (
      <div className="flex items-center gap-1">
        {!video(m) && (
          <button
            title="Copy image"
            aria-label="Copy image"
            onClick={() => action(m, "Copy image")}
          >
            <Copy />
          </button>
        )}
        <button
          title="Copy URL"
          aria-label="Copy URL"
          onClick={() => action(m, "Copy URL")}
        >
          <Link2 />
        </button>
        {m.license && (
          <button
            title="Download"
            aria-label="Download"
            onClick={() => action(m, "Download")}
          >
            <Download />
          </button>
        )}
        <button
          title={has(m) ? "Remove bookmark" : "Save bookmark"}
          aria-label={has(m) ? "Remove bookmark" : "Save bookmark"}
          className={has(m) ? "accent" : ""}
          onClick={() => save(m)}
        >
          <Bookmark fill={has(m) ? "currentColor" : "none"} />
        </button>
      </div>
    );
  }
  function credit(m: Meme) {
    return (
      <div className="credit">
        <a href={m.link} target="_blank" rel="noreferrer">
          {m.source} <ExternalLink size={11} />
        </a>
        {m.license && (
          <>
            {" "}
            · {m.artist} ·{" "}
            {m.license.startsWith("CC BY-SA") ? (
              <a
                href={
                  "https://creativecommons.org/licenses/by-sa/" +
                  m.license.slice(-3) +
                  "/"
                }
              >
                {m.license}
              </a>
            ) : (
              m.license
            )}
          </>
        )}
      </div>
    );
  }
  const message = notice && (
    <div role="status" className="toast">
      {notice}
    </div>
  );
  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <button
            className="brand"
            onClick={() => {
              reset();
              setOnly(false);
              setSort("Trending");
            }}
          >
            <img src="/mark.svg" width="38" alt="" />
            Meme<span>Hub</span>
          </button>
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search memes and GIFs..."
              aria-label="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="flex items-center gap-3">
            <button
              className={"saved " + (only ? "accent" : "")}
              aria-label="Bookmarks"
              onClick={() => {
                setOnly(!only);
                reset();
              }}
            >
              <Bookmark />
              <span>Bookmarks</span>
              {!!saved.length && <small>{saved.length}</small>}
            </button>
            <button
              className="primary"
              disabled={!list.length}
              onClick={random}
            >
              <Shuffle />
              Random
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <Social query={query} />
        <div className="bar">
          {only ? (
            <button onClick={() => setOnly(false)}>
              <Bookmark />
              Bookmarks <X />
            </button>
          ) : (
            <nav>
              {[Flame, Clock3, TrendingUp].map((Icon, i) => {
                const name = ["Trending", "Latest", "Popular"][i];
                return (
                  <button
                    key={name}
                    aria-pressed={sort === name}
                    title={
                      [
                        "Source rank within each format",
                        "First seen by MemeHub",
                        "Total Imgflip captions",
                      ][i]
                    }
                    onClick={() => setSort(name)}
                  >
                    <Icon />
                    {name}
                  </button>
                );
              })}
            </nav>
          )}
          <div className="flex gap-2">
            {[
              [kind, setKind, ["All formats", "Image", "GIF", "Loop"]],
              [
                source,
                setSource,
                ["All sources", "Imgflip", "Wikimedia Commons"],
              ],
            ].map(([v, set, opts]: any, i) => (
              <label key={i} className="filter">
                {i === 1 && <SlidersHorizontal />}
                <select
                  aria-label={i ? "Source" : "Format"}
                  value={v}
                  onChange={(e) => set(e.target.value)}
                >
                  {opts.map((o: string) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
                <ChevronDown />
              </label>
            ))}
          </div>
        </div>
        <div className="chips">
          {categories.map((name, i) => (
            <button
              key={name}
              aria-pressed={cat === name}
              onClick={() => setCat(name)}
            >
              {i ? faces[i] : <LayoutGrid />} {name}
            </button>
          ))}
        </div>
        {!only && error ? (
          <button onClick={refresh}>
            <AlertCircle /> Feed unavailable. Retry
          </button>
        ) : !only && !feed.length ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-80 skeleton rounded-2xl" />
            ))}
          </div>
        ) : !list.length ? (
          <section className="text-center py-24">
            <h2 className="text-xl font-bold">
              {only && !saved.length ? "No bookmarks yet" : "No matches"}
            </h2>
            <button
              className="primary mx-auto mt-4"
              onClick={() => {
                reset();
                setOnly(false);
              }}
            >
              Explore all
            </button>
          </section>
        ) : (
          <div className="wall">
            {grid.map((col, i) => (
              <div className="flex-1 min-w-0" key={i}>
                {col.items.map((m) => (
                  <article key={m.id}>
                    <button
                      className="preview"
                      aria-label={"Open " + m.name}
                      onClick={() => {
                        setCaption("");
                        open(m);
                      }}
                    >
                      <Media m={m} />
                    </button>
                    <div className="info">
                      <button
                        className="title"
                        onClick={() => {
                          setCaption("");
                          open(m);
                        }}
                      >
                        {m.name}
                      </button>
                      <div className="row">
                        {credit(m)}
                        {tools(m)}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
        )}
        <div ref={end} />
        <footer>
          Trending uses source rank by format · Latest uses first seen date ·
          Popular uses caption totals
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => open(undefined)}
        onClick={(e) => {
          if (e.target === dialog.current) open(undefined);
        }}
      >
        {active && (
          <section>
            <div className="row p-3">
              <button onClick={random}>
                <Shuffle />
                Random
              </button>
              <button aria-label="Close" onClick={() => open(undefined)}>
                <X />
              </button>
            </div>
            <div className="relative">
              <Media key={active.id} m={active} large />
              {caption && <div className="caption">{caption}</div>}
            </div>
            {caption && (
              <button
                className="mx-auto mt-3 text-sm"
                onClick={() => setCaption("")}
              >
                Hide caption
              </button>
            )}
            <div className="p-5">
              <h2 className="text-xl font-bold">{active.name}</h2>
              {credit(active)}
              <div className="row mt-4">
                <span className="text-sm capitalize">
                  {active.category} · {format(active)}
                </span>
                {tools(active)}
              </div>
              {active.license && (
                <small>
                  Keep attribution and license when sharing. Copy image saves an
                  original still frame.
                </small>
              )}
            </div>
          </section>
        )}
        {active && message}
      </dialog>
      {!active && message}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
