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
    setItem: (key, value) => values.set(key, String(value)),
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
