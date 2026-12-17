// The library screen: a searchable, filterable grid of method figures, and a dialog
// that loads the large image only when a card is opened.
import { filterBy, countBy } from "./search.js";

const CHUNK = 60;
const columnCount = () => (matchMedia("(max-width: 899px)").matches ? 2 : 5);

const label = (key) => key.replaceAll("_", " ");

function textOf(item) {
  return [item.title, item.subtitle, item.caption, item.analysis].join(" ");
}

function makeCard(item, rank) {
  const card = document.createElement("a");
  card.className = "card";
  card.href = item.large;
  card.dataset.id = item.id;
  card.dataset.rank = String(rank);
  card.dataset.text = textOf(item);
  const img = document.createElement("img");
  img.loading = "lazy";
  img.width = item.w;
  img.height = item.h;
  img.src = item.thumb;
  img.alt = "";
  const title = Object.assign(document.createElement("span"), { className: "title", textContent: item.title });
  const subtitle = Object.assign(document.createElement("span"), { className: "subtitle", textContent: item.subtitle });
  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = item.venue
    ? [item.venue, label(item.structure), item.orientation].join(" · ")
    : [label(item.structure), label(item.topics[0]), item.source].join(" · ");
  card.append(img, title, subtitle, meta);
  return card;
}

// The collections the library shows, each with the facets it is filtered by.
const COLLECTIONS = {
  figures: { label: "Method figures", facets: [["topics", "Topic"], ["structure", "Structure"]] },
  posters: { label: "Posters", facets: [["venue", "Venue"], ["orientation", "Orientation"], ["structure", "Layout"]] },
};
const SUGGESTIONS = {
  figures: ["diffusion", "agent", "three stages", "graph", "retrieval"],
  posters: ["reasoning", "diffusion", "robustness", "benchmark", "graph"],
};
const DATA_ATTR = { topics: "topic", structure: "structure", venue: "venue", orientation: "orientation" };

