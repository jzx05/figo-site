// The human-vs-AI screen: one paper's published method figure (Human) beside
// the blueprint Figo drew for it (AI), from data/compare.json.

const FIRST = 4;

export function initCompare(root, data) {
  const items = data.items;
  const grid = root.querySelector(".compare-grid");
  const viewer = root.querySelector("dialog");
  const humanImg = viewer.querySelector("img.human");
  const aiImg = viewer.querySelector("img.ai");

  root.querySelector("h2").textContent = `${items.length} papers, human and AI side by side.`;
  root.querySelector(".compare-lede span").textContent =
    `Each pair sets a paper's published method figure (Human) beside the blueprint Figo drew ` +
    `from its method section and figure caption (AI, ${data.model.join(", ")}). ` +
    `Bench: ${data.bench} — academic method-figure text-to-image samples, each with a ` +
    `human-drawn target; this run covers 53 of them, and ${items.length} pairs are shown here.`;

  const cards = items.map((item, index) => {
    const card = document.createElement("article");
    card.className = "c-card";
    card.dataset.id = item.id;

    const head = document.createElement("header");
    head.className = "c-head";
    const title = document.createElement("h3");
    title.textContent = item.title;
    const caption = document.createElement("p");
    caption.className = "c-caption";
    caption.textContent = item.caption;
    head.append(title, caption);

    const open = document.createElement("button");
    open.type = "button";
    open.className = "c-open";
    open.setAttribute("aria-label", `${item.title}: human and AI side by side`);
    for (const [key, label] of [["human", "Human"], ["ai", "AI"]]) {
      const fig = document.createElement("figure");
      fig.className = `c-side c-${key}`;
      const tag = document.createElement("span");
      tag.className = "c-tag";
      tag.textContent = label;
      const img = new Image();
      img.src = item[key].thumb;
      [img.width, img.height] = item[key].thumb_size;
      img.loading = "lazy";
      img.alt = `${label} figure for ${item.title}`;
      const note = document.createElement("figcaption");
      note.textContent = key === "human" ? "Published figure" : `Figo blueprint · ${item.candidate}`;
      fig.append(tag, img, note);
      open.append(fig);
    }
    open.addEventListener("click", () => openViewer(index));
    card.append(head, open);
    grid.append(card);
    return card;
  });

  let openAll = false;
  const more = root.querySelector("button.more");
  more.addEventListener("click", () => {
    openAll = true;
    refresh();
  });
  function refresh() {
    cards.forEach((card, index) => {
      card.hidden = !openAll && index >= FIRST;
    });
    more.hidden = openAll || items.length <= FIRST;
    more.textContent = `Show all ${items.length}`;
  }
  refresh();

  // ---- the viewer: steps through the comparisons the screen shows ----
  let at = 0;
  const visible = () => items.map((_, i) => i).filter((i) => !cards[i].hidden);
  function openViewer(index) {
    at = index;
    paint();
    if (!viewer.open) viewer.showModal();
  }
  function paint() {
    const item = items[at];
    humanImg.src = item.human.image;
    [humanImg.width, humanImg.height] = item.human.size;
    humanImg.alt = `Published human figure for ${item.title}`;
    aiImg.src = item.ai.image;
    [aiImg.width, aiImg.height] = item.ai.size;
    aiImg.alt = `AI figure Figo drew for ${item.title}`;
    viewer.querySelector("h3").textContent = item.title;
    viewer.setAttribute("aria-label", item.title);
    viewer.querySelector(".d-caption").textContent = item.caption;
    viewer.querySelector(".d-meta").textContent =
      `Human: the paper's published figure · AI: Figo blueprint, candidate ${item.candidate} · ` +
      data.model.join(", ");
    const list = visible();
    viewer.querySelector(".g-pos").textContent = `${list.indexOf(at) + 1} / ${list.length}`;
  }
  function step(by) {
    const list = visible();
    at = list[(list.indexOf(at) + by + list.length) % list.length];
    paint();
  }
  viewer.querySelector(".prev").addEventListener("click", () => step(-1));
  viewer.querySelector(".next").addEventListener("click", () => step(1));
  viewer.querySelector(".d-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
  });
  viewer.addEventListener("close", () => {
    humanImg.removeAttribute("src");
    aiImg.removeAttribute("src");
    cards[at].querySelector(".c-open").focus();
  });
}
