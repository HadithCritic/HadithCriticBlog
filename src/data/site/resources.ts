/* The resources catalog: every link on /resources, which draws each entry as a
   spine on a shelf (src/lib/resource-shelf.ts). The brand colors, art and calls
   to action were for the front page's resources section and are not drawn now. */

/** When the page, video and post counts (`extent`) were last taken. */
export const COUNTED_ON = { iso: '2026-12-21', text: 'December 21, 2026' } as const;

/* A site's own colors, sampled from its logo or cover. Every ink/background and
   ink/accent pair clears WCAG AA, so the tiles are fixed-color. */
export type Brand = { bg: string; ink: string; accent: string; logo?: string; shape?: 'app' };

/* Art built into a feature card: a wide image on its own layer, faded into the card's ground. */
export type Art = { src: string };

export type Resource = {
  title: string;
  description: string;
  /** A page of this site starts with a slash; everything else is a full address. */
  href: string;
  tag: 'PDF' | 'GitBook' | 'Video' | 'Channel' | 'Blog' | 'Tool';
  /** A film's running time, or where the entry is found; the address when left out. */
  meta?: string;
  /** A shorter title for the spine on the shelf. */
  spine?: string;
  /** How much there is: pages of a GitBook, videos on a channel, posts on a blog.
      Books give `pages` and films their running time. */
  extent?: number;
  cover?: string;
  pages?: number;
  brand?: Brand;
  art?: Art;
  cta?: string;
};

export type Category = {
  id: string;
  title: string;
  /** The section's name on its filter and on the edge of the shelf. */
  label: string;
  /** A fact about the whole section, set once beside its title. */
  note: string;
  items: Resource[];
};

const logo = (name: string) => `/images/resources/logos/${name}.webp`;
const cover = (name: string) => `/images/resources/covers/${name}.webp`;
const art = (name: string) => `/images/resources/art/${name}.webp`;

const BRANDS = {
  // WikiSubmission's front page: warm near-black with a tan accent, sampled from the live page.
  // The app is set on the black of its icon, and the Discord server takes its indigo and
  // neon violet from its banner.
  wikisubmission: { bg: '#14110e', ink: '#eee4d0', accent: '#d4a373', logo: logo('wikisubmission') },
  wikisubmissionApp: { bg: '#070606', ink: '#f1ece2', accent: '#d4a373', logo: logo('wikisubmission-app'), shape: 'app' },
  discord19: { bg: '#0f0630', ink: '#f6f1ff', accent: '#c9a2ff', logo: logo('discord-19') },
  // Books take their grounds from the cover: the teal-blue of the Final Testament,
  // the navy of Visual Presentation, the paper gray of a line-printer sheet, the deep green of
  // Quran, Hadith and Islam.
  finalTestament: { bg: '#075e80', ink: '#f2fafd', accent: '#bfe6f5' },
  visualPresentation: { bg: '#061a35', ink: '#eaf0fb', accent: '#a7c0f2' },
  computerSpeaks: { bg: '#dfe2e0', ink: '#15171a', accent: '#2f5d3a' },
  quranHadithIslam: { bg: '#0f1f1e', ink: '#ecf1ee', accent: '#c5d0cc' }
} satisfies Record<string, Brand>;

