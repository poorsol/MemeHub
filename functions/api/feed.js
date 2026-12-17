import approved from "../../scripts/approved.json" with { type: "json" };
export async function onRequestGet({ request, env }) {
  const repo = env.FEED_REPO;
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "public,max-age=300,stale-while-revalidate=3600",
  };
  try {
    const cached = await env.CACHE?.get("feed", { cacheTtl: 300 });
    if (cached) return new Response(cached, { headers });
  } catch {}
  if (/^[\w.-]+\/[\w.-]+$/.test(repo || "")) {
    try {
      const remote = await fetch(
        "https://raw.githubusercontent.com/" + repo + "/main/public/feed.json",
        {
          redirect: "error",
          signal: AbortSignal.timeout(4200),
          cf: { cacheEverything: true, cacheTtl: 600 },
        },
      );
      if (remote.ok) {
        const rows = await remote.json();
        if (
          Array.isArray(rows) &&
          rows.length &&
          rows.every(
            (m) =>
              approved[m.id] === m.url &&
              /^https:\/\/(imgflip\.com|commons\.wikimedia\.org)\//.test(
                m.link,
              ),
          )
        )
          return Response.json(rows, { headers });
      }
    } catch {
      /* Retain the last deployment during outages. */
    }
  }
  const response = await env.ASSETS.fetch(new URL("/feed.json", request.url));
  if (!response.ok) return new Response(null, { status: 503 });
  return new Response(response.body, { headers });
}
