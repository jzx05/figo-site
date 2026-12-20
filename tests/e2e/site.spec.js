import { test, expect } from "@playwright/test";

const IDS = ["hero", "run", "paper", "gallery", "compare", "edit", "rebuild", "poster", "how", "library", "access"];

test("every screen exists in order", async ({ page }) => {
  await page.goto("./");
  const ids = await page.$$eval("section.screen", (els) => els.map((e) => e.id));
  expect(ids).toEqual(IDS);
});

test("no request leaves the origin", async ({ page, baseURL }) => {
  const foreign = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(baseURL)) foreign.push(r.url());
  });
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  expect(foreign).toEqual([]);
});

// ---- human vs AI ----
const compareCards = (page) => page.locator("#compare .c-card");

test("the human vs AI screen opens with four pairs and shows all 23 on request", async ({ page }) => {
  await page.goto("./");
  await expect(compareCards(page)).toHaveCount(23);
  await expect(page.locator("#compare h2")).toHaveText("23 papers, human and AI side by side.");
  await expect(page.locator("#compare .c-card:visible")).toHaveCount(4);
  await expect(compareCards(page).first()).toContainText("Pref-CTRL");
  await page.locator("#compare button.more").click();
  await expect(page.locator("#compare .c-card:visible")).toHaveCount(23);
  await expect(page.locator("#compare button.more")).toBeHidden();
});

test("each comparison shows the human figure on the left and the AI figure on the right", async ({ page }) => {
  await page.goto("./");
  const first = compareCards(page).first();
  await expect(first.locator(".c-human .c-tag")).toHaveText("Human");
  await expect(first.locator(".c-ai .c-tag")).toHaveText("AI");
  await expect(first.locator(".c-human img")).toHaveAttribute("src", /compare\/.*-human-thumb\.jpg$/);
  await expect(first.locator(".c-ai img")).toHaveAttribute("src", /compare\/.*-ai-thumb\.jpg$/);
  const human = await first.locator(".c-human").boundingBox();
  const ai = await first.locator(".c-ai").boundingBox();
  expect(human.x).toBeLessThan(ai.x);
});

test("a comparison opens the viewer, which steps through the shown pairs and closes", async ({ page }) => {
  await page.goto("./");
  await compareCards(page).first().locator(".c-open").click();
  const viewer = page.locator("#compare dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer.locator("img.human")).toHaveAttribute("src", /compare\/.*-human\.jpg$/);
  await expect(viewer.locator("img.ai")).toHaveAttribute("src", /compare\/.*-ai\.jpg$/);
  await expect(viewer.locator(".g-pos")).toHaveText("1 / 4");
  await viewer.locator("button.next").click();
  await expect(viewer.locator(".g-pos")).toHaveText("2 / 4");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.locator(".g-pos")).toHaveText("1 / 4");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

test("the hero shows the picked blueprint and the paper's name", async ({ page }) => {
  await page.goto("./");
  const hero = page.locator("#hero");
  await expect(hero.locator("img").first()).toHaveAttribute("src", /c3\.jpg$/);
  await expect(hero).toContainText("CoPDT");
  await expect(hero).toContainText("NeurIPS 2025");
});

test("clicking a candidate switches the main image", async ({ page }) => {
  await page.goto("./");
  const paper = page.locator("#paper");
  await expect(paper.locator("button[data-candidate=c3]")).toHaveAttribute("aria-pressed", "true");
  await paper.locator("button[data-candidate=c1]").click();
  await expect(paper.locator("img.main")).toHaveAttribute("src", /c1\.jpg$/);
  await expect(paper).toContainText("16 of 18 labels found");
  await expect(paper.locator("button[data-candidate=c1]")).toHaveAttribute("aria-pressed", "true");
  await expect(paper.locator("button[data-candidate=c3]")).toHaveAttribute("aria-pressed", "false");
});

test("the candidate buttons are keyboard operable", async ({ page }) => {
  await page.goto("./");
  const button = page.locator("#paper button[data-candidate=c2]");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#paper img.main")).toHaveAttribute("src", /c2\.jpg$/);
});

test("the recommended and the picked candidate are tagged", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#paper button[data-candidate=c2]")).toContainText("recommended");
  await expect(page.locator("#paper button[data-candidate=c3]")).toContainText("picked");
});

// ---- gallery ----
const galleryCards = (page) => page.locator("#gallery .g-card");

test("the gallery credits AI generation and shows all 28 figures on request", async ({ page }) => {
  await page.goto("./");
  await expect(galleryCards(page)).toHaveCount(28);
  await expect(page.locator("#gallery h2")).toHaveText("28 AI-generated figures");
  await expect(page.locator("#gallery .gallery-lede")).toContainText("None of these images were taken from the papers.");
  await expect(page.locator("#gallery .g-meta").filter({ hasText: "AI-generated with Figo" })).toHaveCount(28);
  await expect(page.locator("#gallery .g-card:visible")).toHaveCount(9);
  await expect(galleryCards(page).first()).toContainText("1000+ FPS 4D Gaussian Splatting");
  await page.locator("#gallery button.more").click();
  await expect(page.locator("#gallery .g-card:visible")).toHaveCount(28);
  await expect(page.locator("#gallery button.more")).toBeHidden();
});

test("a topic filter narrows the gallery", async ({ page }) => {
  await page.goto("./");
  await page.locator('#gallery .gallery-filters button[data-topic="Agents"]').click();
  await expect(page.locator("#gallery .g-card:visible")).toHaveCount(4);
  await expect(page.locator("#gallery button.more")).toBeHidden();
  await page.locator('#gallery .gallery-filters button[data-topic="All"]').click();
  await expect(page.locator("#gallery .g-card:visible")).toHaveCount(9);
  await expect(page.locator("#gallery button.more")).toHaveText("Show all 28");
});

test("a gallery card opens the viewer, which steps through the shown cards and closes", async ({ page }) => {
  await page.goto("./");
  await galleryCards(page).first().click();
  const viewer = page.locator("#gallery dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer.locator("img")).toHaveAttribute("src", /gallery\/test-1\.jpg$/);
  await expect(viewer.locator(".g-pos")).toHaveText("1 / 9");
  await viewer.locator("button.next").click();
  await expect(viewer.locator(".g-pos")).toHaveText("2 / 9");
  await expect(viewer.locator(".eyebrow")).toHaveText("AI-generated with Figo");
  await expect(viewer.locator("h3")).toContainText("Based on “A Practical Guide");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.locator(".g-pos")).toHaveText("1 / 9");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});

// ---- library ----
const count = (page) => page.locator("#library-count");
const libraryReady = (page) => expect(count(page)).toHaveText("648 of 648");
const cards = (page) => page.locator("#library a.card");

test("all 648 figures are counted before any search", async ({ page }) => {
  await page.goto("./");
  await expect(count(page)).toHaveText("648 of 648");
});

test("a search narrows the list and every card contains the term", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library input[type=search]").fill("diffusion");
  const n = Number((await count(page).innerText()).split(" of ")[0]);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(648);
  const first = await cards(page).first().getAttribute("data-text");
  expect(first.toLowerCase()).toContain("diffusion");
});

