---
paths:
  - "src/data/history/**"
  - "scripts/history/**"
  - "src/lib/history-*"
  - "src/lib/home-history.ts"
  - "src/pages/projects/history/**"
  - "src/pages/projects/history.astro"
  - "src/styles/history*.css"
---

# History library

- **History library (`/projects/history/`) reads each book a page at a
  time.** A book's source is one prebuilt fragment,
  `src/data/history/readers/<slug>.html`, which stays a single editable
  document. `src/lib/history-book.ts` cuts it at build time: a short chapter
  is one page, short chapters that follow one another share a page, and a
  long chapter is divided at its own headings (years, accounts, entries) or,
  where it has none, between paragraphs. Each book has a title page
  (`history/[book]/index.astro`) whose contents follow `data-layout` (annals
  list years under reigns, reports show report numbers, and so on) and
  reading pages (`history/[book]/[page].astro`). A page's slug is the id it
  starts at in the fragment, so old `#anchor` links to the title page are
  forwarded through `[book]/anchors.json`. The paging limits are constants at
  the top of `history-book.ts`; after changing them or a fragment, run
  `node --experimental-strip-types scripts/history/verify-history-books.mjs`, which
  fails if any word or note is lost. These pages are set in Source Serif 4
  (self-hosted in `src/styles/global.css`) because Newsreader draws ī with a dot under its
  macron.
