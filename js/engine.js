// Spot the Trick - pure game engine.
// No DOM access in this file, so every function can be unit tested in Node.
// Defensive education only: the goal is to recognize tactics, not to use them.

export const PACKS = [
  { id: "marketing", name: "Marketing Tricks", blurb: "Countdowns, decoy prices, and checkout traps." },
  { id: "social-pressure", name: "Social Pressure", blurb: "Crowds, experts, and the fear of being left out." },
  { id: "online-scams", name: "Online Scams", blurb: "Phishing, impersonation, and too-good offers." },
  { id: "workplace", name: "Workplace", blurb: "Guilt trips, false urgency, and moving goalposts." },
  { id: "relationships", name: "Relationships", blurb: "Control patterns dressed up as love or care." },
];

export const PACK_IDS = PACKS.map((pack) => pack.id);

export const DIFFICULTIES = ["easy", "medium", "hard"];

export const DIFFICULTY_BONUS = { easy: 0, medium: 25, hard: 50 };

export const BASE_POINTS = 100;
// Highest score a 10-case Mixed Run can reach: 10 x (100 base + 50 hard
// bonus) plus streak bonuses 0+10+20+30+40+50+50+50+50+50 = 1850. Used
// to sanity-check the stored best score against corrupted localStorage.
export const MAX_MIXED_SCORE = 1850;
export const MAX_STREAK_BONUS = 50;
export const DEFAULT_RUN_LENGTH = 10;