test("a search with no match says so", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library input[type=search]").fill("zzzzqqq");
  await expect(count(page)).toHaveText("0 of 648");
  await expect(page.locator("#library .empty")).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
});

test("pattern characters in a search are matched as plain text", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("./");
  await libraryReady(page);
  const search = page.locator("#library input[type=search]");
  // "(" is an ordinary character that many captions contain; as a pattern it would throw.
  await search.fill("(");
  const some = Number((await count(page).innerText()).split(" of ")[0]);
  expect(some).toBeGreaterThan(0);
  expect(await cards(page).first().getAttribute("data-text")).toContain("(");
  // "a.c" would match almost every figure as a pattern; as text no figure contains it.
  await search.fill("a.c");
  await expect(count(page)).toHaveText("0 of 648");
  expect(errors).toEqual([]);
});

test("a topic and a structure narrow the list together", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  const total = 648;
  await page.locator("#library button[data-topic=vision_perception]").click();
  const afterTopic = Number((await count(page).innerText()).split(" of ")[0]);
  expect(afterTopic).toBeLessThan(total);
  await page.locator("#library button[data-structure=stage_panels]").click();
  const afterBoth = Number((await count(page).innerText()).split(" of ")[0]);
  expect(afterBoth).toBeLessThan(afterTopic);
  await expect(page.locator("#library button[data-topic=vision_perception]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#library button[data-structure=stage_panels]")).toHaveAttribute("aria-pressed", "true");
});

test("a card opens a dialog with the large image, and Escape returns focus", async ({ page }) => {
  await page.goto("./");
  const big = [];
  page.on("request", (r) => { if (r.url().includes("/large/")) big.push(r.url()); });
  await page.waitForLoadState("networkidle");
  expect(big).toEqual([]);
  const card = cards(page).first();
  await card.click();
  const dialog = page.locator("#library dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute("src", /img\/library\/large\//);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(card).toBeFocused();
});

test("a card whose title is only an arXiv id still has a subtitle", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library input[type=search]").fill("arXiv:2404.18033");
  const card = cards(page).first();
  await expect(card.locator(".title")).toContainText("arXiv:");
  await expect(card.locator(".subtitle")).not.toBeEmpty();
});

test("the library grid is two columns and does not scroll sideways on a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "phone");
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library").scrollIntoViewIfNeeded();
  expect(await page.locator("#library .grid .col").count()).toBe(2);
  const lefts = await page.locator("#library a.card").evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().left)))]);
  expect(lefts.length).toBe(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

// ---- how it works, access, placeholders ----
test("how it works has five steps in order and the principle", async ({ page }) => {
  await page.goto("./");
  const steps = await page.locator("#how .flow > div b").allInnerTexts();
  expect(steps).toEqual(["FREEZE", "DRAW", "PICK", "REBUILD", "GATE"]);
  await expect(page.locator("#how")).toContainText(/The environment judges\. The agent only claims\./);
});

test("the access screen links to the repository named in one place", async ({ page }) => {
  await page.goto("./");
  const repo = await page.locator('meta[name="figo-repo"]').getAttribute("content");
  const link = page.locator("#access a");
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute("href", repo);
  await expect(link).toContainText("Watch");
});


// ---- motion, focus, contrast, sweep ----
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("prefers-reduced-motion turns scroll snap off", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "snap is desktop only");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toBe("none");
});

test("every interactive element shows a focus ring", async ({ page }) => {
  await page.goto("./");
  const lacking = [];
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      return { tag: el.tagName, ring: parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none" };
    });
    if (info && !info.ring) lacking.push(info.tag);
  }
  expect(lacking).toEqual([]);
});

