import { test } from "node:test";
import assert from "node:assert/strict";
import { filterItems, facetCounts, filterBy, countBy } from "../../js/search.js";

const item = (over) => ({
  id: "x", title: "", subtitle: "", caption: "", analysis: "",
  topics: ["vision_perception"], structure: "stage_panels", ...over,
});
const A = item({ id: "a", title: "Latent diffusion for video" });
const B = item({ id: "b", title: "Planning agents", analysis: "A diffusion head decodes." });
const C = item({ id: "c", title: "Graph reasoning", caption: "Diffusion over graphs.", topics: ["agent_reasoning"], structure: "comparison" });
const ids = (xs) => xs.map((x) => x.id);

test("a term in the title ranks above one only in the analysis", () => {
  assert.deepEqual(ids(filterItems([B, C, A], "diffusion", [], [])), ["a", "c", "b"]);
});

test("matching ignores case in the query and in the text", () => {
  assert.deepEqual(ids(filterItems([A], "DiFFusion", [], [])), ["a"]);
  assert.deepEqual(ids(filterItems([item({ id: "u", title: "DIFFUSION" })], "diffusion", [], [])), ["u"]);
});

test("characters that mean something in a pattern match as plain text", () => {
  for (const q of ["(", "[", "$", "\\", ".*"]) {
    assert.deepEqual(filterItems([A, B, C], q, [], []), []);
  }
  const m = item({ id: "m", title: "Cost (budget) $x$" });
  assert.deepEqual(ids(filterItems([m], "(budget)", [], [])), ["m"]);
});

test("every term of the query must occur", () => {
  assert.deepEqual(ids(filterItems([A, B, C], "diffusion graphs", [], [])), ["c"]);
  assert.deepEqual(filterItems([A], "diffusion zebra", [], []), []);
});

test("selected topics combine with OR, and with structures with AND", () => {
  const all = [A, B, C];
  assert.deepEqual(ids(filterItems(all, "", ["agent_reasoning", "vision_perception"], [])), ["a", "b", "c"]);
  assert.deepEqual(ids(filterItems(all, "", ["agent_reasoning"], [])), ["c"]);
  assert.deepEqual(ids(filterItems(all, "", ["vision_perception"], ["comparison"])), []);
  assert.deepEqual(ids(filterItems(all, "", [], ["comparison", "stage_panels"])), ["a", "b", "c"]);
});

test("an empty query with no facets returns every item in input order", () => {
  assert.deepEqual(ids(filterItems([C, A, B], "  ", [], [])), ["c", "a", "b"]);
});

test("non-ASCII text matches", () => {
  const e = item({ id: "e", title: "Réseaux de neurones" });
  assert.deepEqual(ids(filterItems([e], "réseaux", [], [])), ["e"]);
  assert.deepEqual(ids(filterItems([e], "RÉSEAUX", [], [])), ["e"]);
});

test("facet counts follow the query, not the other facets", () => {
  const counts = facetCounts([A, B, C], "diffusion");
  assert.deepEqual(counts.topics, { vision_perception: 2, agent_reasoning: 1 });
  assert.deepEqual(counts.structures, { stage_panels: 2, comparison: 1 });
});

test("any facet can filter: each one ORs its values, facets AND together", () => {
  const P = item({ id: "p", title: "Poster one", venue: "ICLR 2026", orientation: "landscape" });
  const Q = item({ id: "q", title: "Poster two", venue: "ICML 2026", orientation: "portrait" });
  const R = item({ id: "r", title: "Poster three", venue: "ICML 2026", orientation: "landscape" });
  const all = [P, Q, R];
  assert.deepEqual(ids(filterBy(all, "", { venue: ["ICML 2026"] })), ["q", "r"]);
  assert.deepEqual(ids(filterBy(all, "", { venue: ["ICML 2026"], orientation: ["portrait"] })), ["q"]);
  assert.deepEqual(ids(filterBy(all, "", { venue: ["ICLR 2026", "ICML 2026"] })), ["p", "q", "r"]);
  assert.deepEqual(ids(filterBy(all, "three", {})), ["r"]);
});

test("facet counts can be taken for any field", () => {
  const P = item({ id: "p", venue: "ICLR 2026" });
  const Q = item({ id: "q", venue: "ICML 2026" });
  assert.deepEqual(countBy([P, Q, Q], "", ["venue"]).venue, { "ICLR 2026": 1, "ICML 2026": 2 });
});
