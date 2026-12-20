const repo = document.querySelector('meta[name="figo-repo"]').content;
for (const link of document.querySelectorAll("a.repo")) link.href = repo;

import { initCandidates } from "./candidates.js?v=demo2";
import { initGallery } from "./gallery.js?v=gallery4";
import { initCompare } from "./compare.js?v=compare1";
import { initLibrary } from "./library.js?v=demo2";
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
screen("compare", json("data/compare.json").then((d) => initCompare(document.querySelector("#compare"), d)));
screen("run", json("data/session.json").then((d) =>
  initSession(document.querySelector("#run"), d, ["c1", "c2", "c3"].map((n) => `img/session/${n}-thumb.webp`)),
));
initPrompt(document.querySelector("#hero .prompt"));
screen("edit", json("data/edit.json").then((d) => initEdit(document.querySelector("#edit"), d)));
screen("poster", json("data/poster.json").then((d) => initPoster(document.querySelector("#poster"), d)));
// Give playback the first chance at the connection. Scrolling to the library
// or SVG inspector always starts that section, even while the demo plays.
const video = document.querySelector("#demo video");
const rebuild = document.querySelector("#rebuild");
const library = document.querySelector("#library");
const pending = new Map([
  [rebuild, () => screen("rebuild", json("data/rebuild/index.json").then((d) => initRebuild(rebuild, d)))],
  [library, () => screen("library", Promise.all([
    json("data/library.json"),
    json("data/posters.json").catch(() => null),
  ]).then(([figures, posters]) => initLibrary(library, posters ? { figures, posters } : { figures })))],
]);

function prepare(section) {
  const load = pending.get(section);
  if (!load) return;
  pending.delete(section);
  approach.unobserve(section);
  return load();
}
const approach = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) prepare(entry.target);
}, { rootMargin: "800px" });
for (const section of pending.keys()) approach.observe(section);

async function prefetch() {
  if (!video.paused) return;
  await prepare(library);
  if (video.paused) prepare(rebuild);
}
window.addEventListener("load", () => setTimeout(prefetch, 650));
video.addEventListener("ended", prefetch);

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