test("the page has no horizontal scroll", async ({ page }) => {
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  const [scrollWidth, innerWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
});

test("there are no console errors on load", async ({ page }) => {
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("text colours meet WCAG AA on the light and the dark backgrounds", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  const t = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return Object.fromEntries(["--bg", "--card", "--ink", "--muted", "--blue", "--night", "--night-ink", "--night-muted"].map((k) => [k, s.getPropertyValue(k).trim()]));
  });
  for (const fg of ["--ink", "--muted", "--blue"]) {
    expect(contrast(t[fg], t["--bg"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t[fg], t["--card"])).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(t["--night-ink"], t["--night"])).toBeGreaterThanOrEqual(4.5);
  expect(contrast(t["--night-muted"], t["--night"])).toBeGreaterThanOrEqual(4.5);
});

// Cards are in the DOM column by column, so "the first N" means the first N by data-rank.
const byRank = (page, n) => page.locator("#library a.card").evaluateAll((els, n) =>
  // top is measured from the grid's own top, so scrolling does not change it.
  els.map((el) => ({ rank: Number(el.dataset.rank), r: el.getBoundingClientRect() }))
    .sort((a, b) => a.rank - b.rank).slice(0, n)
    .map(({ rank, r }) => [rank, Math.round(r.left), Math.round(r.top - els[0].closest(".grid").getBoundingClientRect().top)]), n);

test("cards already on screen do not move when more are loaded", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "checked at desktop width");
  await page.goto("./");
  await libraryReady(page);
  await expect(page.locator("#library a.card")).toHaveCount(60);
  const before = await byRank(page, 60);
  await page.locator("#library .sentinel").scrollIntoViewIfNeeded();
  await expect(page.locator("#library a.card")).not.toHaveCount(60);
  expect(await byRank(page, 60)).toEqual(before);
});

test("the best matches fill the top row from the left", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "checked at desktop width");
  await page.goto("./");
  await libraryReady(page);
  await expect(count(page)).toHaveText("648 of 648"); // the library is ready
  await page.locator("#library input[type=search]").fill("diffusion");
  await expect(count(page)).not.toHaveText("648 of 648");
  const first = await byRank(page, 5);
  expect(first.map((c) => c[0])).toEqual([0, 1, 2, 3, 4]);
  expect(new Set(first.map((c) => c[2])).size).toBe(1); // one row
  expect(first.map((c) => c[1])).toEqual([...first.map((c) => c[1])].sort((a, b) => a - b)); // left to right
});

// ---- review fixes ----
test("a card with no caption shows a readable structure label, not the raw key", async ({ page }) => {
  await page.goto("./");
  const lib = await (await page.request.get("data/library.json")).json();
  const text = await (await page.request.get(lib.text)).json(); // captions sit beside the index
  const raw = lib.items.filter((i) => !text[i.id].caption);
  expect(raw.length).toBeGreaterThan(0);
  for (const item of raw) expect(item.subtitle).not.toContain("_");
});

test("a modified click on a card is left to the browser", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library a.card").first().click({ modifiers: ["Control"] });
  await expect(page.locator("#library dialog")).toBeHidden();
});

test("the dialog is named by the figure it shows", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  const card = page.locator("#library a.card").first();
  const title = await card.locator(".title").innerText();
  await card.click();
  await expect(page.locator("#library dialog")).toHaveAttribute("aria-label", title);
});

test("a focused left-column card keeps its whole focus ring", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "checked at desktop width");
  await page.goto("./");
  await libraryReady(page);
  const card = page.locator("#library a.card").first();
  await card.focus();
  // Nothing between the card and the page may clip: every ancestor's overflow is visible.
  const clipping = await page.evaluate(() => {
    const found = [];
    for (let el = document.activeElement.parentElement; el && el !== document.body; el = el.parentElement) {
      const s = getComputedStyle(el);
      if (s.overflowX !== "visible" || s.overflowY !== "visible") found.push(el.className || el.tagName);
    }
    return found;
  });
  expect(clipping).toEqual([]);
});

test("the page says which model drew the candidates", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#paper")).toContainText("gemini-3-pro-image");
});

test("the candidate tags do not contradict the hero", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#paper button[data-candidate=c2]")).toContainText("recommended");
  await expect(page.locator("#paper button[data-candidate=c3]")).toContainText("picked");
  await expect(page.locator("#hero .credit")).not.toContainText("Figo drew");
});


// ---- redesign: dark hero, light content, top nav, progress bar ----
test("the top nav links to the sections and marks the one in view", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "the nav collapses on a phone");
  await page.goto("./");
  const links = await page.locator("header.nav nav a").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(links).toEqual(["#run", "#paper", "#gallery", "#compare", "#edit", "#rebuild", "#poster", "#library"]);
  await page.locator("#library").scrollIntoViewIfNeeded();
  await expect(page.locator('header.nav nav a[href="#library"]')).toHaveAttribute("aria-current", "true");
});

test("a progress bar follows the scroll position", async ({ page }) => {
  await page.goto("./");
  const width = () => page.locator("#progress").evaluate((el) => el.getBoundingClientRect().width);
  expect(await width()).toBeLessThan(5);
  // The library grows as it loads, so the bar must track the page, not only scroll events.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const measure = () => page.evaluate(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return [document.querySelector("#progress").getBoundingClientRect().width / innerWidth, scrollY / max];
  });
  // Poll until the page stops growing under the bar; the tolerance stays the same.
  await expect.poll(async () => { const [bar, expected] = await measure(); return Math.abs(bar - expected); }).toBeLessThan(0.02);
  expect((await measure())[0]).toBeGreaterThan(0.3);
});

