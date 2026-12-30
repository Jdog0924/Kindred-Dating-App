import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");

function boot(seed = {}) {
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
    setItem: (key, value) => { if (values.get("__failWrites")) throw new Error("QuotaExceededError"); values.set(key, String(value)); },
    removeItem: (key) => values.delete(key)
  };
  const sandbox = { document, localStorage, window: {}, location: { origin: "https://kindred.test" }, URL, console };
  vm.createContext(sandbox);
  vm.runInContext(source + "\nglobalThis.__kindredTest = { state, restore, persist, applyProfile, cleanText, cleanIds, cleanMessages, cleanHistory, escapeText, safePhoto, photoMarkup, people, active };", sandbox);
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

test("restores persistent blocked profile IDs and excludes them from discovery", () => {
  const app = boot({ "kindred-data": JSON.stringify({ blocked: [2, 2, 999, "bad"] }) });
  app.api.restore();
  assert.deepEqual(Array.from(app.api.state.blocked), [2]);
  assert.ok(!app.api.active().some((person) => person.id === 2));
  app.api.persist();
  assert.deepEqual(JSON.parse(app.values.get("kindred-data")).blocked, [2]);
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


test("sanitizes tampered local state and bounds saved profile and message data", () => {
  const app = boot({
    "kindred-data": JSON.stringify({
      likes: [2, 999, "bad", 2],
      matches: [999],
      passed: ["x"],
      history: [{ id: 2, kind: "like" }, { id: 999, kind: "like" }, { id: 2, kind: "admin" }],
      chatId: 999,
      messages: {
        "2": [
          { mine: true, text: "<img src=x onerror=alert(1)>" },
          { mine: "yes", text: { html: "<script>" } }
        ],
        "999": [{ mine: true, text: "not a real profile" }]
      },
      min: 0,
      max: 1000,
      distance: -50,
      blur: "true",
      visible: "false",
      profile: { name: { html: "<script>" }, pronouns: ["admin"], bio: "<script>sample</script>" }
    })
  });

  app.api.restore();

  assert.deepEqual(Array.from(app.api.state.likes), [2]);
  assert.deepEqual(Array.from(app.api.state.matches), []);
  assert.deepEqual(Array.from(app.api.state.passed), []);
  assert.deepEqual(JSON.parse(JSON.stringify(app.api.state.history)), [{ id: 2, kind: "like" }]);
  assert.equal(app.api.state.chatId, null);
  assert.equal(app.api.state.messages[2].length, 1);
  assert.equal(app.api.state.messages[2][0].text, "<img src=x onerror=alert(1)>");
  assert.equal(app.api.state.min, 18);
  assert.equal(app.api.state.max, 99);
  assert.equal(app.api.state.distance, 5);
  assert.equal(app.api.state.blur, false);
  assert.equal(app.api.state.visible, true);
  assert.equal(app.api.state.profile.name, "");
  assert.equal(app.api.state.profile.pronouns, "");
  assert.equal(app.api.state.profile.bio, "<script>sample</script>");
  assert.equal(app.api.escapeText("<script>"), "&lt;script&gt;");
});

test("only allows local or Unsplash profile image URLs", () => {
  const app = boot();
  assert.equal(app.api.safePhoto("https://images.unsplash.com/photo-123"), "https://images.unsplash.com/photo-123");
  assert.equal(app.api.safePhoto("https://kindred.test/assets/local.svg"), "https://kindred.test/assets/local.svg");
  assert.equal(app.api.safePhoto("javascript:alert(1)"), "/assets/kindred-mark.svg");
  assert.equal(app.api.safePhoto("https://evil.example/image.jpg"), "/assets/kindred-mark.svg");
});

test("handles browser storage write failures without crashing", () => {
  const app = boot({ "__failWrites": true });
  assert.equal(app.api.persist(), false);
});


test("provides 40 fictional adult profiles with unique IDs", () => {
  const app = boot();
  assert.equal(app.api.people.length, 40);
  const ids = app.api.people.map((person) => person.id);
  assert.equal(new Set(ids).size, 40);
  assert.ok(app.api.people.every((person) => Number.isInteger(person.age) && person.age >= 18));
});

test("uses local initial placeholders when a demo profile has no photo", () => {
  const app = boot();
  const markup = app.api.photoMarkup({ id: 19, name: "Quinn", photo: "" }, "lazy", "person-photo");
  assert.match(markup, /photo-placeholder/);
  assert.match(markup, />Q<\/span>/);
  assert.doesNotMatch(markup, /<img/);
});
