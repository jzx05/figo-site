// The poster screen: one real poster Figo made, with its template and run, from data/poster.json.

export function initPoster(root, data) {
  const img = root.querySelector("img.poster-img");
  img.src = data.image;
  [img.width, img.height] = data.size;
  img.alt = `A poster Figo made for ${data.title}`;

  root.querySelector(".poster-title").textContent = data.title;
  const facts = [
    ["Orientation", data.orientation],
    ["Layout", data.layout],
    ["Style", data.style],
    ["Theme", data.theme],
    ["Gate", `passed · ${data.rounds} fill rounds`],
    ["Time", `${data.minutes} min`],
  ];
  root.querySelector(".facts").replaceChildren(
    ...facts.map(([k, v]) => {
      const row = document.createElement("div");
      row.innerHTML = `<dt></dt><dd></dd>`;
      row.querySelector("dt").textContent = k;
      row.querySelector("dd").textContent = v;
      return row;
    }),
  );
  root.querySelector("a.pdf").href = data.pdf;
  root.querySelector(".source").textContent = `Paper by ${data.authors}.`;

  const zoom = root.querySelector("button.zoom");
  const viewer = root.querySelector("dialog");
  viewer.querySelector("img").alt = img.alt;
  zoom.addEventListener("click", () => {
    viewer.querySelector("img").src = data.image;
    viewer.showModal();
  });
  viewer.addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => zoom.focus());
}