// Ghibli palette: every surface is a colour (sky, meadow, cream, dusk), never black or white.
const rgbOf = (css) => css.match(/[\d.]+/g).slice(0, 3).map(Number);
const isGrey = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) < 10; // no hue at all

test("no section is painted plain black, white or grey", async ({ page }) => {
  await page.goto("./");
  const backgrounds = await page.evaluate(() =>
    [...document.querySelectorAll("section.screen, header.nav, footer, .plate, .card, .panel, .flow > div")]
      .map((el) => [el.id || el.className, getComputedStyle(el).backgroundColor, getComputedStyle(el).backgroundImage])
      .filter(([, color]) => color !== "rgba(0, 0, 0, 0)"));
  expect(backgrounds.length).toBeGreaterThan(10);
  for (const [name, color] of backgrounds) expect(isGrey(rgbOf(color)), `${name} ${color}`).toBe(false);
});

test("the hero is a sky: light at the horizon, blue above", async ({ page }) => {
  await page.goto("./");
  const image = await page.locator("#hero").evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(image).toContain("gradient");
  const colors = image.match(/rgba?\([^)]*\)/g).map(rgbOf);
  expect(colors.some(([r, g, b]) => b > r + 20 && b > 150)).toBe(true); // a sky blue
  expect(colors.some(([r, g, b]) => r > 230 && g > 210 && b < r)).toBe(true); // a warm horizon
});
test("the page uses sans-serif type only", async ({ page }) => {
  await page.goto("./");
  const faces = await page.evaluate(() => [...new Set([...document.querySelectorAll("h1, h2, h3, p, a, button, input")].map((e) => getComputedStyle(e).fontFamily))]);
  for (const f of faces) expect(f.toLowerCase()).not.toMatch(/(^|[\s,"])serif|georgia|fraunces|times/);
});

test("screens take their natural height and do not leave a viewport of empty space", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "checked at desktop width");
  await page.goto("./");
  // Short sections stay short: nothing stretches them to a viewport.
  for (const id of ["how", "access"]) {
    const h = await page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeLessThan(700);
  }
});

test("the hero asks for one thing and shows the product", async ({ page }) => {
  await page.goto("./");
  const hero = page.locator("#hero");
  await expect(hero.locator("h1")).toBeVisible();
  // One thing to do (the prompt's Draw), one place to go (the library).
  await expect(hero.locator(".prompt button.go")).toHaveCount(1);
  await expect(hero.locator("a.btn")).toHaveCount(1);
  await expect(hero.locator("img").first()).toHaveAttribute("src", /c3\.jpg$/);
  // Few words: the copy, the prompt's chips and the credit line together.
  expect((await hero.innerText()).split(/\s+/).length).toBeLessThan(50);
});


// ---- rebuild as SVG: a real, passed reconstruction ----
// A reader clicks where they see a part; labels sit in a text layer above the shapes, so
// a locator click (which insists on hitting the element itself) is not what a person does.
async function showExample(page, slug) {
  await page.locator(`#rebuild .examples button[data-example="${slug}"]`).click();
  await expect(page.locator(`#rebuild .examples button[data-example="${slug}"]`)).toHaveAttribute("aria-pressed", "true");
}

async function clickPart(page, id) {
  const part = page.locator(`#rebuild .svg-stage svg g[id="${id}"]`);
  await part.scrollIntoViewIfNeeded();
  const box = await part.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
test("the rebuilt figure is inline SVG beside the original it was rebuilt from", async ({ page }) => {
  await page.goto("./");
  const rebuild = page.locator("#rebuild");
  await expect(rebuild.locator(".placeholder")).toHaveCount(0);
  await expect(rebuild.locator(".svg-stage > svg")).toHaveCount(1); // formulas nest their own svg
  await expect(rebuild.locator("img.original")).toHaveAttribute("src", /img\/rebuild\/alignedgen\/original\.jpg$/);
});

test("clicking a part of the figure shows its SVG and its record", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  const rebuild = page.locator("#rebuild");
  await clickPart(page, "node-x-t1");
  await expect(rebuild.locator(".panel .part-id")).toHaveText("node-x-t1");
  await expect(rebuild.locator(".panel .part-role")).toHaveText("node");
  await expect(rebuild.locator(".panel pre")).toContainText('<g id="node-x-t1"');
  await expect(rebuild.locator(".panel pre")).not.toContainText("selected");
  await expect(rebuild.locator(".panel pre")).not.toContainText("tabindex");
  await expect(rebuild.locator('.svg-stage svg g[id="node-x-t1"]')).toHaveClass(/selected/);
});

test("selecting another part moves the selection", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  const stage = page.locator("#rebuild .svg-stage svg");
  await clickPart(page, "node-x-t1");
  await clickPart(page, "node-x-t2");
  await expect(stage.locator("g.selected")).toHaveCount(1);
  await expect(stage.locator('g[id="node-x-t2"]')).toHaveClass(/selected/);
});

test("the parts can be reached and chosen with the keyboard", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  const part = page.locator('#rebuild .svg-stage svg g[id="node-x-t0"]');
  await part.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#rebuild .panel .part-id")).toHaveText("node-x-t0");
});

