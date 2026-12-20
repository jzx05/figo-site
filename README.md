# Figo site

[Figo website](https://jzx05.github.io/figo-site/) · [Watch the 68-second demo](https://jzx05.github.io/figo-site/#demo) · [PaperHarness on GitHub](https://github.com/jzx05/PaperHarness)

The Figo showcase includes a narrated demo and a searchable library of method figures and conference posters. The site uses static files with no build step.

## View it

```bash
python3 -m http.server 4173      # then open http://localhost:4173/
```

The page needs HTTP; opening `index.html` from `file://` is not supported.

## Test it

```bash
npm install
npx playwright install chromium
npm test                          # unit tests (search) and the browser tests
```

## What is real

Every picture and number comes from a real Figo run, and a screen with no real run yet
shows a hatched "to come" frame. The paper-to-figure screens use one run on
*Adaptable Safe Policy Learning from Multi-task Data with Constraint Prioritized
Decision Transformer* (NeurIPS 2025): `data/run.json` and `img/showcase/`.

## The gallery

I used Figo to generate all 28 gallery illustrations with AI. Each title
identifies the paper whose methods section and figure caption informed the
illustration. None of the images came from the papers.

For each paper in the PaperBanana-Bench test set, Figo generated four candidates,
three with a style reference from the library and one without. I selected one
per paper for `img/gallery/`. The selection is recorded in `data/gallery.json`.

The human-vs-AI screen uses `data/compare.json` and `img/compare/`: 23 pairs from the
cb-t2i-method CraftBench run, each setting the paper's published figure (Human) beside
Figo's blueprint (AI). CraftBench t2i holds academic method-figure text-to-image
samples, each with a human-drawn target; this run covers 53 of them. The same outside
script writes the pairs from the run.

## The library

`data/library.json` and `img/library/` are generated from Figo's exemplar library by
`examples/scripts/site/build_library.py` in the Figo repository (not yet public):

```bash
python examples/scripts/site/build_library.py --out /path/to/figo-site
```

The figures belong to their authors. Each card names its source dataset and shows the
license the index records; open a card for the paper link.

## License

The code is Apache-2.0 (see `LICENSE`). The figures in `img/library/` and the CoPDT
figure in `img/showcase/` are not covered by it; see `NOTICE`.
