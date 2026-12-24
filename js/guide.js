// Spot the Trick - Field Guide page.
// Renders data/tactics.json with textContent only, plus a live search filter.

import { validateTactics } from "./engine.js";

let tactics = [];

function el(id) {
  return document.getElementById(id);
}

function text(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  return node;
}

function tacticCard(tactic) {
  const card = document.createElement("article");
  card.className = "guide-card";
  card.id = tactic.slug;
  card.append(
    text("h2", "", tactic.name),
    text("p", "one-liner", tactic.oneLiner),
    text("p", "", tactic.howItWorks),
    text("h3", "", "Warning signs"),
  );
  const list = document.createElement("ul");
  for (const sign of tactic.signs) {
    list.append(text("li", "", sign));
  }
  card.append(list);
  const defense = document.createElement("p");
  defense.className = "defense-line";
  const label = document.createElement("strong");
  label.textContent = "Defense: ";
  defense.append(label, document.createTextNode(tactic.defense));
  card.append(defense, text("p", "example", "Example: " + tactic.example));
  return card;
}

function render(filter) {
  const query = filter.trim().toLowerCase();
  const matches = tactics.filter((tactic) => {
    if (!query) return true;
    const haystack = [
      tactic.name, tactic.oneLiner, tactic.howItWorks,
      tactic.defense, tactic.example, ...tactic.signs,
    ].join(" ").toLowerCase();
    return query.split(/\s+/).every((word) => haystack.includes(word));
  });
  const list = el("guide-list");
  list.replaceChildren(...matches.map(tacticCard));
  el("guide-count").textContent = query
    ? matches.length + " of " + tactics.length + " tactics match your search."
    : tactics.length + " tactics. Bookmark this page and come back whenever something feels off.";
}

el("guide-search").addEventListener("input", (event) => render(event.target.value));

async function init() {
  try {
    const response = await fetch("data/tactics.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    tactics = await response.json();
    if (validateTactics(tactics).length > 0 || tactics.length === 0) {
      throw new Error("invalid tactics data");
    }
    render("");
    // Cards render after the fetch, so the browser's own anchor jump
    // for links such as field-guide.html#decoy-effect already missed.
    if (window.location.hash) {
      const target = document.getElementById(
        decodeURIComponent(window.location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
  } catch {
    el("screen-error").hidden = false;
  }
}

init();