test("the gate's real verdict is shown", async ({ page }) => {
  await page.goto("./");
  const verdict = page.locator("#rebuild .verdict");
  await expect(verdict).toContainText("passed");
  await expect(verdict).toContainText("0 errors");
  await expect(verdict).toContainText("0 warnings");
  await expect(verdict).toContainText("233 parts");
});

test("the rebuilt figure renders in its own font", async ({ page }) => {
  await page.goto("./");
  await page.locator("#rebuild").scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some((f) => f.family.replaceAll('"', "") === "PH Termes" && f.status === "loaded");
  });
  expect(loaded).toBe(true);
});

test("the source paper of the rebuilt figure is credited", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#rebuild .source")).toContainText("AlignedGen");
  await showExample(page, "posg");
  await expect(page.locator("#rebuild .source")).toContainText("Two-Player Zero-Sum POSGs");
});

test("the examples switch the figure, the original, the verdict and the credit together", async ({ page }) => {
  await page.goto("./");
  const rebuild = page.locator("#rebuild");
  await expect(rebuild.locator(".examples button")).toHaveCount(2);
  await expect(rebuild.locator('.examples button[data-example="alignedgen"]')).toHaveAttribute("aria-pressed", "true");
  await showExample(page, "posg");
  await expect(rebuild.locator('.examples button[data-example="alignedgen"]')).toHaveAttribute("aria-pressed", "false");
  await expect(rebuild.locator('.svg-stage svg g[id="node-x-t1"]')).toHaveCount(1);
  await expect(rebuild.locator("img.original")).toHaveAttribute("src", /posg\/original\.jpg$/);
  await expect(rebuild.locator(".verdict")).toContainText("55 parts");
  await expect(rebuild.locator(".panel .part-role")).toHaveText("node");
});

test("pictures inside a rebuilt figure load from the site", async ({ page, baseURL }) => {
  const bad = [];
  page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto("./");
  await page.locator("#rebuild").scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  const images = await page.locator("#rebuild .svg-stage svg image").count();
  expect(images).toBeGreaterThan(0);
  expect(bad).toEqual([]);
});


test("clicking an edge label selects the label, and the text layer is never a part", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  await clickPart(page, "label-tau-1");
  await expect(page.locator("#rebuild .panel .part-id")).toHaveText("label-tau-1");
  await expect(page.locator('#rebuild .svg-stage svg g[id="layer-text"]')).not.toHaveClass(/part/);
});


test("a node is chosen when the page opens, so the panel is never empty", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#rebuild .panel")).toBeVisible();
  await expect(page.locator("#rebuild .panel .part-role")).toHaveText("node");
  await expect(page.locator("#rebuild .svg-stage svg g.selected")).toHaveCount(1);
});

test("a part's text reads as written, without the scene's run separators", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  await clickPart(page, "node-d2-t1");
  await expect(page.locator("#rebuild .panel .part-text")).toHaveText("d2,t1");
});


test("the example buttons are numbered demos; the paper stays in the credit", async ({ page }) => {
  await page.goto("./");
  const buttons = page.locator("#rebuild .examples button");
  await expect(buttons).toHaveText(["Demo 1", "Demo 2"]);
  await expect(page.locator("#rebuild .source")).toContainText("AlignedGen");
});


// ---- poster: a real poster Figo made ----
test("the poster screen shows the real poster, not a placeholder", async ({ page }) => {
  await page.goto("./");
  const poster = page.locator("#poster");
  await expect(poster.locator(".placeholder")).toHaveCount(0);
  await expect(poster.locator("img.poster-img")).toHaveAttribute("src", /img\/poster\/poster\.jpg$/);
  await expect(poster).toContainText("Collective Certified Robustness against Graph Injection Attacks");
});

test("the poster's template and run are labelled from its pack", async ({ page }) => {
  await page.goto("./");
  const facts = page.locator("#poster .facts");
  for (const word of ["portrait", "full", "framed", "mono", "5 fill rounds", "14 min"]) {
    await expect(facts).toContainText(word);
  }
});

test("the poster can be downloaded as its PDF", async ({ page }) => {
  await page.goto("./");
  const link = page.locator("#poster a.pdf");
  await expect(link).toHaveAttribute("href", "img/poster/poster.pdf");
  const response = await page.request.get("img/poster/poster.pdf");
  expect(response.ok()).toBe(true);
  expect((await response.body()).subarray(0, 4).toString()).toBe("%PDF");
});

test("clicking the poster opens it full size, and Escape closes it", async ({ page }) => {
  await page.goto("./");
  await page.locator("#poster button.zoom").click();
  const viewer = page.locator("#poster dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer.locator("img")).toHaveAttribute("src", /poster\.jpg$/);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(page.locator("#poster button.zoom")).toBeFocused();
});

test("the poster's paper is credited to its authors", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#poster .source")).toContainText("Yuni Lai");
});


// ---- the inspector panel ----
test("the inspector colours the markup: tags, attribute names and values apart", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  await clickPart(page, "node-x-t1");
  const code = page.locator("#rebuild .panel pre");
  await expect(code.locator(".t-tag").first()).toHaveText("g");
  await expect(code.locator(".t-attr").first()).toHaveText("id");
  await expect(code.locator(".t-val").first()).toHaveText('"node-x-t1"');
  const colours = await code.evaluate((el) => new Set(["t-tag", "t-attr", "t-val"].map((c) => getComputedStyle(el.querySelector("." + c)).color)).size);
  expect(colours).toBe(3);
});

