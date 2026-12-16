// The hero's prompt: a Grok-style box that shows what Figo takes. A chip types its example
// when clicked (never on its own), and Draw takes the reader to the real run.

const TYPE_MS = 28;

export function initPrompt(form) {
  const typed = form.querySelector(".typed");
  let timer = null;
  const type = (text) => {
    clearInterval(timer);
    const full = `/figo-paper ${text}`;
    let i = 0;
    typed.textContent = "";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      typed.textContent = full;
      return;
    }
    timer = setInterval(() => {
      typed.textContent = full.slice(0, ++i);
      if (i >= full.length) clearInterval(timer);
    }, TYPE_MS);
  };
  for (const chip of form.querySelectorAll(".chips button")) {
    chip.addEventListener("click", () => {
      for (const c of form.querySelectorAll(".chips button")) c.setAttribute("aria-pressed", String(c === chip));
      type(chip.dataset.ask);
    });
  }
  typed.textContent = "/figo-paper 2509.17186";
  form.querySelector("button.go").addEventListener("click", () => {
    document.querySelector("#run").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}
