// The gallery screen: blueprints Figo drew for many papers, one kept per paper, from
// data/gallery.json. A topic filter, and a viewer that steps through what is shown.

const ALL = "All";
// The grid opens with a few rows; the rest wait behind one button, so the gallery
// does not push every later screen several screens down.
const FIRST = 9;

export function initGallery(root, data) {
  const items = data.items;
  const grid = root.querySelector(".gallery-grid");
  const filters = root.querySelector(".gallery-filters");
  const viewer = root.querySelector("dialog");
  const big = viewer.querySelector("img");
  const papers = new Set(items.map((i) => i.id)).size;

  root.querySelector("h2").textContent = `${papers} papers, one blueprint each.`;
  root.querySelector(".gallery-lede span").textContent =
    `Figo read only each paper's method section and figure caption (${data.bench}), ` +
    `drew four blueprints with ${data.model.join(", ")} — three after a reference from the ` +
    `library, one without — and we kept one.`;

  // ---- the cards ----
  const cards = items.map((item, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "g-card";
    card.dataset.id = item.id;
    card.dataset.topic = item.topic;
    const img = new Image();
    img.src = item.thumb;
    [img.width, img.height] = item.thumb_size;
    img.loading = "lazy";
    img.alt = `A blueprint Figo drew for ${item.title}`;
    const title = document.createElement("span");
    title.className = "g-title";
    title.textContent = item.title;
    const meta = document.createElement("span");
    meta.className = "g-meta";
    meta.textContent = `${item.topic} · ${item.aspect}`;
    card.append(img, title, meta);
    card.addEventListener("click", () => open(index));
    grid.append(card);
    return card;
  });

  // ---- the topic filter ----
  const counts = new Map([[ALL, items.length]]);
  for (const item of items) counts.set(item.topic, (counts.get(item.topic) ?? 0) + 1);
  let topic = ALL;
  const buttons = [...counts].map(([name, count]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.topic = name;
    button.innerHTML = `<span></span> <b>${count}</b>`;
    button.querySelector("span").textContent = name;
    button.addEventListener("click", () => {
      topic = name;
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
      refresh();
    });
    filters.append(button);
    return button;
  });
  buttons[0].setAttribute("aria-pressed", "true");
  buttons.slice(1).forEach((b) => b.setAttribute("aria-pressed", "false"));
  const shown = (i) => topic === ALL || items[i].topic === topic;

  let openAll = false;
  const more = root.querySelector("button.more");
  more.addEventListener("click", () => {
    openAll = true;
    refresh();
  });
  function refresh() {
    let rank = 0;
    cards.forEach((card, i) => {
      card.hidden = !shown(i) || (!openAll && rank >= FIRST);
      if (shown(i)) rank += 1;
    });
    more.hidden = openAll || rank <= FIRST;
    more.textContent = `Show all ${rank}`;
  }
  refresh();

  // ---- the viewer: steps through the cards the filter shows ----
  let at = 0;
  const visible = () => items.map((_, i) => i).filter((i) => !cards[i].hidden);
  function open(index) {
    at = index;
    paint();
    if (!viewer.open) viewer.showModal();
  }
  function paint() {
    const item = items[at];
    big.src = item.image; // the only place a large image is requested
    [big.width, big.height] = item.size;
    big.alt = `A blueprint Figo drew for ${item.title}`;
    viewer.querySelector("h3").textContent = item.title;
    viewer.setAttribute("aria-label", item.title);
    viewer.querySelector(".d-meta").textContent =
      `${item.topic} · ${item.aspect} · candidate ${item.candidate}, ` +
      `${item.reference ? "drawn after a library reference" : "drawn without a reference"} · ${item.model}`;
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
    if (event.target === viewer) viewer.close(); // a click on the backdrop
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
  });
  viewer.addEventListener("close", () => {
    big.removeAttribute("src");
    cards[at].focus();
  });
}
