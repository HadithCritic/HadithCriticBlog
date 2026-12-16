# CLAUDE.md

Working notes for this repo: what you would otherwise have to re-derive.
Notes for each area (hadith collections, history, tafsir) live in
`.claude/rules/` and load when you work on that area's files.

## What this is

HadithCritic: an Astro site of long-form research articles (MDX) and research
projects. Its hadith collections are static pages built from editable HTML in
`src/data/hadith/pages/`. There is no database anywhere in the request path.

`src/data/` is grouped by area (`hadith/`, `tafsir/`, `history/`, `quran/`,
`research/`, `blog/`, `site/`), with nothing loose at its top
level. Put new data in the folder for its area. `src/data/` holds about
400 MB of collection HTML and JSON and `public/images/` about 550 MB, so a
search across `src/` or the repo root returns megabytes of matches; scope
searches to code (`src/lib`, `src/pages`, `src/components`, `scripts`) unless
the task concerns the data itself.

`scripts/` follows the same areas: `site/` (build, dev server, previews,
audits), `blog/`, `og/`, `hadith/`, `tafsir/`, `quran/`, `history/`
(including the `tarikh/` translation pipeline). Helpers shared
inside an area live in its own `lib/`; nothing sits directly in `scripts/`.
A script that finds the repo root from its own location goes two folders up.

`public/` keeps only what browsers and Cloudflare expect at the root
(`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, the manifests,
`robots.txt`, `_headers`, `_redirects`). Other icons are in `icons/`, blog
art in `images/blog/{editorial,generated,thumbnails}/`. When a public file
moves, add a redirect for its old address to `_redirects`.

## Stack facts that change how you work

- **Astro 7 on the Cloudflare adapter.** Static throughout; only
  `/api/subscribe` runs on demand.
- **`npm run dev` serves on 127.0.0.1:4321.** Large pages take a few seconds on
  first compile. If a page appears to hang for minutes after an edit, it is
  usually dev-server recompilation backlog, not your code: re-request before
  investigating.
- **Dev has a 4 GiB heap budget.** `scripts/site/dev-site.mjs` sets it through
  `NODE_OPTIONS` so Astro's background process inherits it, and preserves an
  existing explicit heap limit. Vite loads research JSON through `JSON.parse`
  with named exports disabled to avoid building large data-module ASTs. Keep
  JSON imports as default imports.
- Markdown/MDX GFM is declared once on `markdown.processor` in
  `astro.config.mjs`. Do not also pass `remarkPlugins` to the `mdx()`
  integration; that arrangement is deprecated and was already removed.
- **`@emnapi/core` and `@emnapi/runtime` stay in `dependencies` though nothing
  imports them.** `@img/sharp-wasm32` needs them, and `npm install` on Windows
  prunes them from `package-lock.json`, which then fails `npm ci` on Linux CI.
  Declaring them directly keeps them in the lockfile, so removing them is
  only safe once CI on Linux passes without them.

## Finishing a change

Research text (articles, collection pages, translations) is published as a
critical edition and cited by readers, so it comes through a change exactly
as it was unless editing it is the task.

CI (`.github/workflows/ci.yml`) is the full definition of done. Locally, run
the checks that cover what you changed:

- Components, pages, `src/lib` or types: `npm run check` (about 30 s) and
  `npm run test:lib`. Tafsir scripts: `npm run test:tafsir`.
- CSS or markup: `npm run test:design`. The visual conventions live in
  `scripts/site/design-audit.mjs` and `check-contrast.mjs`; `DESIGN.md`, which
  older comments cite, was deleted in 8392b08.
- Routes, layouts or data that change which pages are built: `npm run build`.
  It takes 2.5 to 4 minutes with an 8 GiB heap. Site search reads
  `/search-index.json`, which the build generates from the articles; Pagefind
  was removed in December 2026 because nothing loaded its index. CI's
  `build:e2e` job runs the Playwright suite against the built site.