test("the inspector shows a close-up of the part cut from the rebuilt figure", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  await clickPart(page, "node-x-t1");
  const preview = page.locator("#rebuild .panel .preview svg");
  await expect(preview).toHaveCount(1);
  const [x, y, w, h] = (await preview.getAttribute("viewBox")).split(/\s+/).map(Number);
  // the part's box (488.5, 294.5, 74 x 74) with a margin round it
  expect(x).toBeLessThan(488.5);
  expect(y).toBeLessThan(294.5);
  expect(x + w).toBeGreaterThan(488.5 + 74);
  expect(y + h).toBeGreaterThan(294.5 + 74);
  await expect(preview.locator('[id="node-x-t1"]')).toHaveCount(0); // a copy carries no duplicate ids
});

test("the inspector's role badge follows the part's role", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  const badge = page.locator("#rebuild .panel .part-role");
  await clickPart(page, "node-x-t1");
  await expect(badge).toHaveText("node");
  await expect(badge).toHaveAttribute("data-role", "node");
  const nodeColour = await badge.evaluate((el) => getComputedStyle(el).backgroundColor);
  await clickPart(page, "label-tau-1");
  await expect(badge).toHaveAttribute("data-role", "label");
  expect(await badge.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(nodeColour);
});

test("the inspector's facts are labelled chips", async ({ page }) => {
  await page.goto("./");
  await showExample(page, "posg");
  await clickPart(page, "node-d2-t1");
  const chips = page.locator("#rebuild .panel .chips > div");
  await expect(chips).toHaveCount(3);
  await expect(chips.nth(0)).toContainText("Text");
  await expect(chips.nth(0)).toContainText("d2,t1");
  await expect(chips.nth(1)).toContainText("Size");
  await expect(chips.nth(2)).toContainText("Position");
});

test("the markup can be copied", async ({ page, context, browserName }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./");
  await showExample(page, "posg");
  await clickPart(page, "node-x-t1");
  await page.locator("#rebuild .panel button.copy").click();
  await expect(page.locator("#rebuild .panel button.copy")).toHaveText("Copied");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.startsWith('<g id="node-x-t1"')).toBe(true);
});


// ---- edit: a real, kept edit round ----
test("the edit screen shows the real before and after, not a placeholder", async ({ page }) => {
  await page.goto("./");
  const edit = page.locator("#edit");
  await expect(edit.locator(".placeholder")).toHaveCount(0);
  await expect(edit.locator("img.before")).toHaveAttribute("src", /img\/edit\/before\.jpg$/);
  await expect(edit.locator("img.after")).toHaveAttribute("src", /img\/edit\/after\.jpg$/);
});

test("the user's request is shown in their own words", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#edit .request")).toContainText("把两个 RMS 框改成浅绿色，和 Positional Encoding 框的颜色一致");
});

test("dragging the slider reveals more or less of the edit", async ({ page }) => {
  await page.goto("./");
  const range = page.locator("#edit input[type=range]");
  const clip = () => page.locator("#edit .after-wrap").evaluate((el) => getComputedStyle(el).clipPath);
  await range.fill("10");
  const narrow = await clip();
  await range.fill("90");
  const wide = await clip();
  expect(narrow).not.toBe(wide);
  await page.keyboard.press("Home"); // the range is keyboard operable too
});

test("each planned change is marked where it was made", async ({ page }) => {
  await page.goto("./");
  const marks = page.locator("#edit .marks .mark");
  await expect(marks).toHaveCount(2);
  // the regions are placed in the image's own pixels: c1 at x=480 of 1911
  const left = await marks.first().evaluate((el) => parseFloat(el.style.left));
  expect(left).toBeCloseTo((480 / 1911) * 100, 1);
});

test("the edit's run is described: model, rounds, and the figure's source", async ({ page }) => {
  await page.goto("./");
  const edit = page.locator("#edit");
  await expect(edit).toContainText("gemini-nano-banana-3");
  await expect(edit).toContainText("2 rounds");
  await expect(edit.locator(".source")).toContainText("Attention-Based Nucleotide Analysis");
});


// ---- library tabs: method figures and posters ----
const tab = (page, name) => page.locator(`#library [role=tab][data-collection="${name}"]`);

test("the library has two tabs, figures first", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await expect(page.locator("#library [role=tablist] [role=tab]")).toHaveCount(2);
  await expect(tab(page, "figures")).toHaveAttribute("aria-selected", "true");
  await expect(tab(page, "figures")).toContainText("648");
  await expect(tab(page, "posters")).toContainText("660");
});

test("the posters tab shows the posters, with their venue", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await tab(page, "posters").click();
  await expect(tab(page, "posters")).toHaveAttribute("aria-selected", "true");
  await expect(count(page)).toHaveText("660 of 660");
  const first = page.locator("#library a.card").first();
  await expect(first.locator("img")).toHaveAttribute("src", /img\/posters\/thumbs\//);
  await expect(first.locator(".meta")).toContainText(/ICLR 2026|ICML 2026/);
});

test("the posters tab filters by venue and orientation", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await tab(page, "posters").click();
  await page.locator("#library button[data-venue='ICML 2026']").click();
  await expect(count(page)).toHaveText("292 of 660");
  await page.locator("#library button[data-orientation='portrait']").click();
  const n = Number((await count(page).innerText()).split(" of ")[0]);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(292);
});

