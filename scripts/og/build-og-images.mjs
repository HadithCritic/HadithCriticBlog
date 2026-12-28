/**
 * Render the site's 1200 × 630 JPEG share images at build time.
 * Run npm run build:og for all cards, or pass a filename to preview a single card.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { CATEGORIES } from '../../src/lib/categories.ts';
import { openReaders } from '../../src/data/history/history.ts';
import { loadArticles, loadLibrary } from './data.mjs';
import { createStampRenderer } from './kit.mjs';

const OUT = path.resolve('public/og');
const surahs = JSON.parse(fs.readFileSync('src/data/quran/quran-sura-names.json', 'utf8'));
const { texts } = loadLibrary();
const cards = [];

function add(file, route, title, section, subtitle, art) {
  cards.push({ file: file + '.jpg', route, title, section, subtitle, art });
}
function textOnly(value) {
  return String(value ?? '')
    .replace(/\([\s\p{Script=Arabic}\p{M}]+\)/gu, '')
    .replace(/\p{Script=Arabic}+/gu, '')
    .replace(/\s+([,:.;!?])/gu, '$1')
    .replace(/\s+/gu, ' ')
    .trim();
}

add('default', '/', 'Tracing the origins of early traditions', 'Home', 'Independent historical research on hadith and its transmission');
add('blogs', '/blogs', 'Studies and Essays', 'Blog', 'Historical criticism of hadith and early Islamic traditions');
add('projects', '/projects', 'Research Projects', 'Projects', 'Textual archives, research tools, and reading editions');
add('resources', '/resources', 'Resources', 'Resources', 'References, datasets, and further reading');
add('youtube', '/youtube', 'HadithCritic on YouTube', 'Video', 'Lectures and debates on hadith and the Qur’an');
add('contact', '/contact', 'Contact HadithCritic', 'Contact', 'Corrections, questions, and correspondence');
add('legal', '/legal', 'Privacy and Terms', 'Site policy', 'How HadithCritic handles site use and visitor data');
add('brand', '/brand', 'HadithCritic Brand Guide', 'Brand', 'The visual identity and its downloadable assets');
add('hadith', '/projects/hadith', 'The Hadith Corpus', 'Source library', 'Early collections in Arabic and English');
add('hadith-search', '/projects/hadith/search', 'Search the Hadith Corpus', 'Source library', 'Find reports by wording, chain, or edition number');
add('history', '/projects/history', 'The First Histories', 'History', 'Early Islamic chronicles, genealogies, and accounts');
add('tafsir', '/projects/tafsir', 'Tafsīr Library', 'Qur’anic commentary', 'Read early Qur’anic commentaries verse by verse');
add('atlas', '/projects/islamic-studies-atlas', 'Islamic Studies Atlas', 'Research', 'Trace works, scholars, and their citations');
add('icma', '/projects/icma', 'The ICMA Register', 'Research', 'Isnād-cum-matn studies and their findings');
add('qiraat', '/projects/qiraat', 'Qirāʾāt Atlas', 'Canonical readings', 'Explore the ten canonical readings of the Qur’an');
add('qiraat-rules', '/projects/qiraat/rules', 'Rules of Recitation', 'Qirāʾāt Atlas', 'General rules across the canonical readings');
add('variants', '/projects/variants', 'Qur’an Variants Atlas', 'Textual variants', 'Readings, manuscript evidence, and source references');

for (const { name, slug } of CATEGORIES) {
  add(`category/${slug}`, `/blogs/category/${slug}`, name, 'Research branch', 'Studies and essays from HadithCritic');
}
for (const { id, title, category } of loadArticles()) {
  add(`article/${id}`, `/blogs/${id}`, title, 'Study', category);
}
for (const { slug, title, compiler } of texts) {
  const painting = `public/images/hadith-paintings/${slug}.webp`;
  add(`hadith/${slug}`, `/projects/hadith/${slug}`, title, 'Hadith corpus', compiler, fs.existsSync(painting) ? painting : undefined);
}
for (const { source } of openReaders) {
  add(`history/${source.reader.slug}`, `/projects/history/${source.reader.slug}`, source.title, 'History reader', source.author);
}
for (const [slug, title] of [
  ['mujahid', 'Tafsīr Mujāhid'],
  ['thawri', 'Tafsīr Sufyān al-Thawrī'],
  ['zamakhshari', 'Al-Kashshāf'],
]) {
  add(`tafsir/${slug}`, `/projects/tafsir/${slug}`, title, 'Tafsīr library', 'Qur’anic commentary');
}
add('tafsir/kashshaf-preface', '/projects/tafsir/zamakhshari/preface', 'Preface to Al-Kashshāf', 'Tafsīr library', 'Al-Zamakhsharī’s introduction');
for (const { n, latin } of surahs) {
  add(`qiraat/surah-${n}`, `/projects/qiraat/${n}`, latin, 'Qirāʾāt Atlas', `Surah ${n} · Canonical readings`);
  add(`variants/surah-${n}`, `/projects/variants/${n}`, latin, 'Qur’an Variants Atlas', `Surah ${n} · Textual variants`);
  // Shared by the commentaries on the same chapter. Metadata still cites the individual work and verse.
  add(`tafsir/surah-${n}`, `/projects/tafsir/tabari/${n}`, latin, 'Tafsīr library', `Surah ${n} · Qur’anic commentary`);
}

// After an interrupted rendering pass, reindex the existing complete JPEG set.
const indexOnly = process.argv[2] === '--index-only';
const only = indexOnly ? undefined : process.argv[2];
const chosen = only ? cards.filter(({ file }) => file === only || (only.endsWith('/') && file.startsWith(only))) : cards;
if (!chosen.length) throw new Error(`No card matches ${only}.`);
const render = indexOnly ? null : await createStampRenderer();
const routes = {};
let bytes = 0;
for (const card of chosen) {
  const output = path.join(OUT, card.file);
  const jpeg = indexOnly
    ? fs.readFileSync(output)
    : await render({ ...card, title: textOnly(card.title), subtitle: textOnly(card.subtitle) });
  if (indexOnly) {
    const { width, height, format } = await sharp(jpeg).metadata();
    if (width !== 1200 || height !== 630 || format !== 'jpeg') throw new Error(`Invalid existing card: ${card.file}`);
  } else {
    fs.mkdirSync(path.dirname(output), { recursive: true });
    if (!fs.existsSync(output) || !fs.readFileSync(output).equals(jpeg)) fs.writeFileSync(output, jpeg);
  }
  const revision = createHash('sha256').update(jpeg).digest('hex').slice(0, 12);
  routes[card.route] = `/og/${card.file}?v=${revision}`;
  bytes += jpeg.length;
  console.log(`  ${card.file} ${Math.round(jpeg.length / 1024)} KB`);
}

// Publish each revision only after all selected cards passed the layout and image build.
const manifest = 'src/lib/og-cards.ts';
const currentRoutes = new Set(cards.map(({ route }) => route));
const previous = only && fs.existsSync(manifest)
  ? Object.fromEntries(Object.entries((await import('../../src/lib/og-cards.ts')).DESTINATION_CARDS).filter(([route]) => currentRoutes.has(route)))
  : {};
const sortedRoutes = Object.fromEntries(Object.entries({ ...previous, ...routes }).sort(([a], [b]) => a.localeCompare(b, 'en')));
const slugs = texts.map(({ slug }) => slug).filter((slug) => Object.hasOwn(sortedRoutes, `/projects/hadith/${slug}`)).sort();
fs.writeFileSync(manifest, `// Generated by scripts/og/build-og-images.mjs. Do not edit by hand.
export const HADITH_CARDS: ReadonlySet<string> = new Set(${JSON.stringify(slugs)});
export const DESTINATION_CARDS: Readonly<Record<string, string>> = ${JSON.stringify(sortedRoutes, null, 2)};
`);
console.log(`\n${chosen.length} cards, ${(bytes / 1024 / 1024).toFixed(1)} MB total`);
