// Screen 2: the run's candidates. Everything shown is read from run.json.

export function initCandidates(root, run) {
  const main = root.querySelector("img.main");
  const note = root.querySelector(".ocr");
  const list = root.querySelector(".candidates");
  root.querySelector(".model").textContent = `Drawn by ${run.model}. Figo screens the candidates; you pick.`;
  const buttons = [];

  const select = (candidate) => {
    main.srcset = candidate.name === "c3"
      ? "img/showcase/preview.webp 1100w, img/showcase/c3.jpg 1600w" : "";
    main.sizes = "(max-width: 740px) 88vw, 1180px";
    main.src = `img/showcase/${candidate.image}`;
    main.alt = `Candidate ${candidate.name} for ${run.short}`;
    note.textContent = `${candidate.labels_found} of ${candidate.labels} labels found by OCR`;
    for (const [button, other] of buttons) {
      button.setAttribute("aria-pressed", String(other === candidate));
    }
  };

  for (const candidate of run.candidates) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.candidate = candidate.name;
    const tag = candidate.chosen ? "picked" : candidate.recommended ? "recommended" : "";
    button.innerHTML =
      `<img src="img/showcase/${candidate.name}-thumb.webp" alt="" loading="lazy">` +
      `<span>${candidate.name}${tag ? ` · <b>${tag}</b>` : ""}</span>`;
    button.addEventListener("click", () => select(candidate));
    list.append(button);
    buttons.push([button, candidate]);
  }
  select(run.candidates.find((c) => c.chosen) ?? run.candidates[0]);
}
