// Dataset tests: the scenario and tactics JSON must stay valid,
// balanced, and safe for contributors to extend.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PACK_IDS, validateDataset, validateScenarios, validateTactics } from "../js/engine.js";

function loadJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

const scenarios = loadJson("../data/scenarios.json");
const tactics = loadJson("../data/tactics.json");

test("scenario dataset passes schema validation", () => {
  assert.deepEqual(validateScenarios(scenarios), []);
});

test("at least 30 scenarios, at least 5 in every pack", () => {
  assert.ok(scenarios.length >= 30, "only " + scenarios.length + " scenarios");
  for (const packId of PACK_IDS) {
    const count = scenarios.filter((s) => s.pack === packId).length;
    assert.ok(count >= 5, packId + " has only " + count + " scenarios");
  }
});

test("answer index is not constant and no position dominates", () => {
  const distribution = new Map();
  for (const scenario of scenarios) {
    distribution.set(scenario.answer, (distribution.get(scenario.answer) || 0) + 1);
  }
  assert.ok(distribution.size >= 3, "answers use too few positions");
  for (const [index, count] of distribution) {
    assert.ok(
      count / scenarios.length <= 0.5,
      "answer index " + index + " holds " + count + " of " + scenarios.length,
    );
  }
});

test("difficulty mix includes easy, medium, and hard", () => {
  const levels = new Set(scenarios.map((s) => s.difficulty));
  assert.deepEqual([...levels].sort(), ["easy", "hard", "medium"]);
});

test("every scenario teaches a defense, not just a label", () => {
  for (const scenario of scenarios) {
    assert.ok(scenario.explanation.length >= 80, scenario.id + ": explanation too thin");
    assert.ok(scenario.defense.length >= 25, scenario.id + ": defense too thin");
    assert.ok(scenario.scenario.length >= 80, scenario.id + ": scenario too thin");
  }
});

test("dataset text is plain ASCII (English only, no smart punctuation)", () => {
  const raw = readFileSync(new URL("../data/scenarios.json", import.meta.url), "utf8")
    + readFileSync(new URL("../data/tactics.json", import.meta.url), "utf8");
  // eslint-disable-next-line no-control-regex
  assert.equal(/[^\x00-\x7F]/.test(raw), false);
});

test("tactics field guide passes validation and covers the core tactics", () => {
  assert.deepEqual(validateTactics(tactics), []);
  assert.ok(tactics.length >= 12, "field guide too thin: " + tactics.length);
  const slugs = new Set(tactics.map((t) => t.slug));
  for (const required of [
    "scarcity", "social-proof", "authority", "anchoring",
    "decoy-effect", "reciprocity", "dark-patterns", "gaslighting-awareness",
  ]) {
    assert.ok(slugs.has(required), "missing tactic: " + required);
  }
});

test("validator rejects broken contributed data", () => {
  const broken = [{
    id: "Bad ID!", pack: "nope", title: "", scenario: "x", question: "y",
    choices: ["only", "two"], answer: 5, tactic: "T",
    explanation: "e", defense: "d", difficulty: "impossible",
  }];
  const errors = validateScenarios(broken);
  assert.ok(errors.length >= 5, "expected several errors, got: " + errors.join("; "));
});

test("tactics validator rejects bad slugs and non-text signs", () => {
  const good = tactics[0];
  assert.ok(validateTactics([{ ...good, slug: "Bad Slug!" }]).length >= 1);
  assert.ok(validateTactics([{ ...good, signs: [1, 2] }]).length >= 1);
  assert.ok(validateTactics([{ ...good, signs: ["ok", "  "] }]).length >= 1);
});

test("every scenario tactic has a Field Guide entry", () => {
  assert.deepEqual(validateDataset(scenarios, tactics), []);
  const orphan = [{ ...scenarios[0], tactic: "Nonexistent Tactic XYZ" }];
  assert.ok(validateDataset(orphan, tactics)
    .some((error) => error.includes("no Field Guide entry")));
});

test("validator rejects near-duplicate choices and signs", () => {
  const dupChoices = [{ ...scenarios[0], choices: [" A", "a ", "B", "C"], answer: 0 }];
  assert.ok(validateScenarios(dupChoices).length >= 1);
  const dupSigns = [{ ...tactics[0], signs: ["Same sign", " same sign "] }];
  assert.ok(validateTactics(dupSigns).length >= 1);
});

test("correct choice is not usually the longest option (length tell)", () => {
  // Audit cycle 3 found the correct answer was the longest choice in
  // all 35 cases: picking the longest option won every time. The
  // validator now rejects datasets where that pattern returns.
  const longest = scenarios.filter((scenario) => {
    const lengths = scenario.choices.map((choice) => choice.length);
    return lengths[scenario.answer]
      > Math.max(...lengths.filter((_, i) => i !== scenario.answer));
  }).length;
  assert.ok(longest <= scenarios.length / 2,
    "correct answer is longest in " + longest + "/" + scenarios.length);
  const rigged = Array.from({ length: 10 }, (_, i) => ({
    ...scenarios[0],
    id: "rigged-case-" + i,
    choices: ["A detailed correct answer that runs long", "Short", "Brief", "Tiny"],
    answer: 0,
  }));
  assert.ok(validateScenarios(rigged)
    .some((error) => error.includes("longest option")));
});
