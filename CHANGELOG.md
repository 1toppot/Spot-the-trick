# Changelog

All notable changes to Spot the Trick are documented here.
The format follows Keep a Changelog, and versions follow Semantic Versioning.

## [Unreleased]

### Fixed

- Audit cycle 3: answer choices rebalanced so the correct answer is
  no longer the longest option in every case (it was 35 of 35; now 10
  of 35, near chance), with a validator guard against the pattern
  returning; wrong answers are now plausible and comparably detailed.
  Maximum Mixed Run score corrected to 1850 (the stored-best sanity
  cap was 1900, which no run can reach); pack runs play every case in
  the pack even if a pack grows past 10; best score is labeled as
  the Mixed Run best; the Daily Case result reads Spotted or Missed
  instead of a full-run rank; gameplay illustration now shows a Mixed
  Run HUD with a reachable score and the current choice text.
- Audit cycle 1: run-length clamping in the engine, stricter Field
  Guide data validation, keyboard and focus fixes, best score now
  tracks comparable 10-case Mixed Runs only, and the gameplay
  illustration now shows all four answer choices.
- Audit cycle 2: Field Guide grew from 17 to 23 tactics so every
  scenario tactic has a guide entry (validator now enforces the
  cross-reference), corrupted best-score storage is rejected,
  invalid dataset shapes show the error screen instead of crashing,
  Field Guide anchor links scroll after load, print styles and
  320px overflow hardening, Pages deploys only site files, CI tests
  Node 18/20/22, and the gameplay illustration was redrawn to match
  the real UI (nav label, progress, unanswered state).

### Planned

- More scenarios and new packs.
- A locally generated shareable result card image.
- Optional timed mode.

## [1.0.0] - 2026-12-22

### Added

- The game: 35 original scenarios across 5 packs (Marketing Tricks,
  Social Pressure, Online Scams, Workplace, Relationships).
- Mixed runs of 10 cases and per-pack runs of every case in the pack,
  with shuffled case order and shuffled answer positions (seeded, so runs are reproducible).
- Scoring with difficulty and streak bonuses, end-of-run ranks from
  Fresh Bait to Trick-Proof, and a best score kept in localStorage.
- Daily Case mode: one date-seeded case, the same for every player.
- Copy-to-clipboard share text for run results.
- Field Guide page: 23 manipulation tactics with warning signs and
  one-line defenses, with live search.
- Open dataset: `data/scenarios.json` and `data/tactics.json`, with a
  documented schema in `docs/dataset-schema.md`.
- Accessibility: full keyboard play, visible focus states, aria-live
  feedback, progress bar semantics, reduced-motion support, and a
  responsive layout.
- Zero-dependency Node test suite and dataset validator.
- GitHub Actions workflows for CI and GitHub Pages deployment.
