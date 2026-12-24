// Spot the Trick - browser UI.
// All scenario text is inserted with textContent, never innerHTML, so
// contributed data can never inject markup into the page.

import {
  MAX_MIXED_SCORE,
  PACKS,
  applyAnswer,
  createRun,
  createScoreState,
  filterByPack,
  packName,
  pickDailyCase,
  progressPercent,
  rankFor,
  shareText,
  todayString,
  validateScenarios,
} from "./engine.js";

const BEST_KEY = "spot-the-trick-best-score";
const DAILY_KEY = "spot-the-trick-daily-done";
const LETTERS = ["A", "B", "C", "D"];

const el = (id) => document.getElementById(id);

const screens = {
  home: el("screen-home"),
  game: el("screen-game"),
  results: el("screen-results"),
  error: el("screen-error"),
};

let scenarios = [];
let run = null; // { pack, cases, index, state, results: [{tactic, correct}] }
let answeredCurrent = false;

function showScreen(name) {
  for (const [key, node] of Object.entries(screens)) {
    node.hidden = key !== name;
  }
}

function storageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing or blocked storage: the game still works.
  }
}

function bestScore() {
  // Corrupted or hand-edited storage must not display an impossible
  // score: a real best is a whole number within the Mixed Run maximum.
  const value = Number(storageGet(BEST_KEY));
  return Number.isInteger(value) && value > 0 && value <= MAX_MIXED_SCORE
    ? value : 0;
}

function renderHome() {
  const grid = el("pack-grid");
  grid.replaceChildren();

  const mixed = document.createElement("button");
  mixed.type = "button";
  mixed.className = "pack-card featured";
  mixed.append(
    spanWith("pack-name", "Mixed Run"),
    spanWith("pack-blurb", "A shuffled mix from every pack. The full workout."),
    spanWith("pack-count", scenarios.length + " cases in the pool"),
  );
  mixed.addEventListener("click", () => startRun("mixed"));
  grid.append(mixed);

  for (const pack of PACKS) {
    const count = filterByPack(scenarios, pack.id).length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "pack-card";
    card.append(
      spanWith("pack-name", pack.name),
      spanWith("pack-blurb", pack.blurb),
      spanWith("pack-count", count + " cases in this pack"),
    );
    card.addEventListener("click", () => startRun(pack.id));
    grid.append(card);
  }

  const best = bestScore();
  const bestNode = el("best-score");
  bestNode.hidden = best === 0;
  bestNode.textContent = best > 0 ? "Your best Mixed Run score: " + best : "";

  const today = todayString();
  el("daily-status").textContent = storageGet(DAILY_KEY) === today
    ? "You played today's case. Come back tomorrow, or replay it for practice."
    : "One case, same for everyone, new every day (UTC).";
}

function spanWith(className, text) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

function startRun(pack) {
  // Mixed runs are 10 cases; a pack run plays every case in the pack,
// however large the pack grows.
  const count = pack === "mixed" ? 10 : filterByPack(scenarios, pack).length;
  const built = createRun(scenarios, { pack, count });
  if (built.cases.length === 0) {
    el("error-message").textContent =
      "No cases are available for this run. The scenario data may be incomplete.";
    showScreen("error");
    return;
  }
  run = {
    pack,
    cases: built.cases,
    index: 0,
    state: createScoreState(),
    results: [],
  };
  showScreen("game");
  renderCase();
}

function startDaily() {
  const today = todayString();
  const dailyCase = pickDailyCase(scenarios, today);
  if (!dailyCase) {
    el("error-message").textContent =
      "No daily case is available. The scenario data may be incomplete.";
    showScreen("error");
    return;
  }
  run = {
    pack: "daily",
    cases: [dailyCase],
    index: 0,
    state: createScoreState(),
    results: [],
  };
  showScreen("game");
  renderCase();
}

function currentCase() {
  return run.cases[run.index];
}

function renderHud() {
  el("hud-pack").textContent = run.pack === "daily"
    ? "Daily Case"
    : run.pack === "mixed"
      ? "Mixed Run"
      : packName(run.pack);
  el("hud-score").textContent = String(run.state.score);
  el("hud-streak").textContent = String(run.state.streak);
  el("hud-count").textContent =
    "Case " + Math.min(run.index + 1, run.cases.length) + " of " + run.cases.length;
  const percent = progressPercent(run.state.answered, run.cases.length);
  el("progress-fill").style.width = percent + "%";
  el("progress-bar").setAttribute("aria-valuenow", String(percent));
}

function renderCase() {
  answeredCurrent = false;
  const item = currentCase();
  renderHud();
  el("case-pack").textContent = packName(item.pack);
  el("case-difficulty").textContent = item.difficulty;
  el("case-title").textContent = item.title;
  el("case-scenario").textContent = item.scenario;
  el("case-question").textContent = item.question;
  el("feedback").hidden = true;

  const choicesNode = el("choices");
  choicesNode.replaceChildren();
  item.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    const letter = spanWith("choice-letter", LETTERS[index]);
    letter.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = choice;
    button.append(letter, text);
    button.addEventListener("click", () => answer(index));
    choicesNode.append(button);
  });

  el("case-title").focus({ preventScroll: true });
}

