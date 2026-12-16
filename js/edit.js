// The edit screen: one kept edit round, before and after under a slider, with the request
// in the user's own words and each planned change marked where it was made.

export function initEdit(root, data) {
  const [w, h] = data.size; // the original image's pixels, which the regions are in
  const before = root.querySelector("img.before");
  const after = root.querySelector("img.after");
  before.src = data.before;
  after.src = data.after;
  for (const img of [before, after]) {
    img.width = 1600;
    img.height = Math.round((1600 * h) / w);
  }

  const marks = root.querySelector(".marks");
  marks.replaceChildren(
    ...data.changes.map((c) => {
      const [x, y, cw, ch] = c.region;
      const mark = document.createElement("div");
      mark.className = "mark";
      mark.title = c.target;
      Object.assign(mark.style, {
        left: `${(x / w) * 100}%`,
        top: `${(y / h) * 100}%`,
        width: `${(cw / w) * 100}%`,
        height: `${(ch / h) * 100}%`,
      });
      mark.innerHTML = "<span></span>";
      mark.firstChild.textContent = c.id;
      return mark;
    }),
  );

  // The slider sets how much of the after image shows, from the left.
  const range = root.querySelector("input[type=range]");
  const wrap = root.querySelector(".after-wrap");
  const handle = root.querySelector(".handle");
  const apply = () => {
    const v = Number(range.value);
    wrap.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
    handle.style.left = `${v}%`;
  };
  range.addEventListener("input", apply);
  apply();

  root.querySelector(".request").textContent = data.request;
  root.querySelector(".summary").textContent = data.summary;
  root.querySelector(".run").textContent =
    `${data.changes.length} regions · ${data.model} · kept after ${data.rounds} rounds`;
  root.querySelector(".changes").replaceChildren(
    ...data.changes.map((c) => {
      const li = document.createElement("li");
      li.innerHTML = "<b></b><span></span>";
      li.querySelector("b").textContent = c.id;
      li.querySelector("span").textContent = c.target;
      return li;
    }),
  );
}