test("the search is kept when switching tabs, and filters reset", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library input[type=search]").fill("graph");
  await tab(page, "posters").click();
  await expect(page.locator("#library input[type=search]")).toHaveValue("graph");
  const n = Number((await count(page).innerText()).split(" of ")[0]);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(660);
  await expect(page.locator("#library button[aria-pressed=true]")).toHaveCount(0);
});

test("a poster opens with its paper link", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await tab(page, "posters").click();
  await page.locator("#library a.card").first().click();
  const dialog = page.locator("#library dialog");
  await expect(dialog.locator("img")).toHaveAttribute("src", /img\/posters\/large\//);
  await expect(dialog.locator("a.d-paper")).toHaveAttribute("href", /^https:\/\/openreview\.net\//);
});

test("the tabs work with the arrow keys", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  await tab(page, "figures").focus();
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "posters")).toBeFocused();
  await expect(tab(page, "posters")).toHaveAttribute("aria-selected", "true");
});

// ---- Gemini-style search ----
test("the library search is one large, centred box with suggestions", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "checked at desktop width");
  await page.goto("./");
  await libraryReady(page);
  const box = page.locator("#library .search-hero");
  const r = await box.boundingBox();
  const section = await page.locator("#library").boundingBox();
  expect(Math.abs(r.x + r.width / 2 - (section.x + section.width / 2))).toBeLessThan(12);
  expect(r.width).toBeGreaterThan(640);
  const chips = page.locator("#library .suggestions button");
  expect(await chips.count()).toBeGreaterThan(2);
  const text = await chips.first().innerText();
  await chips.first().click();
  await expect(page.locator("#library input[type=search]")).toHaveValue(text);
});

test("a data file that fails to load blanks only its own screen", async ({ page }) => {
  await page.route("**/data/posters.json", (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto("./");
  await expect(page.locator("#paper img.main")).toHaveAttribute("src", /c3\.jpg$/);
  await expect(page.locator("#edit img.after")).toHaveAttribute("src", /after\.jpg$/);
  await expect(page.locator("#rebuild .svg-stage > svg")).toHaveCount(1);
  await expect(count(page)).toHaveText("648 of 648");
});

// ---- library: one typeface, a real green ----
test("every piece of text in the library is set in the one sans face", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  const faces = await page.locator("#library").evaluate((root) =>
    [...new Set([...root.querySelectorAll("*")]
      .filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .map((el) => getComputedStyle(el).fontFamily.split(",")[0].replaceAll('"', "").trim()))]);
  expect(faces).toEqual(["Geist"]);
});

test("the search icon is drawn, not a glyph the font lacks", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#library .search-icon svg")).toHaveCount(1);
});

test("the library sits on a green meadow, and its text stays readable there", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  const [r, g, b] = rgbOf(await page.locator("#library").evaluate((el) => getComputedStyle(el).backgroundColor));
  expect(g).toBeGreaterThan(r + 12); // green leads
  expect(g).toBeGreaterThan(b + 25);
  expect(g).toBeLessThan(235); // a colour, not a near-white tint
  // The colours the library's text renders in, against every stop of its gradient.
  const hex = (css) => "#" + css.match(/\d+/g).slice(0, 3).map((v) => Number(v).toString(16).padStart(2, "0")).join("");
  const { texts, stops } = await page.locator("#library").evaluate((el) => ({
    texts: [".eyebrow", "#library-count", ".facet-name", ".rights"].map((s) => getComputedStyle(el.querySelector(s)).color),
    stops: getComputedStyle(el).backgroundImage.match(/rgb\([^)]*\)/g),
  }));
  expect(stops.length).toBeGreaterThan(1);
  for (const text of texts) for (const stop of stops) {
    expect(contrast(hex(text), hex(stop)), `${text} on ${stop}`).toBeGreaterThanOrEqual(4.5);
  }
});

// ---- brand and snow ----
test("the brand is a drawn mark wearing a Santa hat, named Figo", async ({ page }) => {
  await page.goto("./");
  const brand = page.locator("header.nav a.brand");
  await expect(brand).toHaveAccessibleName("Figo");
  await expect(brand.locator("svg [data-part=mark]")).toHaveCount(1);
  await expect(brand.locator("svg [data-part=hat]")).toHaveCount(1);
});

test("snow falls under the top bar and never catches a click", async ({ page }) => {
  await page.goto("./");
  const snow = page.locator("#snow");
  await expect(snow).toHaveAttribute("aria-hidden", "true");
  expect(await snow.locator("i").count()).toBeGreaterThan(20);
  const style = await snow.evaluate((el) => {
    const s = getComputedStyle(el);
    return { events: s.pointerEvents, z: Number(s.zIndex), flake: getComputedStyle(el.querySelector("i")).animationName };
  });
  expect(style.events).toBe("none");
  expect(style.flake).not.toBe("none");
  const navZ = await page.locator("header.nav").evaluate((el) => Number(getComputedStyle(el).zIndex));
  expect(style.z).toBeLessThan(navZ);
  // a click where flakes fall still reaches the button under them
  await page.locator("#paper button[data-candidate=c1]").click();
  await expect(page.locator("#paper button[data-candidate=c1]")).toHaveAttribute("aria-pressed", "true");
});

test("the snow is the same on every load", async ({ page }) => {
  const flakes = async () => {
    await page.goto("./");
    return page.locator("#snow i").evaluateAll((els) => els.map((e) => e.getAttribute("style")));
  };
  const first = await flakes();
  expect(first.length).toBeGreaterThan(20);
  expect(await flakes()).toEqual(first);
});

