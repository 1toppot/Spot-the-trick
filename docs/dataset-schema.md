# Open Dataset: Schema and Reuse Guide

Spot the Trick is a game on top of an open dataset. Teachers, quiz apps,
browser extensions, and other games are welcome to reuse the data under
the MIT license (see [LICENSE](../LICENSE)). This document is the contract.

## Files

| File | Contents |
|---|---|
| `data/scenarios.json` | Every playable scenario (35 at version 1.0.0) |
| `data/tactics.json` | Every Field Guide entry (23 at version 1.0.0) |

Both files are plain JSON arrays. There is no build step and no other
format to generate: what the game loads is exactly what you download.

## Scenario schema

Each scenario is one object with these fields, all required:

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique. Lowercase words joined by hyphens, prefixed with the pack, e.g. `marketing-popcorn-decoy`. Never reuse an id. |
| `pack` | string | One of `marketing`, `social-pressure`, `online-scams`, `workplace`, `relationships`. |
| `title` | string | Short, memorable, title case. Does not give away the tactic. |
| `scenario` | string | The scene: 2-3 concrete sentences showing the trick happening, without naming it. Aim for 150-450 characters. |
| `question` | string | What the player must decide, e.g. "What trick is being used on you?" |
| `choices` | array of strings | 3 or 4 options, all different. Wrong options must be plausible and about as detailed as the correct one: if the correct option is usually the longest, length becomes a tell. The validator rejects datasets where the correct choice is the longest in more than half the cases. |
| `answer` | integer | Zero-based index of the correct choice. Vary this across cases; the dataset as a whole must not favor one position. |
| `tactic` | string | The tactic name shown after answering, e.g. `Decoy Effect`. Must exist in the Field Guide, or be a known alias of a combined entry (see `TACTIC_GUIDE_ALIASES` in `js/engine.js`); the validator enforces this. |
| `explanation` | string | About two sentences: how the tactic works, and why it worked in this scene. At least 80 characters. |
| `defense` | string | One actionable line the player can use in real life. At least 25 characters. |
| `difficulty` | string | `easy`, `medium`, or `hard`. Judge by how hidden the tactic is, not by vocabulary. |

### Worked example

```json
{
  "id": "marketing-popcorn-decoy",
  "pack": "marketing",
  "title": "The Popcorn Sizes",
  "scenario": "At a cinema, small popcorn costs 4 dollars, medium costs 6.50, and large costs 7 dollars. Almost everyone buys the large, even people who only wanted a small.",
  "question": "What is the medium size really for?",
  "choices": [
    "It is the size most people genuinely prefer at the cinema",
    "It uses a cup size the cinema already stocks for combos",
    "It is a healthier portion promoted to families with children",
    "It is a decoy: it makes the large look like obvious value"
  ],
  "answer": 3,
  "tactic": "Decoy Effect",
  "explanation": "The medium is priced to lose. Next to it, the large looks like a smart deal, so you spend 7 dollars instead of the 4 you planned. The decoy changes what you compare, not what you need.",
  "defense": "Decide what you actually want before you look at the size ladder.",
  "difficulty": "medium"
}
```

### Text rules

- English only, plain ASCII punctuation: straight quotes, hyphens instead
  of em dashes, no emoji. This keeps the dataset portable to every
  platform and easy to diff in pull requests.
- Original writing only. Do not copy scenarios, explanations, or
  examples from books, articles, videos, or other quizzes.
- Defensive framing only. Explanations teach recognition; defenses teach
  self-protection. Nothing in the dataset may instruct readers in how
  to manipulate, scam, or control people.
- Relationship scenarios describe patterns for awareness, with care.
  No diagnoses, no mocking, no real people's private details.

## Tactics schema (Field Guide)

Each Field Guide entry is one object with these fields, all required:

| Field | Type | Rules |
|---|---|---|
| `slug` | string | Unique, lowercase hyphenated, used as the page anchor. |
| `name` | string | Display name, e.g. `Scarcity (and Fake Scarcity)`. |
| `oneLiner` | string | One sentence a reader can remember. |
| `howItWorks` | string | A short paragraph on the mechanism, in plain English. |
| `signs` | array of strings | At least 2 observable warning signs. |
| `defense` | string | One or two sentences of practical defense. |
| `example` | string | One concrete, original example. |

## Validation

The same validator guards the game, the tests, and your pull request:

```bash
node scripts/validate-dataset.mjs
node --test
```

The validator checks required fields, unique ids, known packs and
difficulties, 3-4 distinct choices, answer indexes in range, and that
every scenario tactic has a Field Guide entry, and that the
correct choice is not usually the longest option. The
test suite additionally checks pack sizes, difficulty mix, explanation
and defense lengths, ASCII-only text, and that the answer index is not
constant or dominated by one position.

## Reusing the dataset

- Fetch the JSON from the repository or from the live site, for example
  `https://1toppot.github.io/spot-the-trick/data/scenarios.json`.
- Shuffle choices before presenting them; do not rely on the stored
  answer position, and do not display it.
- Keep the defensive framing and the defense line with each scenario.
  A quiz that only labels tactics teaches less than one that arms people.
- Credit is appreciated: "Scenarios from Spot the Trick by 1toppot (MIT)."
- If you translate the dataset, ship translations as separate files and
  keep scenario ids identical, so results stay comparable across languages.

## Versioning

Scenario ids are stable. Fields may be added in future versions, but
existing fields will not change meaning without a major version bump
recorded in [CHANGELOG.md](../CHANGELOG.md).