function answer(choiceIndex) {
  if (answeredCurrent || !run) return;
  answeredCurrent = true;
  const item = currentCase();
  const correct = choiceIndex === item.answerIndex;
  run.state = applyAnswer(run.state, correct, item.difficulty);
  run.results.push({ tactic: item.tactic, title: item.title, correct });

  const buttons = el("choices").querySelectorAll(".choice");
  buttons.forEach((button, index) => {
    button.disabled = true;
    if (index === item.answerIndex) button.classList.add("correct");
    if (index === choiceIndex && !correct) button.classList.add("wrong");
  });

  const feedback = el("feedback");
  feedback.hidden = false;
  feedback.className = "feedback " + (correct ? "good" : "bad");
  el("feedback-verdict").textContent = correct
    ? "Spotted it. +" + run.state.lastPoints + " points."
    : "That one slipped past. Here is the trick:";
  el("feedback-tactic").textContent = item.tactic;
  el("feedback-explanation").textContent = item.explanation;
  el("feedback-defense").textContent = item.defense;
  el("btn-next").textContent = run.index + 1 >= run.cases.length
    ? "See my result"
    : "Next case";

  el("live-region").textContent = (correct ? "Correct. " : "Not quite. ")
    + "The tactic was " + item.tactic + ". "
    + (correct ? "" : "The correct answer was: "
        + item.choices[item.answerIndex] + ". ")
    + item.defense;

  renderHud();
  el("btn-next").focus({ preventScroll: true });
}

function next() {
  if (!run || !answeredCurrent) return;
  run.index += 1;
  if (run.index >= run.cases.length) {
    renderResults();
  } else {
    renderCase();
  }
}

function renderResults() {
  const total = run.cases.length;
  // A 1-case Daily result is spotted or missed; the full rank ladder
  // (Fresh Bait to Trick-Proof) only means something over a real run.
  const rank = run.pack === "daily"
    ? (run.state.correct === 1
        ? { name: "Daily Case: Spotted", note: "You named the tactic. Come back tomorrow for the next one." }
        : { name: "Daily Case: Missed", note: "That one slipped past. The defense rule from the case is the takeaway." })
    : rankFor(run.state.correct, total);
  const previousBest = bestScore();
  // Best score tracks 10-case Mixed Runs only: a 1-case Daily score
  // and a 7-case pack score are not comparable to a full run.
  const newBest = run.pack === "mixed"
    ? Math.max(previousBest, run.state.score)
    : previousBest;
  if (newBest > previousBest) storageSet(BEST_KEY, String(newBest));
  if (run.pack === "daily") storageSet(DAILY_KEY, todayString());

  el("result-rank").textContent = rank.name;
  el("result-note").textContent = rank.note
    + (run.pack === "mixed" && run.state.score > previousBest && previousBest > 0
      ? " New personal best."
      : "");
  el("result-score").textContent = String(run.state.score);
  el("result-correct").textContent = run.state.correct + " / " + total;
  el("result-streak").textContent = String(run.state.bestStreak);
  el("result-best").textContent = newBest > 0 ? String(newBest) : "-";
  el("share-status").textContent = "";

  const recap = el("result-tactics");
  recap.replaceChildren();
  for (const result of run.results) {
    const item = document.createElement("li");
    const mark = document.createElement("span");
    mark.className = result.correct ? "spotted" : "missed";
    mark.textContent = result.correct ? "Spotted: " : "Missed: ";
    item.append(mark, document.createTextNode(result.tactic + " (" + result.title + ")"));
    recap.append(item);
  }

  showScreen("results");
  el("results-heading").focus({ preventScroll: true });
}

async function copyShareText() {
  if (!run) return;
  const total = run.cases.length;
  const text = shareText({
    pack: run.pack,
    score: run.state.score,
    correct: run.state.correct,
    total,
    bestStreak: run.state.bestStreak,
    rank: el("result-rank").textContent,
    url: window.location.href.split("#")[0],
  });
  try {
    await navigator.clipboard.writeText(text);
    el("share-status").textContent = "Share text copied. Paste it anywhere.";
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "absolute";
    area.style.left = "-9999px";
    document.body.append(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
    el("share-status").textContent = copied
      ? "Share text copied. Paste it anywhere."
      : "Copy failed in this browser. Your result: " + text;
  }
}

document.addEventListener("keydown", (event) => {
  if (screens.game.hidden || !run) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (!answeredCurrent) {
    const numberIndex = ["1", "2", "3", "4"].indexOf(key);
    const letterIndex = ["a", "b", "c", "d"].indexOf(key);
    const index = numberIndex >= 0 ? numberIndex : letterIndex;
    if (index >= 0 && index < currentCase().choices.length) {
      event.preventDefault();
      answer(index);
    }
  } else if (key === "enter" && document.activeElement !== el("btn-next")
      && !event.target.closest("a, button, input, select, textarea")) {
    event.preventDefault();
    next();
  }
});

el("btn-daily").addEventListener("click", startDaily);
el("btn-next").addEventListener("click", next);
el("btn-share").addEventListener("click", copyShareText);
el("btn-again").addEventListener("click", () => {
  renderHome();
  showScreen("home");
  el("home-heading").focus({ preventScroll: true });
});

async function init() {
  try {
    const response = await fetch("data/scenarios.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    scenarios = await response.json();
    const problems = validateScenarios(scenarios);
    if (problems.length > 0 || scenarios.length === 0) {
      throw new Error("invalid scenario data: "
        + (problems[0] || "dataset is empty"));
    }
    renderHome();
    showScreen("home");
  } catch (error) {
    el("error-message").textContent =
      "The scenario data could not be loaded (" + error.message + ").";
    showScreen("error");
  }
}

init();
