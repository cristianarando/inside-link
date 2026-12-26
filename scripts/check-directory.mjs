// Run against a local Next build with CHROME_PATH and BASE_URL set.
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import puppeteer from "puppeteer-core";

const base = new URL(process.env.BASE_URL || "http://localhost:3000");
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH,
  headless: true,
  args: process.env.CHROME_ARGS?.split(" ") ?? [],
  defaultViewport: { width: 390, height: 844 },
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.evaluateOnNewDocument(() => {
    const fetch = window.fetch.bind(window);
    const calls = new Map();
    const fixture = (slug, nextCursor = null) =>
      Response.json({
        items: [
          {
            slug,
            title: slug,
            shortUrl: location.origin + "/" + slug,
            type: "DIRECT",
            category: "professional",
            tags: [],
            icon: "link",
          },
        ],
        hasNextPage: Boolean(nextCursor),
        nextCursor,
      });
    window.directoryTest = { calls };
    window.fetch = async (input, init) => {
      const url = new URL(
        input instanceof Request ? input.url : input,
        location.href,
      );
      if (url.pathname !== "/api/v1/links/public") return fetch(input, init);
      const key = url.searchParams.get("cursor") ?? url.searchParams.get("q");
      const count = (calls.get(key) ?? 0) + 1;
      calls.set(key, count);
      if (key === "old-page") {
        // Deliberately allow a late response even if the client aborted.
        window.directoryTest.signal = init.signal;
        return new Promise((resolve) => {
          window.directoryTest.release = () => resolve(fixture("stale"));
        });
      }
      if (key === "old") return fixture("old", "old-page");
      if (key === "more") return fixture("more", "next-page");
      if ((key === "new" || key === "next-page") && count === 1)
        return new Response(null, { status: 503 });
      return fixture(key);
    };
  });
  await page.goto(new URL("/?ref=event&utm_source=qr", base).href, {
    waitUntil: "networkidle0",
  });
  const search = (value) => page.locator('input[type="search"]').fill(value);
  const cards = () =>
    page.$$eval(".directory-card-link", (links) =>
      links.map((link) => link.pathname),
    );
  await search("old");
  await page.waitForFunction(() => window.directoryTest.release !== undefined);
  await search("new");
  await page.waitForSelector('[role="alert"] button');
  assert.deepEqual(await cards(), []);
  assert.equal(
    await page.evaluate(() => window.directoryTest.signal.aborted),
    true,
  );
  await page.click('[role="alert"] button');
  await page.waitForSelector('.directory-card-link[href="/new"]');
  await page.evaluate(() => window.directoryTest.release());
  await delay(200);
  assert.deepEqual(await cards(), ["/new"]);
  const params = new URL(page.url()).searchParams;
  assert.equal(params.get("ref"), "event");
  assert.equal(params.get("utm_source"), "qr");
  await search("more");
  await page.waitForSelector('[role="alert"] + button');
  await delay(800);
  assert.equal(
    await page.evaluate(() => window.directoryTest.calls.get("next-page")),
    1,
  );
  assert.deepEqual(await cards(), ["/more"]);
  await page.click('[role="alert"] + button');
  await page.waitForSelector('.directory-card-link[href="/next-page"]');
  assert.deepEqual(await cards(), ["/more", "/next-page"]);
  assert.deepEqual(errors, []);
  console.log(
    "Directory retry, cancellation, campaign and pagination checks passed.",
  );
} finally {
  await browser.close();
}
