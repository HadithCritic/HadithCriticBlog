---
paths:
  - "src/data/hadith/**"
  - "scripts/hadith/**"
  - "src/components/hadith/**"
  - "src/pages/projects/hadith/**"
  - "src/lib/hadith-*.ts"
  - "src/lib/collection-*.ts"
  - "src/lib/painted-front-filter.ts"
  - "src/lib/home-corpus.ts"
  - "src/lib/home-compiler-map.ts"
  - "src/styles/painted-front.css"
  - "src/data/site/home-map.json"
  - "scripts/site/build-home-map.mjs"
  - "public/images/hadith/**"
---

# Hadith collections

- **Collection pages come from editable HTML.** Al-Shama'il has 56
  prerendered chapter pages, each sourced from an editable HTML file in
  `src/data/hadith/pages/al-shama-il-al-muhammadiyah/chapters/`; the collection
  landing page is `src/data/hadith/pages/al-shama-il-al-muhammadiyah/collection.html`.
  The other collections follow the same layout under their own slug, and
  `src/lib/hadith-library.ts` lists every collection on `/projects/hadith/`.
- **Each compilation keeps its own structure.** `scripts/hadith/lib/work-structure.mjs`
  decides how a page-record source is read: full narration cards (own isnad),
  a compact list under one shared chain (`nuskhat-al-zubayr-ibn-adi`), or
  running prose (`kitab-al-hajj-al-majishun`). Title pages, copy transmissions
  and audition notes are frames around the text, not narrations. Transmission
  paths for sources without narrator data are read from the isnad wording by
  `scripts/hadith/lib/chain-from-isnad.mjs`; it never identifies anyone.
  `scripts/hadith/build-abu-hanifa-mubarak-pages.mjs <slug ...>` rebuilds only the
  named collections; a bare run rewrites every collection, so name the slugs.
  Musnad al-Ḥumaydī and Musnad Ibn Abī Shayba come from
  `scripts/hadith/convert-third-century-musnads.mjs`.
- **Musnad al-Shāfiʿī comes from `scripts/hadith/convert-musnad-al-shafii.mjs
  "<bilingual 9344 json>"`.** It has 68 books (the books of al-Shāfiʿī each
  report was taken from) and 1,678 reports, numbered in order. Its chains are
  divided by `scripts/hadith/lib/shafii-split.mjs`, which reads the wording
  of al-Rabīʿ's chains. Reports no rule divides well go in `OVERRIDES` in
  the converter, keyed by report number. The translation's honorific
  wording ("(RA)", "peace be upon him") becomes the site's symbols through
  `scripts/hadith/lib/honorific-symbols.mjs`. Each symbol follows the
  formula the Arabic prints, and a formula the Arabic lacks is dropped.
  After converting, rebuild with `build-abu-hanifa-mubarak-pages.mjs
  musnad-al-shafii` and then export its JSON.
- **Al-Muntaqā of Ibn al-Jārūd follows the al-Bārūdī edition (Beirut 1988,
  Shamela 13071).** `scripts/hadith/convert-muntaqa-reconciled.mjs "<reconciled
  json>"` applies the source-reconciled file to its `publication-source.json`:
  166 chapters, one per heading the edition prints (bāb, kitāb or a heading
  with neither, kept in `heading`), 28 subject groups in `navigation_groups`,
  and reports 29 and 516, which the earlier source lacked. The subject groups
  are an editorial aid and are always labeled as such; chapter pages name
  their group, heading type and report range, and the front page index is
  grouped. The other reports keep their English and transmitter data; the
  script stops if any text differs from the reconciled file. The builder
  checks that the groups cover every chapter with the declared counts and
  ranges, and `export-compilation-json.mjs` writes this collection's JSON as
  groups of sections with the source references.
- **Collection front pages render through `CollectionFront.astro`.** The
  page reads the title, compiler, lede, actions, chapter index and edition
  notes out of `collection.html` (`src/lib/collection-front.ts`); the HTML's
  own hero, stats and feature sections are no longer shown. Each work's
  design is in `src/data/hadith/collection-identities.ts`: one of four hero
  layouts (portrait, plate, colophon, frontispiece), its palette, pattern,
  era, an account of the work and its edition. A new collection needs an
  entry there, or the build fails. `npm run test:collections` checks that
  every page parses.
