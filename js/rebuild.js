// The rebuild screen: a real reconstruction inlined as SVG. Every part the gate's scene
// names can be clicked (or focused and chosen with Enter) to show its markup and record.

const MAX_MARKUP = 1600; // characters of a part's markup shown in the panel
const PREVIEW_MARGIN = 0.18; // the close-up shows this much of the part's size around it

// The part's own markup, as the rebuilt figure has it: the page's additions removed.
function cleanMarkup(el) {
  const copy = el.cloneNode(true);
  for (const node of [copy, ...copy.querySelectorAll("*")]) {
    node.classList?.remove("part", "selected");
    if (node.getAttribute?.("class") === "") node.removeAttribute("class");
    node.removeAttribute?.("tabindex");
    node.removeAttribute?.("aria-label");
  }
  return copy.outerHTML.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, "");
}

// Markup split into spans for colour: tags, attribute names, values, text. The input is the
// browser's own serialisation of SVG, so a small tokenizer is enough; nothing is evaluated.
function highlight(markup) {
  const out = document.createDocumentFragment();
  const span = (cls, text) => {
    const s = document.createElement("span");
    s.className = cls;
    s.textContent = text;
    return s;
  };
  // First split into tags and the text between them, then split each tag into its name
  // and attributes; a value is always double-quoted in the browser's serialisation.
  for (const [chunk] of markup.matchAll(/<[^>]*>|[^<]+/g)) {
    if (!chunk.startsWith("<")) {
      out.append(span("t-text", chunk));
      continue;
    }
    const head = /^<(\/?)([\w:-]+)/.exec(chunk);
    out.append(span("t-punct", `<${head[1]}`), span("t-tag", head[2]));
    const tail = chunk.slice(head[0].length, -1);
    let rest = tail;
    for (const m of tail.matchAll(/(\s+)([\w:-]+)(="[^"]*")?/g)) {
      out.append(document.createTextNode(m[1]), span("t-attr", m[2]));
      if (m[3]) out.append(span("t-punct", "="), span("t-val", m[3].slice(1)));
      rest = rest.replace(m[0], "");
    }
    out.append(span("t-punct", `${rest.trim()}>`));
  }
  return out;
}

// A close-up of the part: the whole figure again, its viewBox narrowed to the part's box.
function preview(svg, bbox) {
  const [x, y, w, h] = bbox;
  const m = Math.max(w, h) * PREVIEW_MARGIN + 6;
  const copy = svg.cloneNode(true);
  copy.removeAttribute("role");
  copy.removeAttribute("aria-label");
  // Ids must stay unique on the page, so the copy drops them (references inside it are
  // only to markers and gradients, which still resolve against the original's ids).
  for (const el of copy.querySelectorAll(".part")) el.classList.remove("part", "selected");
  for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
  copy.setAttribute("viewBox", `${x - m} ${y - m} ${w + 2 * m} ${h + 2 * m}`);
  copy.setAttribute("preserveAspectRatio", "xMidYMid meet");
  return copy;
}

export function showRebuild(root, svgText, data) {
  const stage = root.querySelector(".svg-stage");
  stage.innerHTML = svgText;
  const svg = stage.querySelector(":scope > svg"); // formulas nest their own svg inside
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "The rebuilt figure; choose a part to inspect it");

  const panel = root.querySelector(".panel");
  const byId = new Map(data.parts.map((p) => [p.id, p]));
  let selected = null;

  const copyButton = panel.querySelector("button.copy");
  let markupText = "";
  copyButton.onclick = async () => {
    await navigator.clipboard.writeText(markupText);
    copyButton.textContent = "Copied";
    setTimeout(() => (copyButton.textContent = "Copy"), 1400);
  };

  function select(el) {
    selected?.classList.remove("selected");
    selected = el;
    el.classList.add("selected");
    const part = byId.get(el.id);
    panel.querySelector(".part-id").textContent = part.id;
    const role = panel.querySelector(".part-role");
    role.textContent = part.role;
    role.dataset.role = part.role;
    panel.querySelector(".part-text").textContent = part.texts.join(" · ") || "—";
    const [x, y, w, h] = part.bbox.map((n) => Math.round(n));
    panel.querySelector(".part-size").textContent = `${w} × ${h}`;
    panel.querySelector(".part-pos").textContent = `${x}, ${y}`;
    panel.querySelector(".preview").replaceChildren(preview(svg, part.bbox));
    markupText = cleanMarkup(el);
    const shown = markupText.length > MAX_MARKUP ? `${markupText.slice(0, MAX_MARKUP)}…` : markupText;
    panel.querySelector("pre").replaceChildren(highlight(shown));
    copyButton.textContent = "Copy";
    panel.hidden = false;
  }

  // Only the parts the scene names are selectable. A "layer-*" group is a stacking layer
  // (the text layer holds every label above the shapes), not a part a reader means.
  const parts = new Map();
  for (const part of data.parts) {
    if (part.id.startsWith("layer-")) continue;
    const el = svg.querySelector(`[id="${CSS.escape(part.id)}"]`);
    if (!el) continue;
    el.classList.add("part");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", `${part.role} ${part.id}`);
    parts.set(part.id, el);
  }
  // The part under the pointer: a label drawn in the text layer names its owner (ph-owner),
  // so clicking a node's label selects the node; otherwise the innermost named part.
  function partAt(target) {
    const owned = target.closest("[ph-owner]");
    if (owned && parts.has(owned.getAttribute("ph-owner"))) return parts.get(owned.getAttribute("ph-owner"));
    return target.closest(".part");
  }
  svg.addEventListener("click", (event) => {
    const el = partAt(event.target);
    if (el) select(el);
  });
  svg.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const el = event.target.closest(".part");
    if (!el) return;
    event.preventDefault();
    select(el);
  });

  // Open with the first node chosen, so the panel shows what a part looks like.
  const first = data.parts.find((p) => p.role === "node" && parts.has(p.id));
  if (first) select(parts.get(first.id));

  const original = root.querySelector("img.original");
  original.src = data.original.src;
  [original.width, original.height] = data.original.size;
  root.querySelector(".source i").textContent = data.title;

  const v = data.verdict;
  root.querySelector(".verdict").textContent =
    `Gate ${v.passed ? "passed" : "failed"} at revision ${v.revision} · ${v.errors} errors · ` +
    `${v.warnings} warnings · ${data.parts.length} parts`;
}

// The examples: one button each, from data/rebuild/index.json; each loads when chosen.
export async function initRebuild(root, index) {
  const bar = root.querySelector(".examples");
  const buttons = index.map((entry, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.example = entry.slug;
    button.textContent = `Demo ${i + 1}`;
    button.title = entry.title;
    button.addEventListener("click", () => choose(entry.slug));
    bar.append(button);
    return button;
  });
  let current = null;
  async function choose(slug) {
    current = slug;
    const [svgText, data] = await Promise.all([
      fetch(`img/rebuild/${slug}/figure.svg`).then((r) => r.text()),
      fetch(`data/rebuild/${slug}.json`).then((r) => r.json()),
    ]);
    if (current !== slug) return; // a later choice won
    showRebuild(root, svgText, data);
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.example === slug));
  }
  await choose(index[0].slug);
}
