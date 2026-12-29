# Richer Than Kings

A site in English about what ordinary things cost in hours of work, from Rome in AD 301 to today.
Every chapter is a set of rooms; every room is a real work of art (a painting, a fresco, a miniature, an old map)
in which the things can be chosen. Each figure opens its source. A switch turns any room into a plain table,
and one page holds all the numbers.

Until the site comes out every page carries `noindex, nofollow` and `robots.txt` excludes everything.

## Layout

- `docs/` the published site (GitHub Pages, from the `/docs` folder). Static pages, relative paths only,
  no request to any other site.
- `content/` what the pages are made of: `site.json` (the title, in one place), `chapters/*.json` (one file per
  chapter: its texts, its rooms, where each thing sits in its painting), `images.json` and `strips.json` (pictures),
  `routes.json` (roads and sea routes over the old maps), `corrections.json`, `sources_en.json`.
- `scripts/` the programs. Nothing in `docs/*.html` is written by hand.

## Rebuilding

The approved texts and the price table live outside this repository, in the research folder beside it
(`../testi`, `../ricerca/giro15/tabella_v6`). With those in place:

    python scripts/images.py      # pictures: whole views, tiles for zooming, tall details (needs the originals)
    python scripts/build.py       # all pages, docs/data/numbers.json, CREDITI.md
    python scripts/check.py       # weights, links, figures against texts and table
    python scripts/shots.py       # screenshots at 1440 x 900 (needs Playwright and a Chromium browser)

    python scripts/build.py --public      # besides docs/, a second copy open to the search engines, with its address, sitemap and 404 page

When a text changes, run `build.py` and `check.py` again; nothing else is needed.
To add a chapter: one new file in `content/chapters/`, its pictures in `content/images.json`.

## Rules

- No file over 2 MB; pictures normally under 600 KB (large paintings are cut into tiles).
- Non-commercial and educational. Most works are in the public domain or under an open licence; some are still in copyright and are shown
  without a licence, for study and comment. Each is listed with its maker, collection, licence and credit on the page Images and sources.
- To take a work down: its number in `content/taken_down.json`, then `images.py`, `build.py`, `check.py`. It leaves every page at once.
- Typeface: Ysabeau Office (SIL Open Font License, text in `docs/fonts`).
- Every push runs `html-validate` on the pages (`.github/workflows/validate.yml`).
