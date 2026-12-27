<p align="center">
  <a href="https://hadithcriticblog.com"><img src="public/og/projects.jpg" alt="HadithCritic: tools for reading transmission" width="100%" /></a>
</p>

# HadithCritic Blog

The source of **[hadithcriticblog.com](https://hadithcriticblog.com)**, an independent site for source-critical study of hadith and early Islamic texts. It holds the published studies, five research projects, their data and images, and the scripts that build them.

---

## What is on the site

### Studies

The articles under `/blogs/` are written in MDX, with isnad diagrams and other figures set directly in the prose. They are grouped in four categories: Origins & Early History, Transmission & Narrators, Theology & Epistemology, and Prophecies & Eschatology.

### Projects

| Project | Address | What it holds |
| :-- | :-- | :-- |
| **Hadith Corpus** | `/projects/hadith/` | Early hadith texts in facing Arabic and English, with chains and page references, sorted into short treatises, single-subject works, hadith notebooks and general collections. No authenticity grades are stored or shown. |
| **Tafsīr** | `/projects/tafsir/` | Four commentaries: Mujāhid, Sufyān al-Thawrī, al-Ṭabarī and al-Zamakhsharī. Mujāhid, al-Thawrī and al-Zamakhsharī are read as books, in the order of the edition or the manuscript; al-Ṭabarī is read verse by verse, in Arabic first. |
| **Qira'at Atlas** | `/projects/qiraat/` | The ten canonical readings compared word by word, colored by regional school, with the English of every form. Menus go to a surah and a verse. Filters narrow the words by reader, transmitter, school, tier, type of variant (meaning, grammar or word form, pronunciation) and skeletal text (rasm), and the places of the general rules of recitation by rule. A walkthrough on the front page shows the filters at work on one verse, and the rules are explained at `/projects/qiraat/rules/`. |
| **History (Tārīkh)** | `/projects/history/` | Early Arabic histories in English, each with its own book page and reader. Eight of nine are open. |
| **ICMA Register** | `/projects/icma/` | The isnād-cum-matn studies on the site: the tradition each one traces, its common link and its date. |

### Other pages

- `/projects/islamic-studies-atlas/`: a map of the modern scholarship and how the works cite each other.
- `/resources/`: a searchable shelf of books, videos, channels, blogs and tools.
- `/youtube/`: every video on the channel, with a chart, filters and a player.
- `/contact/`, `/legal/`, `/rss.xml` and `/llms.txt`.

---

## How it is built

- **[Astro 7](https://astro.build)** with MDX. Every page is prerendered; only `/api/subscribe` runs on demand.
- **No client framework.** There are no `client:*` directives. Pages are HTML with small vanilla scripts, and reading works without JavaScript.
- **Search** runs in the browser over `/search-index.json`, which the build writes from the articles.
- **No database.** Every page is built from files in this repository.
- **Outside services**: [Resend](https://resend.com) for email signup, Web3Forms for the contact form, and YouTube's privacy-enhanced player, which loads only when a video is chosen.
- **Hosting**: Cloudflare Workers, through `@astrojs/cloudflare` and `wrangler.jsonc`.

---

## Repository structure

```text
/
├── public/
│   ├── fonts/             # Self-hosted fonts
│   ├── images/            # Article and project images
│   ├── og/                # Social cards, written by npm run build:og
│   └── _redirects         # Old addresses and where they went
├── scripts/               # Data builders, image builders and audits, by area
│   ├── blog/  hadith/  history/  quran/  tafsir/
│   ├── og/                # Social card builder
│   └── site/              # Build, preview, design audit, project backgrounds
├── src/
│   ├── components/        # By area: article, hadith, history, home, projects,
│   │                      # resources, tafsir, youtube
│   ├── content/articles/  # The studies, in MDX, by category; a study with its
│   │                      # own figures is a folder
│   ├── data/              # Everything the projects are built from
│   ├── layouts/
│   ├── lib/               # Shared code, with unit tests in lib/tests/
│   ├── pages/             # Routes; the projects are under pages/projects/
│   └── styles/
├── tests/                 # Playwright suites
└── vendor/                # A pinned dependency
```

### How a study is put together

Every study shares one frame, so all of them open and close the same way: the width, the title, cover and contents, the section headings, footnotes and bibliography (`src/styles/article.css`), then further reading, topics, the studies on either side and three more from the category (`src/styles/article-end.css`), and the signup band that also closes the front page (`src/components/ClosingBand.astro`). The components are in `src/components/article/shell/`. Everything drawn inside the frame belongs to the study:

```text
src/content/articles/<category>/<number>-<slug>/
├── index.mdx      # The text. Every sentence the reader sees starts here
├── theme.css      # Its colors, set on .hc-article.hc-article--own
└── *.astro        # Its figures, drawn from its own argument
```

- The address stays `/blogs/<category>/<number>-<slug>/`, with or without the folder. After turning a file into a folder, restart the development server.
- A study's styles load only on that study. The site header and footer never take its colors.
- Verses and other source text come from `src/lib/blog-text.ts`, which returns words and links and no design.
- `npm run lint:posts` fails if a study imports from another study, or if one in its own folder imports a shared component.

Studies that are still single `.mdx` files use the older shared components in `src/components/article/` and `src/styles/article-plates.css`. They move one at a time, and a shared component is deleted when the last study using it has moved.

### Where the data lives

| Data | Location | Written by |
| :-- | :-- | :-- |
| Hadith texts | Listed in `src/data/hadith/library.json`, with one JSON file for each in `src/data/hadith/texts/` | `npm run import:hadith -- "<folder>"`, from a folder of reviewed CSV files |
| al-Ṭabarī, Arabic | `src/data/tafsir/tabari/ar/`, one file for each surah | `npm run build:tafsir-arabic -- "<folder>"`, from a folder of CSV files, one for each surah |
| al-Ṭabarī, English | `src/data/tafsir/tabari/surahs/`; al-Fātiḥa in `src/data/tafsir/pages/tabari/001/`, edited by hand and read into `src/data/tafsir/tabari/fatiha.json` | `npm run build:tafsir -- <source.json>`; `npm run build:tafsir-fatiha` |
| Tafsīr al-Thawrī | `src/data/tafsir/commentaries/thawri.json` | `scripts/tafsir/build-tafsir-thawri.mjs` |
| Qira'at | `src/data/quran/qiraat/`, one file for each surah with a difference | `npm run build:qiraat` |
| Words the source catalogs of the Qira'at leave out | `scripts/quran/lib/qiraat-supplement.json`, with the forms, readers and page of each, read into `src/data/quran/qiraat/` by the build | edited by hand |
| Corrections to the source catalogs of the Qira'at | `scripts/quran/lib/qiraat-corrections.mjs`, with the evidence for each, read into `src/data/quran/qiraat/` by the build | edited by hand |
| English of the Qira'at | `src/data/quran/qiraat-english/`, one sentence for each word in the wording of the verse translation, with a slot where its forms differ | edited by hand |
| Skeletal text of the Qira'at | `src/data/quran/qiraat-rasm.json`, the words whose forms differ in the rasm, with what the early codices have | edited by hand |
| General rules of recitation, in words | `src/data/quran/qiraat-rule-texts.ts`, what each rule is, what its ways are called and its pages in al-Nashr | edited by hand |
| General rules of recitation, by verse | `src/data/quran/qiraat-rules/`, every place a rule divides the readers, one file for each surah, and `src/data/quran/qiraat-rules.json`, the totals | `npm run build:qiraat-rules`, from the rules in `scripts/quran/lib/rules/` |
| Histories | `src/data/history/readers/` | `scripts/history/` |
| ICMA studies and the scholarship atlas | `src/data/research/` | edited by hand |
| Resources, project links, policy text | `src/data/site/` | edited by hand |
| YouTube figures | `src/data/site/youtube-meta.json` | `npm run sync:youtube` |

The builders read source files that are not in this repository. Their output is committed, so the site builds without them.

---

## Getting started

You need **Node.js 24 or later** and npm.

```bash
git clone https://github.com/HadithCritic/HadithCriticBlog.git
cd HadithCriticBlog
npm ci
npm run dev
```

Then open **http://127.0.0.1:4321/**. The first start can take a minute or more, and the first visit to a page is slower while Astro compiles it. Press **Ctrl+C** to stop.

Use npm only. The deployment runs `npm ci`, so `package-lock.json` has to stay in step with `package.json`.

### Environment

The site runs locally with no secrets. These are read when present. Both files are ignored by git:

| Variable | File | Used for |
| :-- | :-- | :-- |
| `RESEND_API_KEY`, `RESEND_SEGMENT_ID` | `.dev.vars` | Email signup |
| `YOUTUBE_API_KEY` | `.env` | `npm run sync:youtube` |

### Common problems

- **`package.json` not found**: the terminal is in the wrong folder. Move into `HadithCriticBlog`.
- **Missing modules**: run `npm ci` again. Avoid `npm install --legacy-peer-deps`.
- **Port 4321 is in use**: another copy is running. Stop it before starting a new one.

---

## Commands

| Command | What it does |
| :-- | :-- |
| `npm run dev` | Development server at `http://127.0.0.1:4321` |
| `npm run build` | Build the site to `dist/` |
| `npm run preview` | Serve the built site |
| `npm run validate` | Footnote and study lint, unit tests, tafsir tests, type check, design audit and build |
| `npm run check` | Astro and TypeScript type check |
| `npm run test:lib` | Unit tests in `src/lib/tests/` |
| `npm run test:tafsir` | Tafsīr parser tests |
| `npm run test:design` | Design audit of the source files |
| `npm run lint:footnotes` | Footnote structure across the articles |
| `npm run lint:posts` | Each study draws its own figures and borrows from no other |
| `npm run build:e2e` | Build with draft articles included, for the browser tests |
| `npm run test:e2e` | Playwright suite, against a built site |
| `npm run import:hadith -- "<folder>"` | Import the hadith texts listed in `library.json` from a folder of reviewed CSV files |
| `npm run build:og` | Redraw the social cards |
| `npm run build:qiraat -- <catalog folder> <al-Nashr JSON>` | Rebuild the Qira'at Atlas data |
| `npm run build:qiraat-rules -- <catalog folder>` | Rebuild the places of the general rules, after `build:qiraat` |
| `npm run build:tafsir -- <source.json>` | Rebuild al-Ṭabarī’s English |
| `npm run build:tafsir-arabic -- "<folder>"` | Rebuild al-Ṭabarī’s Arabic. It stops if a letter of the source would be lost |
| `npm run build:tafsir-fatiha` | Read the hand-edited pages on al-Fātiḥa into data |
| `npm run sync:youtube` | Refresh video titles, lengths and view counts |

To run the browser tests, stop the development server first, then:

```bash
npm run build:e2e
npm run test:e2e
```

With the development server running, `node scripts/site/check-contrast.mjs` measures text contrast on the rendered pages. It is not part of `npm run validate`.

---

## Contributing

Corrections, editions and translations are welcome. Open an issue or write through the [contact page](https://hadithcriticblog.com/contact/).

Work happens on `drafts` and is merged to `main`. Pushes and pull requests to either branch run the full set of checks in [ci.yml](.github/workflows/ci.yml). Commit messages follow [Conventional Commits](https://www.conventionalcommits.org).

---

## Deployment

The site deploys to the Cloudflare Worker **`hcb`**. A push to `main` starts one Workers Build, which runs `npm run build` and then `npx wrangler deploy`.

Set `RESEND_API_KEY` and `RESEND_SEGMENT_ID` as Worker secrets. Signup is rate limited by the `SUBSCRIBE_LIMITER` binding in `wrangler.jsonc`.
