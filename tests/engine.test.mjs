// Engine tests. Run with plain Node, no install needed:
//   node --test
//   node tests/engine.test.mjs   (also works)

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_MIXED_SCORE,
  applyAnswer,
  createRng,
  createRun,
  createScoreState,
  hashString,
  pickDailyCase,
  pointsFor,
  progressPercent,
  rankFor,
  shareText,
  shuffle,
} from "../js/engine.js";

const scenarios = JSON.parse(
  readFileSync(new URL("../data/scenarios.json", import.meta.url), "utf8"),
);

test("seeded rng is deterministic and stays in range", () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 100; i += 1) {
    const value = a();
    assert.equal(value, b());
    assert.ok(value >= 0 && value < 1);
  }
  assert.notEqual(createRng(1)(), createRng(2)());
  assert.equal(hashString("daily:2026-12-22"), hashString("daily:2026-12-22"));
  assert.notEqual(hashString("a"), hashString("b"));
});

test("shuffle is deterministic per seed and does not mutate input", () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  const first = shuffle(input, createRng(7));
  const second = shuffle(input, createRng(7));
  assert.deepEqual(first, second);
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([...first].sort((x, y) => x - y), input);
});

test("createRun: 10 mixed cases, shuffled, answer text preserved", () => {
  const runA = createRun(scenarios, { pack: "mixed", count: 10, seed: 123 });
  const runB = createRun(scenarios, { pack: "mixed", count: 10, seed: 123 });
  assert.equal(runA.cases.length, 10);
  assert.deepEqual(
    runA.cases.map((c) => c.id),
    runB.cases.map((c) => c.id),
  );
  const byId = new Map(scenarios.map((s) => [s.id, s]));
  for (const item of runA.cases) {
    const original = byId.get(item.id);
    // The correct choice text must survive the choice shuffle.
    assert.equal(item.choices[item.answerIndex], original.choices[original.answer]);
    assert.deepEqual([...item.choices].sort(), [...original.choices].sort());
  }
  // No duplicate cases in one run.
  assert.equal(new Set(runA.cases.map((c) => c.id)).size, 10);
});

test("createRun: pack filter only returns that pack", () => {
  const run = createRun(scenarios, { pack: "workplace", count: 10, seed: 5 });
  assert.ok(run.cases.length >= 5);
  assert.ok(run.cases.every((c) => c.pack === "workplace"));
});

test("createRun: different seeds give different orders", () => {
  const orders = new Set();
  for (let seed = 1; seed <= 20; seed += 1) {
    const run = createRun(scenarios, { pack: "mixed", count: 10, seed });
    orders.add(run.cases.map((c) => c.id).join(","));
  }
  assert.ok(orders.size > 15, "expected varied orders, got " + orders.size);
});

test("answer positions are spread after shuffling, never fixed", () => {
  const positions = new Map();
  for (let seed = 1; seed <= 60; seed += 1) {
    const run = createRun(scenarios, { pack: "mixed", count: 10, seed });
    for (const item of run.cases) {
      positions.set(item.answerIndex, (positions.get(item.answerIndex) || 0) + 1);
    }
  }
  // All four positions occur, and none dominates (the v1 bug was 100% index 1).
  assert.equal(positions.size, 4);
  const total = [...positions.values()].reduce((sum, n) => sum + n, 0);
  for (const count of positions.values()) {
    assert.ok(count / total < 0.45, "one answer position dominates: " + count + "/" + total);
  }
});