test("there is no snow for reduced motion", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#snow")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("#snow")).toBeHidden();
});


// ---- watch it run: a real /figo-paper session in a drawn terminal ----
test("the run screen comes right after the hero and holds a terminal", async ({ page }) => {
  await page.goto("./");
  const ids = await page.$$eval("section.screen", (els) => els.map((e) => e.id));
  expect(ids.slice(0, 2)).toEqual(["hero", "run"]);
  await expect(page.locator("#run .term")).toHaveCount(1);
  await expect(page.locator("#run .term .bar")).toContainText("pi");
});

test("the terminal replays the real session when played, ending on the blueprint", async ({ page }) => {
  await page.goto("./");
  const term = page.locator("#run .term");
  await page.locator("#run button.play").click();
  await page.locator("#run button.skip").click(); // jump to the end, as a reader can
  await expect(term.locator(".line.command")).toContainText('/figo-paper "Dendritic Resonate-and-Fire Neuron.md"');
  await expect(term.locator(".line.question")).toHaveCount(7);
  await expect(term.locator(".line.question").first()).toContainText("What should the method overview make obvious first?");
  await expect(term.locator(".line.question").first().locator(".opt.chosen")).toHaveCount(1);
  await expect(term.locator(".line.done")).toContainText("Blueprint ready");
  await expect(term.locator(".thumbs img")).toHaveCount(3);
  await expect(page.locator("#run .clock")).toContainText("17:34"); // the run's real 1054 s
});

test("the replay is the same each time: driven by play, not by the clock at load", async ({ page }) => {
  await page.goto("./");
  await page.waitForTimeout(1500);
  await expect(page.locator("#run .term .line")).toHaveCount(0); // nothing before play
  await page.locator("#run button.play").click();
  await page.locator("#run button.skip").click();
  const first = await page.locator("#run .term .line").allInnerTexts();
  await page.locator("#run button.play").click(); // replay
  await page.locator("#run button.skip").click();
  expect(await page.locator("#run .term .line").allInnerTexts()).toEqual(first);
});

test("the terminal is a drawn window, in the page's colours", async ({ page }) => {
  await page.goto("./");
  const bg = rgbOf(await page.locator("#run .term").evaluate((el) => getComputedStyle(el).backgroundColor));
  expect(isGrey(bg)).toBe(false);
  await expect(page.locator("#run .term .bar .dot")).toHaveCount(3);
});

test("under reduced motion the session shows whole, without the replay", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.locator("#run .term .line.done")).toContainText("Blueprint ready");
});

// ---- hero: a Grok-style prompt ----
test("the hero is a prompt box that shows what to give Figo", async ({ page }) => {
  await page.goto("./");
  const prompt = page.locator("#hero .prompt");
  await expect(prompt).toBeVisible();
  await expect(prompt.locator(".chips button")).toHaveCount(3);
  await prompt.locator(".chips button").nth(1).click();
  await expect(prompt.locator(".typed")).not.toBeEmpty();
  await prompt.locator("button.go").click();
  await expect(page.locator("#run")).toBeInViewport();
});

// ---- favicon and footer ----
test("the page has a favicon of the logo", async ({ page }) => {
  await page.goto("./");
  const href = await page.locator('link[rel="icon"]').getAttribute("href");
  expect(href).toMatch(/favicon\.svg$/);
  const svg = await (await page.request.get(href)).text();
  expect(svg).toContain("<svg");
});

test("the footer links to the code and the library, and credits the figures", async ({ page }) => {
  await page.goto("./");
  const foot = page.locator("footer.foot");
  await expect(foot.locator('a[href^="https://github.com/"]')).not.toHaveCount(0);
  await expect(foot.locator('a[href="#library"]')).toHaveCount(1);
  // every link is readable on the footer's green
  for (const a of await foot.locator("a").all()) {
    const [fg, bg] = await a.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]);
    expect(bg === "rgba(0, 0, 0, 0)" || bg === "transparent", `${fg} on ${bg}`).toBe(true);
  }
  await expect(foot).toContainText("belong to their authors");
});

// ---- the index and its long text ----
test("the grid shows before the long text arrives", async ({ page }) => {
  let release;
  const held = new Promise((r) => (release = r));
  await page.route("**/data/library-text.json", async (route) => { await held; await route.continue(); });
  await page.goto("./");
  await expect(count(page)).toHaveText("648 of 648");
  await expect(page.locator("#library a.card").first()).toBeVisible();
  release();
});

test("search reaches the analysis once its text has loaded", async ({ page }) => {
  await page.goto("./");
  await libraryReady(page);
  // a word that is in analyses but in no title or short subtitle
  await page.locator("#library input[type=search]").fill("Composition");
  await expect.poll(async () => Number((await count(page).innerText()).split(" of ")[0])).toBeGreaterThan(100);
});

test("a figure opened before its text has loaded fills in when the text arrives", async ({ page }) => {
  let release;
  const held = new Promise((r) => (release = r));
  await page.route("**/data/library-text.json", async (route) => { await held; await route.continue(); });
  await page.goto("./");
  await libraryReady(page);
  await page.locator("#library a.card").first().click();
  const analysis = page.locator("#library dialog .d-analysis");
  release();
  await expect(analysis).not.toBeEmpty();
});
