// Library search and facets. Plain substring matching on lowercased text; a query is
// never turned into a pattern, so "(" or "$" are just characters.

const norm = (s) => (s ?? "").toLowerCase();

// Lower rank is a better match: title 0, subtitle or caption 1, analysis 2, none -1.
function rank(item, term) {
  if (norm(item.title).includes(term)) return 0;
  if (norm(item.subtitle).includes(term) || norm(item.caption).includes(term)) return 1;
  if (norm(item.analysis).includes(term)) return 2;
  return -1;
}

function queryRank(item, terms) {
  let best = 3;
  for (const term of terms) {
    const r = rank(item, term);
    if (r < 0) return -1;
    best = Math.min(best, r);
  }
  return best;
}

const terms = (query) => norm(query).split(/\s+/).filter(Boolean);



// Any set of facets: `selected` maps a field to the values chosen in it. A field holds one
// value or a list (topics); an item passes a field when it has any chosen value, and
// passes when it passes every field with a choice.
export function filterBy(items, query, selected) {
  const ts = terms(query);
  const fields = Object.entries(selected).filter(([, values]) => values.length);
  const kept = [];
  items.forEach((item, index) => {
    for (const [field, values] of fields) {
      if (![].concat(item[field]).some((v) => values.includes(v))) return;
    }
    const r = ts.length ? queryRank(item, ts) : 0;
    if (r >= 0) kept.push({ item, r, index });
  });
  kept.sort((a, b) => a.r - b.r || a.index - b.index);
  return kept.map((k) => k.item);
}

// For the query only: per field, how many items have each value.
export function countBy(items, query, fields) {
  const ts = terms(query);
  const counts = Object.fromEntries(fields.map((f) => [f, {}]));
  for (const item of items) {
    if (ts.length && queryRank(item, ts) < 0) continue;
    for (const f of fields) for (const v of [].concat(item[f])) counts[f][v] = (counts[f][v] ?? 0) + 1;
  }
  return counts;
}

// The two older entry points are the topic/structure case of the general one.
export const filterItems = (items, query, topics, structures) => filterBy(items, query, { topics, structure: structures });
export function facetCounts(items, query) {
  const c = countBy(items, query, ["topics", "structure"]);
  return { topics: c.topics, structures: c.structure };
}
