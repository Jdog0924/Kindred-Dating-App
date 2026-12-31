import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("Kindred uses local fonts and has no inline scripts or inline style mutations", async () => {
  const [html, css, app] = await Promise.all([read("index.html"), read("styles.css"), read("app.js")]);
  assert.doesNotMatch(html + css, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.match(css, /font-family:system-ui/);
  assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i);
  assert.doesNotMatch(html, /\sstyle=/i);
  assert.doesNotMatch(app, /\sstyle=/i);
  assert.doesNotMatch(app, /\.style\.(?:cursor|display|filter)/);
});

test("Kindred labels sample content and does not imply age verification", async () => {
  const [html, app, terms] = await Promise.all([read("index.html"), read("app.js"), read("terms.html")]);
  assert.match(html, /DEMO MODE/);
  assert.match(html, /fictional sample data/);
  assert.match(html, /does not verify age/i);
  assert.match(html, /Sample area/);
  assert.match(app, /SAMPLE PROFILE/);
  assert.doesNotMatch(app, /ACTIVE RECENTLY/);
  assert.match(terms, /does not verify age/);
  assert.match(terms, /No real person is being contacted/);
});

test("Privacy, terms, and storage notices are linked and disclose Unsplash requests", async () => {
  const [html, privacy, terms, storage] = await Promise.all([
    read("index.html"), read("privacy.html"), read("terms.html"), read("cookie-policy.html")
  ]);
  for (const path of ["/privacy.html", "/terms.html", "/cookie-policy.html"]) assert.ok(html.includes(path));
  assert.match(privacy, /localStorage/);
  assert.match(privacy, /images\.unsplash\.com/);
  assert.match(privacy, /IP address/);
  assert.match(privacy, /age/);
  assert.match(terms, /No subscription or payment is created/);
  assert.match(storage, /does not intentionally set cookies/);
  assert.match(storage, /localStorage/);
});

test("Vercel headers restrict scripts, styles, and network access", async () => {
  const config = JSON.parse(await read("vercel.json"));
  const headers = config.headers.flatMap((entry) => entry.headers || []);
  const get = (name) => headers.find((header) => header.key === name)?.value || "";
  const csp = get("Content-Security-Policy");
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /style-src 'self'/);
  assert.match(csp, /connect-src 'self'/);
  assert.match(csp, /img-src[^;]*images\.unsplash\.com/);
  assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.equal(get("Referrer-Policy"), "no-referrer");
  assert.match(get("Permissions-Policy"), /geolocation=\(\)/);
});

test("Profile and message rendering escapes dynamic text and validates photo origins", async () => {
  const [app, html] = await Promise.all([read("app.js"), read("index.html")]);
  assert.match(app, /function escapeText\(s\)\{s=typeof s==="string"\?s:""/);
  assert.match(app, /function safePhoto\(value\)/);
  assert.match(app, /images\.unsplash\.com/);
  assert.match(app, /cleanMessages/);
  assert.match(app, /state\.blocked=cleanIds\(saved\.blocked\)/);
  assert.match(app, /data-unblock/);
  assert.match(html, /does not block a real person/);
  assert.match(app, /cleanProfile/);
  assert.match(app, /function persist\(\)\{try\{/);
});

test("Public demo does not ship an owner profit or performance dashboard", async () => {
  const [html, app] = await Promise.all([read("index.html"), read("app.js")]);
  assert.doesNotMatch(html, /id="(?:profit|performance)"|data-view="(?:profit|performance)"|Josiah Sutton/);
  assert.doesNotMatch(app, /renderProfit|Josiah Sutton/);
  assert.match(html, /role="dialog" aria-modal="true"/);
});
