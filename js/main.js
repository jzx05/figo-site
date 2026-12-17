const repo = document.querySelector('meta[name="figo-repo"]').content;
for (const link of document.querySelectorAll("a.repo")) link.href = repo;

// Keep native controls if JavaScript is unavailable or playback is blocked.
const video = document.querySelector("#demo video");
const play = document.querySelector("#demo .demo-play");
video.controls = false;
play.hidden = false;
play.addEventListener("click", () => {
  play.hidden = true;
  video.controls = true;
  video.focus({ preventScroll: true });
  video.play().catch(() => { /* Native controls remain available for another attempt. */ });
});

import { initCandidates } from "./candidates.js";
import { initGallery } from "./gallery.js";
import { initLibrary } from "./library.js";
import { initRebuild } from "./rebuild.js";
import { initPoster } from "./poster.js";
import { initEdit } from "./edit.js";
import { initSession } from "./session.js";
import { initPrompt } from "./prompt.js";

// Each screen loads its own data and starts on its own: a file that fails to load leaves
// only its screen empty (and says so in the console), never the rest of the page.
const json = (url) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
    return r.json();
  });
const screen = (name, work) => work.catch((error) => console.warn(`${name} screen not shown:`, error.message));

screen("paper", json("data/run.json").then((run) => {
  const credit = document.querySelector("#hero .credit");
  credit.innerHTML = `<a href="${run.url}">${run.short}</a>, ${run.venue} · © its authors`;
  credit.title = run.title;
  initCandidates(document.querySelector("#paper"), run);
}));
screen("gallery", json("data/gallery.json").then((d) => initGallery(document.querySelector("#gallery"), d)));
screen("run", json("data/session.json").then((d) =>
  initSession(document.querySelector("#run"), d, ["c1", "c2", "c3"].map((n) => `img/session/${n}.jpg`)),
));
initPrompt(document.querySelector("#hero .prompt"));
screen("edit", json("data/edit.json").then((d) => initEdit(document.querySelector("#edit"), d)));
screen("poster", json("data/poster.json").then((d) => initPoster(document.querySelector("#poster"), d)));
screen("rebuild", json("data/rebuild/index.json").then((d) => initRebuild(document.querySelector("#rebuild"), d)));
// The posters are optional: without them the library shows the method figures alone.
screen("library", Promise.all([
  json("data/library.json"),
  json("data/posters.json").catch(() => null),
]).then(([figures, posters]) =>
  initLibrary(document.querySelector("#library"), posters ? { figures, posters } : { figures }),
));

// ---- the top bar: light over the content, a progress bar, the section in view ----
const nav = document.querySelector("header.nav");
const progress = document.querySelector("#progress");
const links = [...nav.querySelectorAll("nav a")];
const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
  nav.classList.toggle("light", scrollY > hero.offsetHeight - 70);
  const mark = innerHeight * 0.35;
  let current = null;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= mark) current = links[i]; });
  links.forEach((a) => a.toggleAttribute("aria-current", a === current));
  if (current) current.setAttribute("aria-current", "true");
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
// The page grows as the library loads more cards; keep the bar in step with its height.
new ResizeObserver(onScroll).observe(document.body);
onScroll();