// FNV-1a hash: turns any string (a date, a seed word) into a stable number.
export function hashString(text) {
  let hash = 0x811c9dc5;
  const value = String(text);
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// mulberry32: a tiny seeded pseudo-random generator.
// The same seed always produces the same sequence, which makes runs
// reproducible and tests deterministic.
export function createRng(seed) {
  let state = (typeof seed === "string" ? hashString(seed) : Number(seed) >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates shuffle. Returns a new array; the input is never mutated.
export function shuffle(items, rng) {
  const result = Array.from(items);
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

export function packName(packId) {
  const pack = PACKS.find((entry) => entry.id === packId);
  return pack ? pack.name : packId;
}

export function filterByPack(scenarios, packId) {
  if (!packId || packId === "mixed") return Array.from(scenarios);
  return scenarios.filter((scenario) => scenario.pack === packId);
}

// Prepare one scenario for play: shuffle its choices and track where the
// correct answer landed, so the answer position is never predictable.
export function prepareCase(scenario, rng) {
  const order = shuffle(scenario.choices.map((_, index) => index), rng);
  return {
    id: scenario.id,
    pack: scenario.pack,
    title: scenario.title,
    scenario: scenario.scenario,
    question: scenario.question,
    choices: order.map((index) => scenario.choices[index]),
    answerIndex: order.indexOf(scenario.answer),
    tactic: scenario.tactic,
    explanation: scenario.explanation,
    defense: scenario.defense,
    difficulty: scenario.difficulty,
  };
}

// Build a run: filter by pack, shuffle case order, take `count` cases,
// and shuffle the choices inside each case. Same seed = same run.
export function createRun(scenarios, options = {}) {
  const pack = options.pack || "mixed";
  const count = options.count === undefined
    ? DEFAULT_RUN_LENGTH
    : Math.max(0, Math.floor(options.count) || 0);
  const seed = options.seed === undefined ? Math.floor(Math.random() * 2 ** 31) : options.seed;
  const rng = createRng(seed);
  const pool = filterByPack(scenarios, pack);
  const picked = shuffle(pool, rng).slice(0, Math.min(count, pool.length));
  return {
    pack,
    seed,
    cases: picked.map((scenario) => prepareCase(scenario, rng)),
  };
}

// The daily case: one scenario chosen deterministically from the date,
// so every player sees the same case on the same day (UTC date string).
export function dailySeed(dateString) {
  return "daily:" + dateString;
}

export function pickDailyCase(scenarios, dateString) {
  if (!scenarios.length) return null;
  const rng = createRng(dailySeed(dateString));
  const index = Math.floor(rng() * scenarios.length);
  return prepareCase(scenarios[index], rng);
}

export function todayString(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

// --- Scoring -------------------------------------------------------------

export function createScoreState() {
  return { score: 0, correct: 0, answered: 0, streak: 0, bestStreak: 0 };
}

// Points for one answer: base + difficulty bonus + streak bonus.
// The streak bonus uses the streak BEFORE this answer and is capped.
export function pointsFor(correct, difficulty, streakBefore) {
  if (!correct) return 0;
  const difficultyBonus = DIFFICULTY_BONUS[difficulty] || 0;
  const safeStreak = Number.isFinite(streakBefore) ? Math.max(streakBefore, 0) : 0;
  const streakBonus = Math.min(safeStreak * 10, MAX_STREAK_BONUS);
  return BASE_POINTS + difficultyBonus + streakBonus;
}

// Returns a NEW state; the input state is never mutated.
export function applyAnswer(state, correct, difficulty) {
  const points = pointsFor(correct, difficulty, state.streak);
  const streak = correct ? state.streak + 1 : 0;
  return {
    score: state.score + points,
    correct: state.correct + (correct ? 1 : 0),
    answered: state.answered + 1,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    lastPoints: points,
  };
}

export function progressPercent(answered, total) {
  if (!total || !Number.isFinite(answered) || !Number.isFinite(total)) return 100;
  return Math.max(0, Math.min(100, Math.round((answered / total) * 100)));
}

export const RANKS = [
  { min: 90, name: "Trick-Proof", note: "Manipulators would find you very hard work." },
  { min: 70, name: "Sharp Eye", note: "You catch most tricks before they land." },
  { min: 50, name: "Getting Warmer", note: "You spot the obvious ones. The subtle ones still slip past." },
  { min: 30, name: "Easy Target (For Now)", note: "Good news: every trick you just missed is now easier to see." },
  { min: 0, name: "Fresh Bait", note: "Everyone starts here. Read the Field Guide and run it again." },
];

export function rankFor(correct, total) {
  const percent = total ? (correct / total) * 100 : 0;
  return RANKS.find((rank) => percent >= rank.min) || RANKS[RANKS.length - 1];
}

export function shareText(result) {
  const packLabel = result.pack === "daily"
    ? "Daily Case"
    : result.pack === "mixed"
      ? "Mixed Run"
      : packName(result.pack);
  const lines = [
    "Spot the Trick - " + packLabel,
    "Score: " + result.score + " | Correct: " + result.correct + "/" + result.total,
    "Best streak: " + result.bestStreak + " | Rank: " + result.rank,
    "Can you spot manipulation before it works on you?",
  ];
  if (result.url) lines.push(result.url);
  return lines.join("\n");
}

// --- Dataset validation --------------------------------------------------
// Used by the test suite and by scripts/validate-dataset.mjs so that
// contributed scenarios are checked the same way everywhere.

const REQUIRED_TEXT_FIELDS = [
  "id", "pack", "title", "scenario", "question",
  "tactic", "explanation", "defense", "difficulty",
];

export function validateScenarios(scenarios) {
  const errors = [];
  if (!Array.isArray(scenarios)) {
    return ["Dataset must be a JSON array of scenario objects."];
  }
  const seenIds = new Set();
  let longestAnswerCount = 0;
  let measuredAnswerCount = 0;
  scenarios.forEach((scenario, position) => {
    const label = scenario && scenario.id ? scenario.id : "scenario at index " + position;
    if (!scenario || typeof scenario !== "object") {
      errors.push(label + ": must be an object.");
      return;
    }
    for (const field of REQUIRED_TEXT_FIELDS) {
      if (typeof scenario[field] !== "string" || scenario[field].trim() === "") {
        errors.push(label + ": field \"" + field + "\" must be a non-empty string.");
      }
    }
    if (scenario.id) {
      if (seenIds.has(scenario.id)) errors.push(label + ": duplicate id.");
      seenIds.add(scenario.id);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(scenario.id)) {
        errors.push(label + ": id must be lowercase words joined by hyphens.");
      }
    }
    if (scenario.pack && !PACK_IDS.includes(scenario.pack)) {
      errors.push(label + ": pack must be one of " + PACK_IDS.join(", ") + ".");
    }
    if (scenario.difficulty && !DIFFICULTIES.includes(scenario.difficulty)) {
      errors.push(label + ": difficulty must be easy, medium, or hard.");
    }
    if (!Array.isArray(scenario.choices) || scenario.choices.length < 3 || scenario.choices.length > 4) {
      errors.push(label + ": choices must be an array of 3 or 4 options.");
    } else {
      scenario.choices.forEach((choice, index) => {
        if (typeof choice !== "string" || choice.trim() === "") {
          errors.push(label + ": choice " + index + " must be a non-empty string.");
        }
      });
      const normalized = scenario.choices.map(
        (choice) => String(choice).trim().toLowerCase());
      if (new Set(normalized).size !== scenario.choices.length) {
        errors.push(label + ": choices must all be different.");
      }
      if (!Number.isInteger(scenario.answer) || scenario.answer < 0 || scenario.answer >= scenario.choices.length) {
        errors.push(label + ": answer must be an index into choices.");
      } else if (scenario.choices.every((choice) => typeof choice === "string")) {
        // Track the length tell across the dataset (checked below):
        // if the correct choice is usually the longest, players can
        // win by picking the longest option without reading.
        const lengths = scenario.choices.map((choice) => choice.length);
        if (lengths[scenario.answer] > Math.max(
            ...lengths.filter((_, index) => index !== scenario.answer))) {
          longestAnswerCount += 1;
        }
        measuredAnswerCount += 1;
      }
    }
  });
  if (measuredAnswerCount >= 10
      && longestAnswerCount > measuredAnswerCount / 2) {
    errors.push("Dataset: the correct choice is the longest option in "
      + longestAnswerCount + " of " + measuredAnswerCount
      + " cases. Make wrong options as detailed as the correct one, "
      + "or length becomes a tell players can exploit.");
  }
  return errors;
}

export function validateTactics(tactics) {
  const errors = [];
  if (!Array.isArray(tactics)) return ["Tactics must be a JSON array."];
  const seen = new Set();
  tactics.forEach((tactic, position) => {
    const label = tactic && tactic.slug ? tactic.slug : "tactic at index " + position;
    for (const field of ["slug", "name", "oneLiner", "howItWorks", "defense", "example"]) {
      if (!tactic || typeof tactic[field] !== "string" || tactic[field].trim() === "") {
        errors.push(label + ": field \"" + field + "\" must be a non-empty string.");
      }
    }
    if (tactic && tactic.slug) {
      if (seen.has(tactic.slug)) errors.push(label + ": duplicate slug.");
      seen.add(tactic.slug);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(tactic.slug)) {
        errors.push(label + ": slug must be lowercase words joined by hyphens.");
      }
    }
    if (!tactic || !Array.isArray(tactic.signs) || tactic.signs.length < 2
        || tactic.signs.some((sign) => typeof sign !== "string" || sign.trim() === "")) {
      errors.push(label + ": signs must list at least 2 warning signs.");
    } else {
      const normalized = tactic.signs.map((sign) => sign.trim().toLowerCase());
      if (new Set(normalized).size !== normalized.length) {
        errors.push(label + ": signs must all be different.");
      }
    }
  });
  return errors;
}

// Scenario tactic labels that are covered by a combined Field Guide
// entry under a different display name. Every other scenario tactic
// must match a Field Guide entry name exactly, so a case never teaches
// a tactic the guide does not explain.
export const TACTIC_GUIDE_ALIASES = {
  "Fake Scarcity": "Scarcity (and Fake Scarcity)",
  "Confirmshaming": "Confirmshaming and Guilt Tripping",
  "Guilt Tripping": "Confirmshaming and Guilt Tripping",
  "Fake Social Proof": "Social Proof",
  "Phishing": "Phishing and Impersonation",
  "Impersonation": "Phishing and Impersonation",
  "Love Bombing": "Love Bombing and Isolation",
  "Isolation": "Love Bombing and Isolation",
};

export function validateDataset(scenarios, tactics) {
  const errors = [...validateScenarios(scenarios), ...validateTactics(tactics)];
  if (Array.isArray(scenarios) && Array.isArray(tactics)) {
    const guideNames = new Set(tactics.map((tactic) => tactic && tactic.name));
    for (const scenario of scenarios) {
      if (!scenario || typeof scenario.tactic !== "string") continue;
      const covered = guideNames.has(scenario.tactic)
        || guideNames.has(TACTIC_GUIDE_ALIASES[scenario.tactic]);
      if (!covered) {
        errors.push((scenario.id || "scenario") + ": tactic \""
          + scenario.tactic + "\" has no Field Guide entry.");
      }
    }
  }
  return errors;
}
