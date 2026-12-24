<p align="center">
  <img src="assets/banner.svg" alt="Spot the Trick banner: a magnifying glass logo with the tagline Spot manipulation tactics before they work on you" width="100%">
</p>

# Spot the Trick

**Spot the Trick is a free browser game that trains you to spot manipulation
tactics and dark patterns before they work on you - no install, no tracking,
3 minutes a run.**

[![CI](https://github.com/1toppot/spot-the-trick/actions/workflows/ci.yml/badge.svg)](https://github.com/1toppot/spot-the-trick/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Play in browser](https://img.shields.io/badge/play-in%20your%20browser-brightgreen.svg)](https://1toppot.github.io/spot-the-trick/)
[![Zero dependencies](https://img.shields.io/badge/dependencies-zero-orange.svg)](#run-it-locally)

**[Play in your browser](https://1toppot.github.io/spot-the-trick/)** |
[Field Guide](https://1toppot.github.io/spot-the-trick/field-guide.html) |
[Open dataset](data/scenarios.json) |
[Contribute a scenario](#contributing)

![Gameplay illustration: a Marketing Tricks case about decoy popcorn pricing, with four answer choices waiting to be picked](assets/gameplay.svg)

*One case from the Marketing Tricks pack. Every case hides one tactic;
your job is to name it before it works on you.*

## How to play

1. Pick a pack, or play the Daily Case.
2. Read the scenario and choose what trick is really going on.
3. Get the tactic name, a plain-English explanation, and a defense rule.
4. Finish the run to earn a rank, then copy your result and challenge a friend.

Keyboard friendly: press `1`-`4` or `A`-`D` to answer, `Enter` for the next case.

## Why play

Most of us have clicked the fake countdown, trusted the fake reviews, or
stayed late because "team players" do. Reading about manipulation helps,
but recognizing it in the wild is a skill, and skills improve with practice.

Spot the Trick turns that practice into a 3-minute game:

- **Train your eye on realistic traps** - fake scarcity, decoy pricing,
  phishing texts, guilt trips, moving goalposts, and 30 more.
- **Learn a defense for every tactic**, not just its name. Each case ends
  with a one-line rule you can use the same day.
- **Build a daily habit** with one Daily Case, the same for every player,
  seeded by the UTC date (so it flips at midnight UTC, wherever you are).
- **Share your rank** - from Fresh Bait to Trick-Proof - with one click.
- **Play anywhere, privately.** The game is a static site with zero
  dependencies, no accounts, no analytics, and no tracking. Your best
  score never leaves your browser.

## The packs

35 original scenarios across 5 packs. A mixed run is 10 cases drawn
from the whole pool; a pack run plays every case in that pack. Case order
and answer positions are shuffled every time, so memorizing positions
will not save you.

| Pack | What it trains | Example tactics |
|---|---|---|
| Marketing Tricks | Checkout traps and pricing games | Fake scarcity, anchoring, decoy effect, confirmshaming |
| Social Pressure | Crowds, experts, and belonging | Social proof, authority, foot in the door, urgency |
| Online Scams | Fraud that arrives by text, email, and feed | Phishing, impersonation, fake reviews, fear appeals |
| Workplace | Pressure dressed as professionalism | Guilt tripping, moving goalposts, sunk cost, framing |
| Relationships | Control patterns dressed as love or care | Gaslighting awareness, love bombing, isolation, blame shifting |

Scoring rewards accuracy, harder cases, and streaks: 100 base points,
plus up to 50 for difficulty and up to 50 for a hot streak.

## Field Guide

The game is the training ground; the
[Field Guide](https://1toppot.github.io/spot-the-trick/field-guide.html)
is the reference you bookmark. It covers 23 tactics - scarcity, social
proof, authority, anchoring, reciprocity, the decoy effect, dark patterns,
gaslighting awareness, and more - each with:

- a one-line summary,
- how the tactic works on your brain,
- the warning signs that give it away,
- a one-line defense, and
- a concrete example.

The guide is searchable. Its data lives in
[`data/tactics.json`](data/tactics.json), so corrections and new entries
are easy pull requests.

## Run it locally

No build step, no install. You need any static file server, because
browsers block ES modules and JSON data files over `file://`.

```bash
git clone https://github.com/1toppot/spot-the-trick.git
cd spot-the-trick
python3 -m http.server 8000
```

Then open <http://localhost:8000> in your browser.

On Windows, use `py -m http.server 8000` if `python3` is not on your PATH.
Any other static server works too, for example `npx serve .` - the game
itself has zero dependencies either way.

### Run the tests

The engine is pure JavaScript with no DOM access, so the whole test suite
runs with plain Node (18 or newer), nothing to install:

```bash
node --test
node scripts/validate-dataset.mjs
```

Tests cover dataset validity, answer-position distribution (a regression
guard: the correct answer must never sit in one fixed slot), shuffle
determinism, scoring and streaks, ranks, and the daily-case seed.

## Open dataset

Every scenario is data, not code. [`data/scenarios.json`](data/scenarios.json)
holds all 35 cases and [`data/tactics.json`](data/tactics.json) holds the
Field Guide. Teachers, quiz apps, and other games are welcome to reuse
them under the MIT license.

The full schema, with a worked example and the quality bar for new cases,
is documented in [docs/dataset-schema.md](docs/dataset-schema.md).

In short, each scenario has: `id`, `pack`, `title`, `scenario`,
`question`, 3-4 `choices`, the `answer` index, the `tactic` name, an
`explanation`, a one-line `defense`, and a `difficulty`
(`easy`, `medium`, or `hard`).

## Contributing

The fastest way to help is to add one good scenario. You do not need to
touch any code:

1. Read the [dataset schema](docs/dataset-schema.md) and the quality bar.
2. Add your case to `data/scenarios.json` (vary the answer position).
3. Run `node scripts/validate-dataset.mjs` and `node --test`.
4. Open a pull request, or use the
   [new scenario issue template](.github/ISSUE_TEMPLATE/new-scenario.yml)
   if you would rather suggest one.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide, including the
ethics rules: original scenarios only, defensive framing always, and no
instructions that help anyone manipulate people.

Bug reports, accessibility fixes, and Field Guide corrections are equally
welcome. First-time contributors are especially welcome; look for issues
labeled `good first issue`.

## Ethics: spot it, do not use it

This project exists for defensive education. It teaches recognition and
self-defense against manipulation; it is not a playbook for manipulating
others, and contributions framed that way will be declined.

All scenarios are fictional and original. Relationship scenarios describe
patterns such as gaslighting and isolation for awareness only - a single
argument is not abuse, and this game is not a diagnosis. If a scenario
feels familiar in your own life, please talk to someone you trust or a
local support service.

## Roadmap

- More scenarios, especially hard cases and new packs (for example,
  Money and Investing, and Kids and Family).
- A shareable result card image, generated locally in the browser.
- Optional timed mode for players who want pressure with their practice.
- Community translations of the dataset, as separate data files.

Suggestions belong in issues; scenario ideas belong in the
[new scenario template](.github/ISSUE_TEMPLATE/new-scenario.yml).

## Project structure

```text
index.html            Game page
field-guide.html      Field Guide page
css/style.css         All styles (no framework, no web fonts)
js/engine.js          Pure game logic: shuffle, scoring, ranks, validation
js/app.js             Game UI (textContent only, never innerHTML)
js/guide.js           Field Guide UI and search
data/scenarios.json   The 35 scenarios (open dataset)
data/tactics.json     The 23 Field Guide entries (open dataset)
docs/                 Dataset schema and contributor docs
tests/                Node test suite, zero dependencies
scripts/              Dataset validator for contributors
assets/               Banner, social preview, gameplay illustration
```

## License

MIT, copyright 1toppot. See [LICENSE](LICENSE). Play it, fork it, teach
with it, build on the dataset - just keep the defensive framing.
