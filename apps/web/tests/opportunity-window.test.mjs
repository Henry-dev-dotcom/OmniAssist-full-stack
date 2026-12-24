import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
const require = createRequire(import.meta.url);
const ts = require("typescript");

async function load(path, modules = {}) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  runInNewContext(js, { module: mod, exports: mod.exports, require: (name) => modules[name], Date, Intl, Math });
  return mod.exports;
}

const types = await load("../src/lib/scholarships/types.ts");
const { opportunityWindow, matchesAvailability } = await load("../src/lib/opportunity-window.ts", { "@/lib/scholarships/types": types });
const now = new Date("2026-12-15T10:00:00Z");

test("an opportunity stays open through its deadline day and closes the day after", () => {
  assert.equal(opportunityWindow("2026-12-15T00:00:00Z", now).label, "Closes today");
  assert.equal(opportunityWindow("2026-12-14T00:00:00Z", now).state, "closed");
});

test("deadlines within 14 days are closing soon, later ones are open", () => {
  assert.deepEqual([opportunityWindow("2026-12-16T00:00:00Z", now).label, opportunityWindow("2026-12-29T00:00:00Z", now).state], ["Closes in 1 day", "closing"]);
  assert.equal(opportunityWindow("2026-12-30T00:00:00Z", now).state, "open");
});

test("the grant tracker's deadline type is respected", () => {
  assert.equal(opportunityWindow("2027-03-01T00:00:00Z", now, "Closed").state, "closed");
  assert.equal(opportunityWindow(null, now, "Rolling").state, "rolling");
  assert.equal(opportunityWindow(null, now, "Not announced").label, "No deadline");
  assert.match(opportunityWindow("2027-03-01T00:00:00Z", now, "Projected").detail, /projected/);
});

test("the Open now filter includes closing soon and rolling but not closed or undated", () => {
  assert.deepEqual(["open", "closing", "rolling", "closed", "unknown"].map((s) => matchesAvailability(s, "open")), [true, true, true, false, false]);
  assert.equal(matchesAvailability("unknown", ""), true);
});
