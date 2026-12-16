import { test, expect } from "@playwright/test";

// The library on a slow connection: what GitHub Pages showed and localhost hid. The grid's
// index has to arrive in the time a reader waits, with the long text still on its way.
test("on a slow link the library grid still shows within a few seconds", async ({ page, context }, info) => {
  test.skip(info.project.name === "phone", "one network check is enough");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  // About 2 Mbit/s with 150 ms of latency: a slow home connection.
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 250_000, uploadThroughput: 100_000 });
  await page.goto("./");
  await expect(page.locator("#library-count")).toHaveText("648 of 648", { timeout: 6000 });
});
