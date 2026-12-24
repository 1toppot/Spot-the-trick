// Validate the open dataset before opening a pull request.
// Usage: node scripts/validate-dataset.mjs

import { readFileSync } from "node:fs";
import { PACK_IDS, validateDataset } from "../js/engine.js";

function load(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

const scenarios = load("../data/scenarios.json");
const tactics = load("../data/tactics.json");

const errors = validateDataset(scenarios, tactics);

if (errors.length > 0) {
  console.error("Dataset validation failed with " + errors.length + " error(s):");
  for (const error of errors) console.error("  - " + error);
  process.exit(1);
}

console.log("Dataset OK: " + scenarios.length + " scenarios, " + tactics.length + " tactics.");
for (const packId of PACK_IDS) {
  const count = scenarios.filter((s) => s.pack === packId).length;
  console.log("  " + packId + ": " + count);
}
const distribution = {};
for (const scenario of scenarios) {
  distribution[scenario.answer] = (distribution[scenario.answer] || 0) + 1;
}
console.log("  answer index distribution: " + JSON.stringify(distribution));
