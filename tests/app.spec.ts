import { test, expect } from "@playwright/test";
test("browse, save, search, random, scroll and mobile", async ({ page: p }) => {
  await p.goto("/");
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const cards = p.locator("article");
  await expect(cards.first()).toBeVisible();
  await expect
    .poll(
      () =>
        p
          .locator("video")
          .first()
          .evaluate((v: HTMLVideoElement) => v.currentTime),
      { timeout: 15000 },
    )
    .toBeGreaterThan(0);
  await p.screenshot({ path: "../work/home.jpg" });
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(cards.nth(16)).toBeAttached();
  await click("Popular");
  await expect(cards.first().locator(".title")).toBeVisible();
  await click("Latest");
  await expect(cards.first()).toContainText("Wikimedia");
  await click("Trending");
  for (const b of await p.locator("main > .chips button").all()) {
    await b.click();
    await expect(cards.first()).toBeVisible();
  }
  await click("All");
  await p.getByRole("searchbox").fill("drake");
  await expect(cards).toHaveCount(1);
  await click("Save bookmark");
  await p.reload();
  await click("Bookmarks");
  await expect(cards).toHaveCount(1);
  await click("Remove bookmark");
  await expect(cards).toHaveCount(0);
  await p.getByRole("button", { name: "Explore all" }).click();
  await click("Random");
  await expect(p.locator("dialog")).toBeVisible();
  await expect(p.locator(".caption")).toBeVisible();
  await click("Hide caption");
  await click("Close");
  await p.setViewportSize({ width: 375, height: 750 });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p.getByLabel("Format", { exact: true }).selectOption("Loop");
  await expect(p.locator("video").first()).toBeVisible();
});
test("real media and clipboard", async ({ page: p }) => {
  await p.goto("/");
  const card = p.locator("article").first();
  await expect
    .poll(() =>
      card.locator("img").evaluate((e: HTMLImageElement) => e.naturalWidth),
    )
    .toBeGreaterThan(0);
  await card.getByTitle("Copy URL").click();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
    "imgflip.com",
  );
  await card.getByTitle("Copy image").click();
  await expect(p.getByRole("status")).toHaveText("Image copied");
  await expect(card.getByTitle("Download")).toHaveCount(0);
  await p
    .getByLabel("Source", { exact: true })
    .selectOption("Wikimedia Commons");
  await p.getByLabel("Format", { exact: true }).selectOption("GIF");
  await expect(card).toContainText("Wikimedia");
  const download = p.waitForEvent("download", { timeout: 12000 });
  await card.getByTitle("Download").click();
  expect((await download).suggestedFilename()).toMatch(/gif$/);
});
test("retry after cache outage", async ({ page: p }) => {
  await p.route("**/feed.json", (r) => r.abort());
  await p.goto("/");
  await expect(p.getByText(/Retry/)).toBeVisible();
  await p.unroute("**/feed.json");
  await p.getByText(/Retry/).click();
  await expect(p.locator("article").first()).toBeVisible();
});

