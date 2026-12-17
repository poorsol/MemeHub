# MemeHub

A React + TypeScript masonry browser for public meme templates, looping clips and animated GIFs. Vite builds the client with Tailwind CSS and Lucide. No sign-in, tracking service, API key or database is required.

## Run locally

Use Node 22.17+ and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Local development reads public/feed.json when the Pages Function is absent. The checked-in snapshot contains real metadata. Browsers load media from its original host, so visitors need internet access and those hosts receive media requests.

| Command | Purpose |
| --- | --- |
| npm run refresh | Update metadata locally from public APIs |
| npm test | Check moderation, cache, duplicate detection and Worker fallback |
| npm run e2e | Run Playwright against a local Vite server on port 5173 |
| npm run build | Type-check and generate dist |

Browser tests require Edge on Windows or Chromium installed with `npx playwright install chromium` elsewhere. Run in a disposable desktop session because the tests write the clipboard. Live media tests depend on upstream availability and the supplied snapshot. The workflow checks unit tests and production builds on pull requests.

## Deploy on Cloudflare Free

1. Push this directory, including .github, as the root of a **public** GitHub repository with default branch main. Keep credentials out of Git. Enable Actions and permit the refresh workflow to write contents to main. Protected branches may block its push.
2. In Cloudflare Workers & Pages create a Pages project connected to this repository. Select main, build command `npm run build`, output directory `dist`, and Node 22.17 or newer. Use the free pages.dev hostname. Deploy via Git so Cloudflare bundles functions/api/feed.js as a Worker.
3. Set the Pages runtime variable FEED_REPO to the public owner/repository slug and redeploy. This value is public. Without it, the application uses the deployed snapshot. No D1, KV or paid bindings are needed.
4. Run **Refresh media** manually in GitHub Actions. Check the logs, then compare /api/feed with public/feed.json on main after cache expiry. Check /feed.json separately for the deployment fallback. Verify search, attribution and clipboard actions over HTTPS.
5. The scheduled job requests both Imgflip formats and the batched Commons query once each at minute 39 every hour. GitHub can delay or disable scheduled jobs on inactive repositories. Monitor failures. An unavailable adapter retains its last rows, successful updates can still commit, and the job reports a failure. No rapid retries. To pause, disable the workflow.

Cache-only commits use [CF-Pages-Skip] to avoid hourly builds. The Worker requests the public raw GitHub snapshot with a ten-minute edge cache and five-minute browser cache. Only /api/feed invokes the Worker. If the Worker is unavailable, the client tries the static snapshot. Refresh the page to see new data. Free tiers have quotas, including requests and builds. Keep paid upgrades disabled and monitor usage. See [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Pages Functions](https://developers.cloudflare.com/pages/functions/) and [scheduled Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

## Feed behavior and permissions

- Trending interleaves [Imgflip get_memes](https://imgflip.com/api) ranks within each format. Popular sorts by reported caption counts. Unranked Commons items follow ranked items. Latest uses first observation during the current continuous cache history. It cannot establish upload date.
- Search matches words in local titles, categories, sources and formats. Searching gif includes MP4 loops. The GIF format filter restricts results to actual GIF files. Infinite scrolling stops at the end of the cache.
- Random pairs an item from the filtered pool with an original local caption. The caption is a preview. Copy URL points to the source file. Copy image writes a PNG still without the caption, subject to browser permissions and CORS. MP4 offers URL copying. Bookmarks use localStorage on this origin and may retain older metadata.
- Download is reserved for Commons files with accepted license metadata. Preserve author, source, license and any required change notices when sharing. Follow share-alike conditions for adaptations. Check the original file page before reuse. API access does not transfer copyright. MIT covers project code only. Review [Commons reuse guidelines](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), [API etiquette](https://www.mediawiki.org/wiki/API:Etiquette) and [Imgflip terms](https://imgflip.com/terms).
- NSFW filtering uses restricted template names or file titles plus exact ID and URL allowlisting in scripts/approved.json. This is a limited catalog. No pixel classifier runs. A host could replace content at the same URL. Review the catalog before public launch. For removal, delete the approval and cached entry, update the source list and redeploy. Identical IDs, URLs, normalized names or available Commons hashes are collapsed. Visually similar edits can survive.

## Contribute

Open a small pull request with tests. Review additions for rights, safety, dimensions and relevant categories. Update scripts/sources.mjs and scripts/approved.json together, refresh, inspect the JSON diff, run tests and build. Do not commit media binaries, private data or credentials.

For another GIF or social platform, register an async adapter in sources. It receives the identifying user agent and returns rows matching Meme in src/main.tsx. Use stable prefixed IDs, direct HTTPS URLs, canonical source links, positive dimensions and real metadata. Never infer permission from a public URL. Check access, attribution, caching and rate limits first. Keep credentialed providers disabled unless authorized, use Actions secrets only in the refresh process, and never export tokens or signed URLs. Update fallback validation, Worker host checks, CSP, format handling, source filters and tests together. Only Imgflip and Commons are enabled in this release.


## Hybrid release

The deployed site uses Pages Direct Upload. Run npm run build followed by npx wrangler pages deploy dist --branch main after UI changes. For a fork replace the project name, FEED_REPO, KV namespace IDs and fallback repository in scripts/hourly.mjs with your own. Deploy the scheduled Worker with npx wrangler deploy --config hourly.jsonc. The hourly job at minute 50 writes two-hour KV snapshots and /api/status reports its last run in UTC. Pages reads KV first and falls back to GitHub and then bundled JSON. GitHub refreshes both snapshots at minute 39 when its scheduler runs. For local social updates run node scripts/social.mjs.

Viral orders public Bluesky Memes and Mastodon #memes previews by (likes + 2 × shares) / (2 + age in hours)^1.2. Counts reflect each API's view. Filters exclude flagged and sensitive posts and screen text. Images are hidden until selected and can still contain unmarked mature content. Preview links remain on original hosts. X loads an official frame only on request. Private, restricted or deleted posts may require opening the original. No X search or automatic reposting.