test("scoring: base, difficulty bonus, streak bonus, cap, reset", () => {
  assert.equal(pointsFor(true, "easy", 0), 100);
  assert.equal(pointsFor(true, "medium", 0), 125);
  assert.equal(pointsFor(true, "hard", 0), 150);
  assert.equal(pointsFor(true, "easy", 3), 130);
  assert.equal(pointsFor(true, "easy", 99), 150); // streak bonus capped at 50
  assert.equal(pointsFor(false, "hard", 9), 0);

  let state = createScoreState();
  state = applyAnswer(state, true, "easy");
  assert.deepEqual(
    { score: state.score, correct: state.correct, streak: state.streak },
    { score: 100, correct: 1, streak: 1 },
  );
  state = applyAnswer(state, true, "hard");
  assert.equal(state.score, 100 + 160);
  assert.equal(state.bestStreak, 2);
  const before = state;
  state = applyAnswer(state, false, "easy");
  assert.equal(state.streak, 0);
  assert.equal(state.bestStreak, 2);
  assert.equal(state.answered, 3);
  assert.equal(before.streak, 2); // input state was not mutated
});

test("progress reaches exactly 100 percent", () => {
  assert.equal(progressPercent(0, 10), 0);
  assert.equal(progressPercent(5, 10), 50);
  assert.equal(progressPercent(10, 10), 100);
  assert.equal(progressPercent(11, 10), 100);
  assert.equal(progressPercent(1, 1), 100);
});

test("ranks cover the full range with sane boundaries", () => {
  assert.equal(rankFor(10, 10).name, "Trick-Proof");
  assert.equal(rankFor(9, 10).name, "Trick-Proof");
  assert.equal(rankFor(7, 10).name, "Sharp Eye");
  assert.equal(rankFor(5, 10).name, "Getting Warmer");
  assert.equal(rankFor(3, 10).name, "Easy Target (For Now)");
  assert.equal(rankFor(0, 10).name, "Fresh Bait");
  assert.equal(rankFor(1, 1).name, "Trick-Proof");
  assert.equal(rankFor(0, 1).name, "Fresh Bait");
});

test("daily case is deterministic per date and varies across dates", () => {
  const a = pickDailyCase(scenarios, "2026-12-22");
  const b = pickDailyCase(scenarios, "2026-12-22");
  assert.equal(a.id, b.id);
  assert.deepEqual(a.choices, b.choices);
  assert.equal(a.answerIndex, b.answerIndex);

  const ids = new Set();
  for (let day = 1; day <= 28; day += 1) {
    const date = "2026-12-" + String(day).padStart(2, "0");
    ids.add(pickDailyCase(scenarios, date).id);
  }
  assert.ok(ids.size > 10, "daily case barely changes: " + ids.size + " distinct in 28 days");
});

test("share text contains score, rank, and url", () => {
  const text = shareText({
    pack: "mixed", score: 1250, correct: 8, total: 10,
    bestStreak: 5, rank: "Sharp Eye",
    url: "https://1toppot.github.io/spot-the-trick/",
  });
  assert.match(text, /Spot the Trick/);
  assert.match(text, /1250/);
  assert.match(text, /8\/10/);
  assert.match(text, /Sharp Eye/);
  assert.match(text, /1toppot\.github\.io/);
});

test("createRun: count is clamped, never negative-slice surprises", () => {
  assert.equal(createRun(scenarios, { count: 0, seed: 1 }).cases.length, 0);
  assert.equal(createRun(scenarios, { count: -5, seed: 1 }).cases.length, 0);
  assert.equal(createRun(scenarios, { count: 3, seed: 1 }).cases.length, 3);
  assert.equal(progressPercent(-1, 10), 0);
});

test("NaN inputs cannot poison score or progress", () => {
  assert.equal(pointsFor(true, "easy", Number.NaN), 100);
  assert.equal(progressPercent(Number.NaN, 10), 100);
  assert.equal(progressPercent(5, Number.NaN), 100);
  assert.equal(MAX_MIXED_SCORE, 1850);
});

test("MAX_MIXED_SCORE equals a perfect 10-case hard run", () => {
  let state = createScoreState();
  for (let i = 0; i < 10; i += 1) {
    state = applyAnswer(state, true, "hard");
  }
  assert.equal(state.score, MAX_MIXED_SCORE);
  assert.equal(MAX_MIXED_SCORE, 1850);
});
