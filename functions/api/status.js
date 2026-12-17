export async function onRequestGet({ env }) {
  return Response.json(
    (await env.CACHE.get("status", "json")) ?? { updated: null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
