import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");

function boot(seed = {}, options = {}) {
  const fields = new Map(
    ["#my-name", "#pronouns", "#bio", "#distance", "#distance-label", "#min-age", "#max-age", "#visible", "#blur"]
      .map((key) => [key, { value: "", checked: false, textContent: "" }])
  );
  const ownerNames = [{ textContent: "" }, { textContent: "" }, { textContent: "" }];
  const ownerInitials = [{ textContent: "" }, { textContent: "" }, { textContent: "" }];
  const document = {
    querySelector: (selector) => fields.get(selector) ?? null,
    querySelectorAll: (selector) => selector === "[data-owner-name]"
      ? ownerNames
      : selector === "[data-owner-initial]"
        ? ownerInitials
        : [],
    addEventListener: () => {}
  };
  const values = new Map(Object.entries(seed));
  const localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { if (options.failWrites) throw new Error("quota exceeded"); values.set(key, String(value)); },
    removeItem: (key) => values.delete(key)
  };
  const sandbox = { document, localStorage, window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(source + "\nglobalThis.__kindredTest = { state, restore, persist, applyProfile };", sandbox);
  return { api: sandbox.__kindredTest, fields, ownerNames, ownerInitials, values };
}

test("restores legacy profile and discovery preferences into the visible controls", () => {
  const app = boot({
    "kindred-data": JSON.stringify({
      likes: [2], matches: [2], passed: [], history: [], messages: {},
      min: 24, max: 36, distance: 25, blur: true, visible: false
    }),
    "kindred-profile": JSON.stringify({ name: "Jordan Sutton", pronouns: "they/them", bio: "Hello there" })
  });

  app.api.restore();
  app.api.applyProfile();

  assert.equal(app.fields.get("#my-name").value, "Jordan Sutton");
  assert.equal(app.fields.get("#pronouns").value, "they/them");
  assert.equal(app.fields.get("#bio").value, "Hello there");
  assert.equal(app.fields.get("#distance").value, 25);
  assert.equal(app.fields.get("#min-age").value, 24);
  assert.equal(app.fields.get("#max-age").value, 36);
  assert.equal(app.fields.get("#visible").checked, false);
  assert.equal(app.fields.get("#blur").checked, true);
  assert.ok(app.ownerNames.every((node) => node.textContent === "Jordan Sutton"));
  assert.ok(app.ownerInitials.every((node) => node.textContent === "JS"));
});

test("persists profile data in both the current state and legacy profile key", () => {
  const app = boot();
  app.api.state.profile = { name: "Alex Morgan", pronouns: "they/them", bio: "A short bio" };
  app.api.state.visible = false;
  app.api.state.distance = 40;

  app.api.persist();

  assert.deepEqual(JSON.parse(app.values.get("kindred-profile")), {
    name: "Alex Morgan", pronouns: "they/them", bio: "A short bio"
  });
  const saved = JSON.parse(app.values.get("kindred-data"));
  assert.equal(saved.profile.name, "Alex Morgan");
  assert.equal(saved.visible, false);
  assert.equal(saved.distance, 40);
});

test("recovers safely from malformed browser storage", () => {
  const app = boot({ "kindred-data": "{not valid", "kindred-profile": "broken" });

  app.api.restore();
  app.api.applyProfile();

  assert.deepEqual(Array.from(app.api.state.likes), []);
  assert.deepEqual(Array.from(app.api.state.matches), []);
  assert.equal(app.api.state.visible, true);
  assert.equal(app.api.state.profile.name, "Josiah Sutton");
  assert.equal(app.fields.get("#my-name").value, "Josiah Sutton");
});

test("sanitizes malformed and tampered browser state before rendering", () => {
  const app = boot({
    "kindred-data": JSON.stringify({
      likes: [2, "999", {}, 2],
      matches: "not-an-array",
      passed: [3, 999],
      history: [4, "bad"],
      min: 0,
      max: 120,
      distance: 999,
      view: "/admin",
      chatId: 999,
      messages: {
        "2": [{ mine: true, text: "<script>not markup</script>" }, { mine: true, text: { html: true } }],
        "999": [{ mine: true, text: "unknown profile" }]
      },
      profile: { name: { html: true }, pronouns: ["bad"], bio: "x".repeat(700) },
      visible: "false",
      blur: "true"
    }),
    "kindred-profile": JSON.stringify({ name: "<img src=x onerror=alert(1)>", pronouns: "they/them", bio: "Safe text" })
  });

  app.api.restore();

  assert.deepEqual(Array.from(app.api.state.likes), [2]);
  assert.deepEqual(Array.from(app.api.state.matches), []);
  assert.deepEqual(Array.from(app.api.state.passed), [3]);
  assert.deepEqual(Array.from(app.api.state.history), [4]);
  assert.equal(app.api.state.min, 18);
  assert.equal(app.api.state.max, 99);
  assert.equal(app.api.state.distance, 100);
  assert.equal(app.api.state.view, "discover");
  assert.equal(app.api.state.chatId, null);
  assert.deepEqual(JSON.parse(JSON.stringify(app.api.state.messages[2])), [{ mine: true, text: "<script>not markup</script>" }]);
  assert.equal(app.api.state.messages[999], undefined);
  assert.equal(app.api.state.profile.name, "<img src=x onerror=alert(1)>");
  assert.equal(app.api.state.profile.pronouns, "they/them");
  assert.equal(app.api.state.profile.bio, "Safe text");
  assert.equal(app.api.state.visible, true);
  assert.equal(app.api.state.blur, false);
});

test("bounds stored message history and recovers from browser storage quota errors", () => {
  const app = boot({
    "kindred-data": JSON.stringify({
      messages: { "2": Array.from({ length: 250 }, (_, index) => ({ mine: true, text: "message " + index })) }
    })
  });
  app.api.restore();
  assert.equal(app.api.state.messages[2].length, 200);

  const failing = boot({}, { failWrites: true });
  assert.equal(failing.api.persist(), false);
});

const kindredHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const kindredCss = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const kindredMark = readFileSync(new URL("../assets/kindred-mark.svg", import.meta.url), "utf8");

test("Kindred fonts are self-hosted with local license files", () => {
  const assets = [
    "../assets/fonts/dm-sans/DMSans-Variable.ttf",
    "../assets/fonts/dm-sans/OFL.txt",
    "../assets/fonts/manrope/Manrope-Variable.ttf",
    "../assets/fonts/manrope/OFL.txt",
    "../social-preview.svg"
  ];
  for (const asset of assets) assert.ok(existsSync(new URL(asset, import.meta.url)), "Missing " + asset);
  assert.ok(statSync(new URL(assets[0], import.meta.url)).size > 100000);
  assert.ok(statSync(new URL(assets[2], import.meta.url)).size > 100000);
  assert.doesNotMatch(kindredHtml + kindredCss, /fonts\.googleapis\\.com|fonts\.gstatic\\.com/i);
});

test("Kindred keeps keyboard focus, reduced motion, and social metadata", () => {
  assert.match(kindredCss, /:focus-visible/);
  assert.match(kindredCss, /prefers-reduced-motion/);
  assert.match(kindredHtml, /property="og:image"/);
  assert.match(kindredHtml, /summary_large_image/);
  assert.match(kindredHtml, /Prototype preview/);
});

test("Kindred avoids pastel rose accents and decorative gradients", () => {
  assert.doesNotMatch(kindredCss + kindredMark, /#b78387|#f4e9e7|#f3e7e4|linear-gradient|#d7a5a0|#8d667e/i);
});
