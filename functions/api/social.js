export async function onRequestGet({ request, env }) {
  const repo = env.FEED_REPO;
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "public,max-age=300,stale-while-revalidate=3600",
  };
  try {
    const cached = await env.CACHE?.get("social", { cacheTtl: 300 });
    if (cached) return new Response(cached, { headers });
  } catch {}
  if (/^[\w.-]+\/[\w.-]+$/.test(repo || "")) {
    try {
      const remote = await fetch(
        "https://raw.githubusercontent.com/" +
          repo +
          "/main/public/social.json",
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
              [
                "https://cdn.bsky.app",
                "https://files.mastodon.social",
              ].includes(new URL(m.url).origin) &&
              ["https://bsky.app", "https://mastodon.social"].includes(
                new URL(m.link).origin,
              ),
          )
        )
          return Response.json(rows, { headers });
      }
    } catch {
      /* Retain the last deployment during outages. */
    }
  }
  const response = await env.ASSETS.fetch(new URL("/social.json", request.url));
  if (!response.ok) return new Response(null, { status: 503 });
  return new Response(response.body, { headers });
}