export const RESOURCE_CATEGORIES: Category[] = [
  {
    id: 'pdfs',
    title: 'Books by Rashad Khalifa',
    label: 'Books',
    note: 'PDFs in the WikiSubmission library',
    items: [
      { title: 'Quran: The Final Testament', spine: 'The Final Testament', description: 'An English translation of the Quran, with appendices on its mathematical structure.', href: 'https://library.wikisubmission.org/file/books/quran-the-final-testament', tag: 'PDF', cover: cover('final-testament'), pages: 560, brand: BRANDS.finalTestament },
      { title: 'Visual Presentation of the Miracle', spine: 'Visual Presentation', description: 'An illustrated guide to the mathematical patterns in the Quran.', href: 'https://library.wikisubmission.org/file/books/visual-presentation-of-the-miracle', tag: 'PDF', cover: cover('visual-presentation'), pages: 252, brand: BRANDS.visualPresentation },
      { title: 'The Computer Speaks', description: 'A computer-assisted study of the Quran’s mathematical structure.', href: 'https://library.wikisubmission.org/file/books/the-computer-speaks', tag: 'PDF', cover: cover('computer-speaks'), pages: 280, brand: BRANDS.computerSpeaks },
      { title: 'Quran, Hadith and Islam', description: 'A critique of the authority of hadith, argued from the Quran.', href: 'https://library.wikisubmission.org/file/books/quran-hadith-and-islam-original', tag: 'PDF', cover: cover('quran-hadith-islam'), pages: 92, brand: BRANDS.quranHadithIslam }
    ]
  },
  {
    id: 'gitbooks',
    title: 'GitBooks',
    label: 'GitBooks',
    note: 'Online books, most of them by QuranTalk',
    items: [
      { title: 'Problematic Sahih Hadith', description: 'Widely accepted hadiths, and where they contradict the Quran.', href: 'https://qurantalk.gitbook.io/problematic-sahih-hadith/', tag: 'GitBook', extent: 491 },
      { title: 'Hadith Refutation', description: 'The textual and theological case against the authority of hadith.', href: 'https://qurantalk.gitbook.io/hadith-refutation/', tag: 'GitBook', extent: 58 },
      { title: 'Quran Initial Count', description: 'Numerical patterns and structure in the text of the Quran.', href: 'https://qurantalk.gitbook.io/quran-initial-count/', tag: 'GitBook', extent: 51 },
      { title: 'Problems in Christianity', description: 'Inconsistencies in Christian theology, seen from the Quran.', href: 'https://qurantalk.gitbook.io/problems-in-christianity/', tag: 'GitBook', extent: 277 },
      { title: 'False Verses', description: 'Verses wrongly attributed to revelation.', href: 'https://qurantalk.gitbook.io/false-verses/', tag: 'GitBook', extent: 49 },
      { title: 'Muhammad Was Not Illiterate', description: 'Historical and linguistic evidence against the tradition that the Prophet could not read.', href: 'https://qurantalk.gitbook.io/muhammad-was-not-illiterate/', tag: 'GitBook', extent: 30 },
      { title: 'Shahada', description: 'The testimony of faith, and how it changed in Islamic tradition.', href: 'https://qurantalk.gitbook.io/shahada/', tag: 'GitBook', extent: 31 },
      { title: 'Salat', description: 'Prayer and worship according to the Quran.', href: 'https://qurantalk.gitbook.io/salat/', tag: 'GitBook', extent: 45 },
      { title: 'Rashad Khalifa Archive', description: 'Audio and video of Rashad Khalifa’s lectures.', href: 'https://rashad-khalifa-audios-and-videos.gitbook.io/rashad-khalifa-audios-and-videos', tag: 'GitBook', extent: 150 },
      { title: 'Dietary Prohibitions', description: 'Which foods the Quran permits and which it forbids.', href: 'https://qurantalk.gitbook.io/dietary-prohibitions/', tag: 'GitBook', extent: 26 },
      { title: 'Sunni Idol Worship', description: 'Practices of veneration that contradict the monotheism of the Quran.', href: 'https://qurantalk.gitbook.io/sunni-idol-worship', tag: 'GitBook', extent: 38 }
    ]
  },
  {
    id: 'featured',
    title: 'Documentaries',
    label: 'Documentaries',
    note: 'On the Submission Archives channel',
    items: [
      { title: 'Code 19: A First Look', description: 'An introduction to the mathematical miracle of the Quran.', href: 'https://www.youtube.com/watch?v=4TUYIuxkAmQ', tag: 'Video', meta: '44:25' },
      { title: 'The Basmala: Evidence of God’s Design', spine: 'The Basmala', description: 'The mathematical structure of the Basmala.', href: 'https://www.youtube.com/watch?v=c-DepvPR-CI', tag: 'Video', meta: '17:17' },
      { title: 'The Ha Mim Pattern: Proof of the Divine', spine: 'The Ha Mim Pattern', description: 'Numerical patterns in the chapters that open with Ha Mim.', href: 'https://www.youtube.com/watch?v=upWxuDwXB3Y', tag: 'Video', meta: '17:13' },
      { title: 'The Divine Firewall: Code 19 Explained', spine: 'The Divine Firewall', description: 'Code 19 as protection against corruption of the text.', href: 'https://www.youtube.com/watch?v=nO5ikXuDRV8', tag: 'Video', meta: '23:04' },
      { title: 'Proof of Rashad Khalifa', description: 'The documentary evidence for Rashad Khalifa as a messenger.', href: 'https://www.youtube.com/watch?v=BPDkEZoUyXE', tag: 'Video', meta: '1:32:46' }
    ]
  },
  {
    id: 'youtube',
    title: 'Channels',
    label: 'Channels',
    note: 'On YouTube',
    items: [
      { title: 'HadithCritic', description: 'Investigations of hadith reports, lectures on the Quran and recorded debates.', href: '/youtube/', tag: 'Channel', meta: 'On this site' },
      { title: 'QuranTalk', description: 'Talks on interpreting the Quran and living by it.', href: 'https://www.youtube.com/@QuranTalk/videos', tag: 'Channel', extent: 377 },
      { title: 'Submission Archives', description: 'Recorded lectures and documentaries on Submission.', href: 'https://www.youtube.com/@SubmissionArchives/videos', tag: 'Channel', extent: 228 },
      { title: 'Submitters Collective', description: 'Community videos on following the Quran alone.', href: 'https://www.youtube.com/@SubmittersCollective', tag: 'Channel', extent: 120 },
      { title: 'God Alone', description: 'Videos on the strict monotheism of the Quran.', href: 'https://www.youtube.com/@godalone7427', tag: 'Channel', extent: 13 },
      { title: 'Quran Study', description: 'Study sessions that go through the Quran verse by verse.', href: 'https://www.youtube.com/@QuranStudyArchive/videos', tag: 'Channel', extent: 170 },
      { title: 'QuranicLabs', description: 'Numerical patterns and structure in the Quran.', href: 'https://www.youtube.com/@QuranicLabs19', tag: 'Channel', extent: 38 }
    ]
  },
  {
    id: 'blogs',
    title: 'Blogs',
    label: 'Blogs',
    note: 'Essays, studies and reflections',
    items: [
      { title: 'HadithCritic', description: 'Studies of hadith reports, their chains and their history.', href: '/blogs/', tag: 'Blog', meta: 'On this site' },
      { title: 'Submission to God', description: 'Essays and practical guidance on living by the Quran.', href: 'https://submissiontogod.wordpress.com/', tag: 'Blog', extent: 48 },
      { title: 'QuranTalk Blog', description: 'Posts on interpreting the Quran and on current questions.', href: 'https://qurantalkblog.com/', tag: 'Blog', extent: 1628 },
      { title: 'EJ The Submitter', description: 'Personal reflections from a Quran-alone reader.', href: 'https://medium.com/@dutchkickboxing1on1', tag: 'Blog' },
      { title: 'Team Asset', description: 'Personal reflections that connect the Quran to the human being.', href: 'https://medium.com/@team.19.asset', tag: 'Blog' }
    ]
  },
  {
    id: 'apps',
    title: 'Tools and community',
    label: 'Tools',
    note: 'To read, search and discuss the Quran',
    items: [
      { title: 'WikiSubmission', description: 'Read, search and study Quran: The Final Testament online, from the WikiSubmission nonprofit.', href: 'https://wikisubmission.org/', tag: 'Tool', brand: BRANDS.wikisubmission, art: { src: art('wikisubmission-bg') }, meta: 'wikisubmission.org', cta: 'Open the website' },
      { title: 'WikiSubmission App', description: 'Quran: The Final Testament on iOS in more than ten languages, with bookmarks, notes, audio recitations and search.', href: 'https://apps.apple.com/us/app/wikisubmission/id6444260632', tag: 'Tool', brand: BRANDS.wikisubmissionApp, art: { src: art('wikisubmission-app') }, meta: 'App Store, iOS', cta: 'View on the App Store' },
      { title: '19 - Submission Server', description: 'The Discord community for studying and discussing the Quran and Submission.', href: 'https://discord.gg/SubmissionServer', tag: 'Tool', brand: BRANDS.discord19, art: { src: art('discord-19') }, meta: 'Discord', cta: 'Join the server' }
    ]
  }
];

/** One section of the catalog by id; a missing one fails the build. */
export function resourceCategory(id: string): Category {
  const category = RESOURCE_CATEGORIES.find((entry) => entry.id === id);
  if (!category) throw new Error(`Resources: no section "${id}" in src/data/site/resources.ts.`);
  return category;
}
