/* The front page open source figures: the src/data folders as a tree with
   their file counts, and the three setup tabs (read the data, run the site,
   cite a source), whose sample record and citation are read from one hadith
   text. Every count is read from disk at build time. Build time only. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import packageJson from '../../package.json';
import { LIBRARY_TEXTS, textHref } from './hadith-library';
import { prepareText, type TextFile } from './hadith-text';

export const GITHUB_REPO = 'https://github.com/HadithCritic/HadithCriticBlog';
const SITE = 'https://hadithcriticblog.com';
const DATA_DIR = 'src/data';

/* The report the "Read the data" and "Cite a source" tabs show. Any numbered
   report of a text read on one page will build. */
const SAMPLE = { slug: 'nuskhat-waki-an-al-amash', id: '1-1' };

/* What each folder holds. Every top-level folder needs a line, so a new area
   cannot appear in the tree unexplained; a subfolder without one shows only
   its count. */
const NOTES: Record<string, string> = {
  hadith: 'The hadith texts, the list of them and the regions of their compilers.',
  'hadith/texts': 'One bilingual JSON file per text, every report in Arabic and English.',
  tafsir: 'The four commentaries on the Qur\'an and the registry that lists them.',
  'tafsir/pages': 'Al-Zamakhsharī, one HTML file per surah, and al-Ṭabarī on al-Fātiḥa, one per verse.',
  'tafsir/commentaries': 'Mujāhid and al-Thawrī, one JSON file each, every report in Arabic and English.',
  'tafsir/tabari': 'Al-Ṭabarī on every other surah, one JSON file each.',
  history: 'The history library: the books it holds and their readers.',
  'history/readers': 'Each book as one prebuilt, editable HTML document.',
  quran: 'Surah names, their English senses and the verse text.',
  research: 'The academic studies, the ICMA families and the research graph.',
  blog: 'Artwork and crops for the studies.',
  site: 'Front page data: the map coastline, the YouTube snapshot and the resources catalogue.',
};

export interface TreeNode {
  path: string;
  name: string;
  files: number;
  note: string | null;
  children: TreeNode[];
}

export interface SetupStep {
  text: string;
  code: string | null;
}

export interface SetupTab {
  id: string;
  label: string;
  steps: SetupStep[];
  /** A block shown after the steps: what the last step prints or gives. */
  result: { label: string; text: string } | null;
}

export interface OpenSourceFigure {
  repo: string;
  tree: TreeNode[];
  files: number;
  tabs: SetupTab[];
}

const fail = (message: string): never => {
  throw new Error(`Front page open source: ${message}`);
};

const root = (path: string) => resolve(process.cwd(), path);

function countFiles(dir: string): number {
  return readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) => total + (entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1),
    0,
  );
}

const subfolders = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

function node(path: string, depth: number): TreeNode {
  const dir = root(`${DATA_DIR}/${path}`);
  const note = NOTES[path] ?? (depth === 0 ? fail(`src/data/${path} has no line in NOTES (home-open-source.ts).`) : null);
  return {
    path,
    name: path.split('/').pop() ?? path,
    files: countFiles(dir),
    note,
    children: depth === 0 ? subfolders(dir).map((name) => node(`${path}/${name}`, 1)) : [],
  };
}

function runTab(): SetupTab {
  const nodeVersion = packageJson.engines?.node ?? fail('package.json gives no Node version.');
  const dir = GITHUB_REPO.split('/').pop();
  return {
    id: 'run',
    label: 'Run the site',
    steps: [
      { text: 'Clone the repository.', code: `git clone ${GITHUB_REPO}.git` },
      { text: `Install the packages with Node ${nodeVersion.replace('>=', '')} or later.`, code: `cd ${dir} && npm install` },
      { text: 'Start the dev server; it serves on 127.0.0.1:4321.', code: 'npm run dev' },
    ],
    result: null,
  };
}

function setupTabs(): SetupTab[] {
  const { slug, id } = SAMPLE;
  const jsonPath = `${DATA_DIR}/hadith/texts/${slug}.json`;
  const text = LIBRARY_TEXTS.find((item) => item.slug === slug) ?? fail(`${slug} is not in the hadith library.`);
  const file = JSON.parse(readFileSync(root(jsonPath), 'utf8')) as TextFile;
  const raw = file.sections.flatMap((section) => section.records).find((record) => record.id === id);
  const record = prepareText(file).sections.flatMap((section) => section.records).find((item) => item.id === id);
  if (text.long || !raw || !record?.n || !record.page) return fail(`${slug} ${id} is missing, or has no number or page.`);

  return [
    {
      id: 'data',
      label: 'Read the data',
      steps: [
        { text: `Every hadith text is one JSON file, ${LIBRARY_TEXTS.length} in all, in`, code: `${DATA_DIR}/hadith/texts/` },
        { text: `Reports sit in sections, each with its isnad and matn in Arabic and English. ${text.title} has ${text.reports}:`, code: `jq '.sections[].records[] | select(.id == "${id}")' ${jsonPath}` },
      ],
      result: { label: 'Output', text: JSON.stringify(raw, null, 2) },
    },
    runTab(),
    {
      id: 'cite',
      label: 'Cite a source',
      steps: [
        { text: 'Each file names its edition, and each report carries its number and page there.', code: `no. ${record.n}, p. ${record.page}` },
        { text: 'Cite those, and link the report on its page.', code: null },
      ],
      result: {
        label: 'Citation',
        text: `${file.edition.en} No. ${record.n}, p. ${record.page}. HadithCritic, ${SITE}${textHref(slug)}#${record.anchor}`,
      },
    },
  ];
}

export function openSourceFigure(): OpenSourceFigure {
  const dataDir = root(DATA_DIR);
  if (!statSync(dataDir).isDirectory()) fail('src/data is missing.');
  const tree = subfolders(dataDir).map((name) => node(name, 0));
  return {
    repo: GITHUB_REPO,
    tree,
    files: tree.reduce((total, folder) => total + folder.files, 0),
    tabs: setupTabs(),
  };
}
