# Contributing

## Fix a name

Open an issue from the "Report a mistake" link on the page, or edit `data/names.json` directly. A fix needs a source: the company's own page or a contemporary article beats Wikipedia.

## Add a name

Add an entry to `data/names.json` with English and Japanese text and at least one source. In the Japanese text, keep proper nouns in Latin script (Google, not グーグル). If the story is popular but unproven, set `disputed`.

Naming rules (Android desserts, Ubuntu animals and so on) live in `data/rules.json`, with the series in release order.

Run `npm run validate` before opening a pull request.

## Logos

`npm run logos` writes `data/logos.json` and `public/logos/`. It takes the glyph from [Simple Icons](https://simpleicons.org/) when there is one, otherwise from [thebirthofwebsites](https://github.com/kanywst/thebirthofwebsites) (checked out next to this repo, or set `BOW_DIR`). To use a hand-picked logo, put `public/logos/<slug>.svg` (or `.png`) in place and run `npm run logos`; it is kept as `manual`.