export function initLibrary(root, collections) {
  const search = root.querySelector("input[type=search]");
  const countEl = root.querySelector("#library-count");
  const grid = root.querySelector(".grid");
  const sentinel = root.querySelector(".sentinel");
  const empty = root.querySelector(".empty");
  const facetsEl = root.querySelector(".facets");
  const dialog = root.querySelector("dialog");
  const tablist = root.querySelector("[role=tablist]");
  const suggestions = root.querySelector(".suggestions");

  let name = "figures";
  let data = collections[name];
  let byId = new Map();
  let selected = {};
  let facetButtons = [];

  // ---- tabs ----
  const tabs = Object.entries(COLLECTIONS).filter(([key]) => collections[key]).map(([key, spec]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "tab");
    button.dataset.collection = key;
    button.innerHTML = "<span></span><b></b>";
    button.querySelector("span").textContent = spec.label;
    button.querySelector("b").textContent = collections[key].count;
    button.addEventListener("click", () => choose(key));
    tablist.append(button);
    return button;
  });
  // Arrow keys move between tabs (the WAI-ARIA tabs pattern, with automatic activation).
  tablist.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const i = tabs.findIndex((t) => t.dataset.collection === name);
    const next = tabs[(i + step + tabs.length) % tabs.length];
    choose(next.dataset.collection);
    next.focus();
  });

  function choose(key) {
    name = key;
    data = collections[key];
    byId = new Map(data.items.map((i) => [i.id, i]));
    for (const t of tabs) {
      const on = t.dataset.collection === key;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    }
    if (nearby) loadText();
    buildFacets();
    buildSuggestions();
    update();
  }

  // ---- facets: rebuilt for each collection, every choice cleared ----
  function buildFacets() {
    selected = {};
    facetButtons = [];
    const rows = [];
    for (const [field, title] of COLLECTIONS[name].facets) {
      selected[field] = [];
      const name_ = Object.assign(document.createElement("span"), { className: "facet-name", textContent: title });
      rows.push(name_);
      const values = [...new Set(data.items.flatMap((i) => [].concat(i[field])))].sort();
      for (const value of values) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset[DATA_ATTR[field]] = value;
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          const list = selected[field];
          const at = list.indexOf(value);
          at >= 0 ? list.splice(at, 1) : list.push(value);
          button.setAttribute("aria-pressed", String(at < 0));
          update();
        });
        rows.push(button);
        facetButtons.push({ button, field, value });
      }
    }
    facetsEl.replaceChildren(...rows);
  }

  function buildSuggestions() {
    suggestions.replaceChildren(
      ...SUGGESTIONS[name].map((word) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = word;
        b.addEventListener("click", () => {
          search.value = word;
          update();
        });
        return b;
      }),
    );
  }

  let shown = [];
  let next = 0;
  // The grid grows with the page; the next chunk loads as its end comes near the viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) appendChunk();
    },
    { rootMargin: "600px" },
  );

  let columns = [];
  function layout() {
    const n = columnCount();
    if (columns.length === n) return false;
    columns = Array.from({ length: n }, () => Object.assign(document.createElement("div"), { className: "col" }));
    grid.replaceChildren(...columns);
    heights = columns.map(() => 0);
    return true;
  }

  // Deal a card to the column that is currently shortest, so rank reads left to right.
  // Heights are estimated from the thumbnail's aspect ratio plus a fixed text block, never
  // measured: images have not loaded yet, and a measurement would deal every card to column 0.
  let heights = [];
  const TEXT_BLOCK = 4.2; // a card's text, in units of the column width
  function place(card, item) {
    let shortest = 0;
    for (let i = 1; i < heights.length; i += 1) if (heights[i] < heights[shortest]) shortest = i;
    columns[shortest].append(card);
    heights[shortest] += item.h / item.w + TEXT_BLOCK / 4;
  }

  function appendChunk() {
    shown.slice(next, next + CHUNK).forEach((item, k) => place(makeCard(item, next + k), item));
    next += CHUNK;
    observer.unobserve(sentinel);
    if (next < shown.length) observer.observe(sentinel); // fires again if still in view
  }

  function update() {
    shown = filterBy(data.items, search.value, selected);
    countEl.textContent = `${shown.length} of ${data.count}`;
    empty.hidden = shown.length > 0;
    columns = [];
    layout();
    next = 0;
    appendChunk();
    const fields = COLLECTIONS[name].facets.map(([f]) => f);
    const counts = countBy(data.items, search.value, fields);
    for (const { button, field, value } of facetButtons) {
      button.textContent = `${label(value)} ${counts[field][value] ?? 0}`;
    }
  }

  let opener = null;
  grid.addEventListener("click", (event) => {
    const card = event.target.closest("a.card");
    // A modified click (new tab, new window) is the browser's: the card's href is the large image.
    if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    opener = card;
    openDialog(byId.get(card.dataset.id));
  });

  let openItem = null;
  function fillText(item) {
    dialog.querySelector(".d-caption").textContent = item.caption || item.subtitle;
    dialog.querySelector(".d-analysis").textContent = item.analysis || "";
  }

  function openDialog(item) {
    openItem = item;
    dialog.querySelector("img").src = item.large; // the only place a large image is requested
    dialog.querySelector("img").alt = item.title;
    dialog.querySelector("h3").textContent = item.title;
    dialog.setAttribute("aria-label", item.title);
    fillText(item);
    dialog.querySelector(".d-meta").textContent =
      [item.venue, label(item.structure), item.orientation, item.topics.map(label).join(", "), `source: ${item.source}`, item.license && `license: ${item.license}`]
        .filter(Boolean)
        .join(" · ");
    const link = dialog.querySelector("a.d-paper");
    link.hidden = !item.paperUrl;
    if (item.paperUrl) link.href = item.paperUrl;
    dialog.showModal();
  }
  dialog.querySelector("button.d-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close(); // a click on the backdrop
  });
  dialog.addEventListener("close", () => {
    dialog.querySelector("img").removeAttribute("src");
    opener?.focus();
  });

  // Defer the large search data until the reader approaches this collection.
  const requested = new Set();
  let nearby = false;
  function loadText() {
    const key = name;
    const collection = collections[key];
    if (!collection.text || requested.has(key)) return;
    requested.add(key);
    fetch(collection.text)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${collection.text}: HTTP ${r.status}`))))
      .then((text) => {
        for (const item of collection.items) Object.assign(item, text[item.id]);
        if (key === name && search.value.trim()) update();
        if (openItem && text[openItem.id]) fillText(openItem);
      })
      .catch((error) => {
        requested.delete(key);
        console.warn("library text not loaded:", error.message);
      });
  }

  const approach = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      nearby = true;
      approach.disconnect();
      loadText();
    }
  }, { rootMargin: "800px" });
  approach.observe(root);
  root.addEventListener("focusin", loadText);
  search.addEventListener("input", update);
  matchMedia("(max-width: 899px)").addEventListener("change", update);
  choose("figures");
}