- **Musnad Abū Ḥanīfa's front page is painted.** It renders through
  `PaintedFront.astro` (styles `painted-front.css`, filter
  `src/lib/painted-front-filter.ts`) with a painted hero and one painted
  cover per book, listed in `src/data/hadith/musnad-abu-hanifa-covers.ts`.
  The paintings are procedural, not generated: `scripts/hadith/paintings/`
  draws a loose guide per scene (`scenes_a.py`, `scenes_b.py`) and repaints
  it with bristle strokes (`painter.py`). `python
  scripts/hadith/paintings/render.py [name ...]` repaints into
  `public/images/hadith/musnad-abu-hanifa/`; keep `PAINT_JOBS` at 1-3, more
  runs out of memory beside the dev server. Files stay under 400 KB, so
  busy covers drop below JPEG quality 88. `npm run test:collections`
  checks the files and the filter. The page adds two figures through the
  `after-work` slot: `NarrationSpread.astro`, one report from the JSON
  export by id (it fails the build if the chain stops dividing in both
  languages), and `MusnadTransmissionMap.astro`, the timeline of the
  recension from `musnad-abu-hanifa-lineage.ts`.
- **Nine collections are redesigned single-page readers.** Their page is
  `src/data/hadith/pages/<slug>/reader.html` (hero, index, text and notes in
  one document), served by `src/components/hadith/ReaderEdition.astro` at
  `/projects/hadith/collection/<slug>/`. `scripts/hadith/import-reader-renovations.mjs "<folder>"`
  takes a standalone redesign and strips its embedded header, its html/body
  rules and its absolute links; `reader-meta.json` beside it holds the title
  and the counts the cards show. `scripts/hadith/lib/renovated-readers.mjs` lists
  them, and the chapter builder and JSON export skip that list. Their old
  `/chapter/N/` and `/read/` URLs redirect from `public/_redirects`.
  `publication-source.json` stays as the source record but no longer builds
  anything.
- **A collection with no chapters is one page; a collection with chapters
  keeps chapter pages.** `SINGLE_PAGE` in `scripts/hadith/lib/renovated-readers.mjs`
  lists the works that are a single run of narrations (fascicles, notebooks,
  short books). `scripts/hadith/build-single-page-readers.mjs [slug ...]` builds each
  as one reader in the form of Ṣaḥīfat Hammām's, whose stylesheet it reuses:
  every narration in the index, the work's own headings as dividers, edition
  notes on a second tab. It writes `reader.html`, `reader-meta.json` and the
  Astro page, and removes any chapter files. Works with real divisions (a
  musnad by Companion, a sunan by bāb) are built by
  `build-abu-hanifa-mubarak-pages.mjs`, which skips the single-page list. Add
  a new one-chapter work to `SINGLE_PAGE` instead of giving it a chapter page.
  A work whose text has its own headings (sūras, teachers, bābs) is a chapter
  collection, one chapter per heading, however short the chapters are.
- **The shorter 3rd and 4th century works are English-only translations**
  keyed by Shamela page-record serial. `scripts/hadith/convert-translated-treatises.mjs
  "<translations dir>" "<parquet 6 dir>" [slug ...]` joins each to its Arabic
  export (it also looks in the century's `Done` folder) and writes
  `publication-source.json`; `scripts/hadith/lib/translated-treatises.mjs` says what
  each work is, whether it reads as chapters, as one page with its own
  headings between the reports (`record.lead`), or as one undivided text, and
  the group and record counts the builder expects. They have no cover or
  medallion yet: the card shows the shared library image and the empty ring
  until files named for the slug and a `medallion` key are added.
- **`src/data/hadith/json/` holds one bilingual JSON per compilation**, written
  by `scripts/hadith/export-compilation-json.mjs` from the built pages. Rerun it after
  rebuilding a collection. Only the front page reads one: `src/lib/home-corpus.ts`
  takes the narration on its facing-text card from `al-jami-ibn-wahb.json`, and
  the build fails if that entry goes missing.
- **The front page map** draws its coastline from `src/data/site/home-map.json`,
  written by `node scripts/site/build-home-map.mjs "<land-110m.json>"` (Natural
  Earth, world-atlas 2.0.2). Region points are in
  `src/data/hadith/compiler-regions.ts`. The frame stops at Egypt; a collection
  from the Maghrib or al-Andalus fails the build until the frame is widened and
  the script rerun.
- **Hadith artwork is found by file name.** Covers are
  `public/images/hadith/covers/<collection-slug>.webp`, medallions are
  `public/images/hadith/medallions/<compiler>.webp` (the `medallion` key in
  `src/lib/hadith-compilers.ts`), and art that belongs to the `/projects/hadith/` page
  itself is in `public/images/hadith/page/`. `src/lib/hadith-art.ts` resolves
  both and holds the focal points; nothing else builds these paths. Run
  `node scripts/hadith/verify-hadith-art.mjs` after adding or renaming art.
  The front page band uses 128px copies in `medallions-128/`, written by
  `node scripts/hadith/build-medallion-thumbs.mjs`; rerun it after adding or
  replacing a medallion, or the build fails.
- **There is no rijal register.** It was removed on 2026-11-10 and the
  Taqrīb rebuild was dropped for good on 2026-12-16. Transmitter names in the
  collection pages are plain text. Chain items keep a `data-narrator-id`
  attribute from the source data, but nothing reads it.
