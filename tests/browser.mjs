import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml"
};
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    const relative = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
    const file = resolve(root, "." + relative);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const address = server.address();
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const pageErrors = [];
const fontRequests = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("request", (request) => {
  if (/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(request.url())) fontRequests.push(request.url());
});
await page.route("https://images.unsplash.com/**", (route) => route.abort());
await page.addInitScript(() => {
  window.__kindredXss = 0;
  localStorage.setItem("kindred-data", JSON.stringify({
    likes: [2],
    matches: [2],
    passed: Array.from({ length: 18 }, (_, index) => index + 1),
    history: [{ id: 2, kind: "like" }],
    chatId: 2,
    messages: { "2": [{ mine: true, text: "<img src=x onerror=window.__kindredXss=1>" }] },
    min: 18,
    max: 99,
    distance: 100,
    blur: false,
    visible: true,
    profile: {
      name: "<img src=x onerror=window.__kindredXss=1>",
      pronouns: "they/them",
      bio: "<script>window.__kindredXss=1</script>"
    }
  }));
});

try {
  await page.goto("http://127.0.0.1:" + address.port, { waitUntil: "networkidle" });
  await page.locator(".prototype-banner").waitFor();
  await page.locator("#more").click();
  await page.locator("#block").click();
  await page.locator(".profile-shortcut").click();
  await page.locator('.profile-menu [data-view="safety"]').click();
  await page.locator("#blocked-profiles [data-unblock]").waitFor();
  assert.match(await page.locator("#blocked-profiles").textContent(),/Hidden in this browser demo/);
  await page.locator("#blocked-profiles [data-unblock]").click();
  assert.match(await page.locator("#blocked-profiles").textContent(),/No profiles are blocked/);
  await page.locator('.sidebar [data-view="discover"]').click();
  await page.locator(".card .photo-placeholder").waitFor();
  assert.match((await page.locator(".card .photo-placeholder").textContent()).trim(), /^[A-Z]$/);
  assert.match(await page.locator(".prototype-banner").textContent(), /fictional sample data/);

  await page.locator('.sidebar [data-view="messages"]').click();
  await page.locator("#chat").waitFor();
  assert.match(await page.locator("#chat").textContent(), /<img src=x onerror=window\.__kindredXss=1>/);
  assert.equal(await page.locator("#chat script, #chat img[onerror]").count(), 0);
  assert.equal(await page.evaluate(() => window.__kindredXss), 0);

  await page.locator(".profile-shortcut").click();
  await page.locator(".profile-menu [data-view=\"settings\"]").click();
  await page.locator("#my-name").waitFor();
  assert.equal(await page.locator("#my-name").inputValue(), "<img src=x onerror=window.__kindredXss=1>");
  assert.equal(await page.locator("[data-owner-name]").first().textContent(), "<img src=x onerror=window.__kindredXss=1>");
  await page.locator("#my-name").fill("<svg onload=window.__kindredXss=1>");
  await page.locator("#save-profile").click();
  assert.equal(await page.evaluate(() => window.__kindredXss), 0);
  assert.equal(await page.locator("[data-owner-name] svg").count(), 0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://127.0.0.1:" + address.port, { waitUntil: "networkidle" });
  assert.equal(await page.locator(".mobile-nav").isVisible(), true);
  const dimensions = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(dimensions.document <= dimensions.viewport, "Kindred must not scroll horizontally on a 390px viewport.");

  assert.equal(await page.locator(".site-footer a").count(), 3);
  assert.deepEqual(fontRequests, [], "The app must not request Google-hosted fonts.");
  assert.deepEqual(pageErrors, [], "Kindred must not throw browser runtime errors.");
  console.log("Kindred browser checks passed: local profile/message persistence, stored-XSS handling, demo notice, legal links, and no Google Fonts.");
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
