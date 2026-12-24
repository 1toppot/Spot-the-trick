# Contributing to Spot the Trick

Thank you for helping people get harder to fool. The most valuable
contribution is one good scenario, and it requires no code at all.

## Ways to contribute

- **Add a scenario** to `data/scenarios.json` (guide below).
- **Improve the Field Guide** in `data/tactics.json`: clearer wording,
  better warning signs, or a tactic we are missing.
- **Fix bugs or accessibility issues** in the HTML, CSS, or JavaScript.
- **Suggest a scenario** through the
  [new scenario issue template](.github/ISSUE_TEMPLATE/new-scenario.yml)
  if you would rather not open a pull request.
- **Report a problem**: a confusing case, a wrong explanation, or a
  scenario that feels unfair. Specific beats vague.

## Adding a scenario, step by step

1. Read [docs/dataset-schema.md](docs/dataset-schema.md) for the fields
   and a worked example.
2. Fork the repository and add your case to `data/scenarios.json`.
3. Check the quality bar below.
4. Run the validator and the tests (plain Node 18+, nothing to install):

   ```bash
   node scripts/validate-dataset.mjs
   node --test
   ```

5. Play your case locally to make sure it reads well:

   ```bash
   python3 -m http.server 8000
   # then open http://localhost:8000
   ```

6. Open a pull request describing the tactic and why the case teaches it.

## Scenario template

Copy this, fill it in, and remove nothing:

```json
{
  "id": "marketing-your-case-slug",
  "pack": "marketing",
  "title": "A Short, Memorable Title",
  "scenario": "Two or three sentences of a concrete, original situation. Show the trick happening; do not name it yet.",
  "question": "What trick is being used on you?",
  "choices": [
    "A plausible wrong answer",
    "The correct tactic, described plainly",
    "Another plausible wrong answer",
    "A fourth option, if you want one"
  ],
  "answer": 1,
  "tactic": "Fake Scarcity",
  "explanation": "Two sentences: how the tactic works on the brain, and why it worked in this scene.",
  "defense": "One line the player can actually use next time.",
  "difficulty": "medium"
}
```

Remember to vary the `answer` position across your cases. The game
shuffles choices at play time, but a balanced dataset keeps the data
honest for everyone reusing it, and the test suite checks the spread.

## The quality bar

A scenario is ready when all of these are true:

- **Original.** Written by you, not copied or lightly reworded from a
  book, article, video, or another quiz. Real-life inspiration is fine;
  real people's private details are not.
- **Concrete.** A specific scene with specific details beats an abstract
  description. Names, prices, and messages make cases memorable.
- **One clear tactic.** A knowledgeable player should be able to defend
  the correct answer, and each wrong answer should be plausible but
  clearly less right. Avoid trick questions about the question itself.
  Make wrong answers about as detailed as the correct one: if the
  correct answer is always the longest option, players learn to pick
  the longest option instead of spotting the tactic.
- **Fair difficulty.** `easy` cases name a famous tactic in an obvious
  scene. `hard` cases hide the tactic inside a realistic, ambiguous
  situation. If everyone gets it right, it is not hard.
- **Defensive framing.** The explanation teaches recognition and the
  defense teaches self-protection. Never write instructions that help
  someone manipulate, scam, or control another person.
- **Careful with relationships.** Describe patterns (denial, isolation,
  guilt) for awareness. Do not diagnose, do not mock, and do not present
  one argument as proof of abuse.
- **Plain English.** Short sentences, no jargon without explanation, and
  plain ASCII punctuation (straight quotes, hyphens instead of dashes)
  so the dataset stays easy to reuse everywhere.

## Code contributions

- Keep the zero-dependency rule: no frameworks, no build step, no web
  fonts, no trackers. The site must keep working as plain static files.
- Game logic belongs in `js/engine.js` (pure, testable, no DOM). UI code
  belongs in `js/app.js` and `js/guide.js`.
- Insert all data with `textContent`, never `innerHTML`, so contributed
  scenarios can never inject markup.
- Add or update tests in `tests/` for any logic change, and run
  `node --test` before opening the pull request.
- Preserve accessibility: keyboard play, visible focus, aria-live
  feedback, sufficient contrast, and reduced-motion support.

## Pull request checklist

- [ ] Scenario or change follows the quality bar above.
- [ ] `node scripts/validate-dataset.mjs` passes.
- [ ] `node --test` passes.
- [ ] I played the affected pack locally and it reads well.
- [ ] No new dependencies, trackers, or external requests.
- [ ] English only, plain ASCII punctuation in text files.

## Code of conduct

Participation is covered by our [Code of Conduct](CODE_OF_CONDUCT.md).
Be kind; we are all here to get harder to fool.
