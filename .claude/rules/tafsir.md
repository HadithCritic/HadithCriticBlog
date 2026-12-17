---
paths:
  - "src/data/tafsir/**"
  - "scripts/tafsir/**"
  - "src/lib/tafsir-*.ts"
  - "src/lib/home-tafsir*.ts"
  - "src/pages/projects/tafsir/**"
  - "src/pages/projects/tafsir.astro"
---

# Tafsir library

- **Tafsir library (`/projects/tafsir/`) has four commentaries, read one
  verse at a time.** Mujāhid, al-Thawrī and al-Zamakhsharī are editable HTML,
  one file per surah, in `src/data/tafsir/pages/<id>/`, registered in
  `src/data/tafsir/tafsir-editions.ts`; `src/lib/tafsir-edition-html.ts` files each
  `<section class="chapter" data-verses="…">` under its verses, and chapters
  without a verse go to the surah's `general` page. Al-Ṭabarī's al-Fātiḥa is
  hand-edited HTML in `src/data/tafsir/pages/tabari/001/`; his other surahs are
  rendered from `src/data/tafsir/tabari/surahs/NNN.json` by
  `src/lib/tafsir-verse-html.ts`. Those JSON files are read with
  `readFileSync` at build time, not imported. The scripts that write this
  data (`build-tafsir-data.mjs`, `build-tafsir-edition-pages.mjs`,
  `restyle-tafsir-editions.mjs`, `build-tafsir-zamakhshari.mjs`,
  `build-tafsir-coverage.mjs`) read source folders outside the repo; their
  header comments say which. Rerun `build-tafsir-coverage.mjs` after any of
  the others so the front page's progress bars stay true. Ibn Wahb's Tafsīr
  was removed on 2026-11-11. The home page quotes all four commentaries on
  one verse (`FEATURED` in `src/lib/home-tafsir.ts`, now Q 15:87), read from
  these same pages and JSON; the build fails if any of them loses that verse.
