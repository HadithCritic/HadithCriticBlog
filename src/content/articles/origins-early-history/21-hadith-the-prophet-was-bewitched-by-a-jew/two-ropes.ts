/**
 * Where everything sits in TwoRopes.astro: one drawing for a wide column and
 * one for a phone, which is a second layout rather than the first one shrunk.
 */

export interface Person {
  id: string;
  /** What a screen reader hears. */
  name: string;
  x: number;
  y: number;
  scale?: number;
  tight?: boolean;
  label: { x: number; y: number; anchor: 'start' | 'middle' | 'end'; lines: [text: string, size?: 'big' | 'small'][] };
}

export interface Length {
  from: string;
  to: string;
  d: string;
  thin?: boolean;
}

export interface Layout {
  name: 'wide' | 'narrow';
  width: number;
  height: number;
  /** The beam both ropes are tied to. */
  beam: { x: number; y: number; width: number };
  people: Person[];
  lengths: Length[];
  contact: { d: string; x: number; y: number; lines: string[] };
  tiers: { y: number; lines: string[] }[];
}

const wide: Layout = {
  name: 'wide',
  width: 1000,
  height: 690,
  beam: { x: 230, y: 54, width: 740 },
  people: [
    { id: 'aisha', name: 'ʿĀʾisha', x: 400, y: 140, label: { x: 432, y: 146, anchor: 'start', lines: [['ʿĀʾisha']] } },
    { id: 'urwa', name: 'ʿUrwa b. al-Zubayr', x: 400, y: 226, label: { x: 432, y: 232, anchor: 'start', lines: [['ʿUrwa b. al-Zubayr']] } },
    { id: 'hisham', name: 'Hishām b. ʿUrwa', x: 400, y: 330, scale: 2.1, tight: true, label: { x: 352, y: 300, anchor: 'end', lines: [['Hishām', 'big'], ['b. ʿUrwa', 'big'], ['family dossier', 'small']] } },
    { id: 'yahya', name: 'Yaḥyā, Aḥmad 24237', x: 256, y: 480, scale: 0.8, label: { x: 232, y: 476, anchor: 'end', lines: [['Yaḥyā'], ['Aḥmad 24237', 'small']] } },
    { id: 'hammad', name: 'Ḥammād b. Usāma', x: 400, y: 480, scale: 0.8, label: { x: 420, y: 476, anchor: 'start', lines: [['Ḥammād'], ['b. Usāma']] } },
    { id: 'numayr', name: 'Ibn Numayr, Aḥmad 24300', x: 544, y: 480, scale: 0.8, label: { x: 566, y: 476, anchor: 'start', lines: [['Ibn Numayr'], ['Aḥmad 24300', 'small']] } },
    { id: 'canon', name: 'al-Bukhārī and Muslim', x: 400, y: 612, label: { x: 400, y: 652, anchor: 'middle', lines: [['Bukhārī / Muslim'], ['canonical spread', 'small']] } },
    { id: 'zayd', name: 'Zayd b. Arqam', x: 800, y: 140, label: { x: 832, y: 140, anchor: 'start', lines: [['Zayd b. Arqam'], ['Kūfan authority', 'small']] } },
    { id: 'yazid', name: 'Yazīd b. Ḥayyān', x: 800, y: 226, label: { x: 832, y: 232, anchor: 'start', lines: [['Yazīd b. Ḥayyān']] } },
    { id: 'amash', name: 'al-Aʿmash', x: 800, y: 330, scale: 2.1, tight: true, label: { x: 850, y: 328, anchor: 'start', lines: [['al-Aʿmash', 'big'], ['Kūfan common link', 'small']] } },
    { id: 'muawiya', name: 'Abū Muʿāwiya', x: 800, y: 480, label: { x: 832, y: 486, anchor: 'start', lines: [['Abū Muʿāwiya']] } },
    { id: 'kufan', name: 'Aḥmad, al-Nasāʾī and al-Ṭabarānī', x: 800, y: 612, label: { x: 800, y: 652, anchor: 'middle', lines: [['Aḥmad / Nasāʾī / Ṭabarānī']] } },
  ],
  lengths: [
    { from: 'event', to: 'aisha', d: 'M400 66C395 92 396 118 400 140' },
    { from: 'aisha', to: 'urwa', d: 'M400 140C404 168 404 200 400 226' },
    { from: 'urwa', to: 'hisham', d: 'M400 226C396 260 396 300 400 330' },
    { from: 'hisham', to: 'yahya', d: 'M400 330C350 390 260 400 256 480', thin: true },
    { from: 'hisham', to: 'hammad', d: 'M400 330C403 385 401 440 400 480', thin: true },
    { from: 'hisham', to: 'numayr', d: 'M400 330C450 390 540 400 544 480', thin: true },
    { from: 'yahya', to: 'canon', d: 'M256 480C252 540 360 560 400 612', thin: true },
    { from: 'hammad', to: 'canon', d: 'M400 480C399 530 398 580 400 612', thin: true },
    { from: 'numayr', to: 'canon', d: 'M544 480C548 540 440 560 400 612', thin: true },
    { from: 'event', to: 'zayd', d: 'M800 66C804 92 803 118 800 140' },
    { from: 'zayd', to: 'yazid', d: 'M800 140C796 168 796 200 800 226' },
    { from: 'yazid', to: 'amash', d: 'M800 226C804 260 803 300 800 330' },
    { from: 'amash', to: 'muawiya', d: 'M800 330C797 380 796 430 800 480' },
    { from: 'muawiya', to: 'kufan', d: 'M800 480C804 530 803 580 800 612' },
  ],
  contact: { d: 'M442 330H758', x: 600, y: 312, lines: ['historical contact problem,', 'not an attested isnād'] },
  tiers: [
    { y: 146, lines: ['Companion', 'authority'] },
    { y: 322, lines: ['Second-century', 'bottleneck'] },
    { y: 486, lines: ['Transmitters'] },
    { y: 618, lines: ['Compilers'] },
  ],
};

const narrow: Layout = {
  name: 'narrow',
  width: 360,
  height: 770,
  beam: { x: 40, y: 44, width: 300 },
  people: [
    { id: 'aisha', name: 'ʿĀʾisha', x: 116, y: 116, label: { x: 138, y: 121, anchor: 'start', lines: [['ʿĀʾisha']] } },
    { id: 'urwa', name: 'ʿUrwa b. al-Zubayr', x: 116, y: 196, label: { x: 138, y: 194, anchor: 'start', lines: [['ʿUrwa'], ['b. al-Zubayr']] } },
    { id: 'hisham', name: 'Hishām b. ʿUrwa', x: 116, y: 346, scale: 1.7, tight: true, label: { x: 82, y: 336, anchor: 'end', lines: [['Hishām', 'big'], ['b. ʿUrwa', 'big'], ['family', 'small'], ['dossier', 'small']] } },
    { id: 'yahya', name: 'Yaḥyā, Aḥmad 24237', x: 44, y: 490, scale: 0.8, label: { x: 44, y: 522, anchor: 'middle', lines: [['Yaḥyā'], ['Aḥmad', 'small'], ['24237', 'small']] } },
    { id: 'hammad', name: 'Ḥammād b. Usāma', x: 116, y: 530, scale: 0.8, label: { x: 116, y: 562, anchor: 'middle', lines: [['Ḥammād'], ['b. Usāma']] } },
    { id: 'numayr', name: 'Ibn Numayr, Aḥmad 24300', x: 188, y: 490, scale: 0.8, label: { x: 190, y: 522, anchor: 'middle', lines: [['Ibn Numayr'], ['Aḥmad', 'small'], ['24300', 'small']] } },
    { id: 'canon', name: 'al-Bukhārī and Muslim', x: 116, y: 670, label: { x: 116, y: 708, anchor: 'middle', lines: [['Bukhārī / Muslim'], ['canonical spread', 'small']] } },
    { id: 'zayd', name: 'Zayd b. Arqam', x: 266, y: 116, label: { x: 288, y: 102, anchor: 'start', lines: [['Zayd'], ['b. Arqam'], ['Kūfan', 'small'], ['authority', 'small']] } },
    { id: 'yazid', name: 'Yazīd b. Ḥayyān', x: 266, y: 196, label: { x: 288, y: 194, anchor: 'start', lines: [['Yazīd'], ['b. Ḥayyān']] } },
    { id: 'amash', name: 'al-Aʿmash', x: 266, y: 346, scale: 1.7, tight: true, label: { x: 288, y: 384, anchor: 'start', lines: [['al-Aʿmash', 'big'], ['Kūfan', 'small'], ['common', 'small'], ['link', 'small']] } },
    { id: 'muawiya', name: 'Abū Muʿāwiya', x: 266, y: 510, label: { x: 288, y: 508, anchor: 'start', lines: [['Abū'], ['Muʿāwiya']] } },
    { id: 'kufan', name: 'Aḥmad, al-Nasāʾī and al-Ṭabarānī', x: 266, y: 670, label: { x: 266, y: 708, anchor: 'middle', lines: [['Aḥmad / Nasāʾī'], ['Ṭabarānī']] } },
  ],
  lengths: [
    { from: 'event', to: 'aisha', d: 'M116 52C113 74 113 96 116 116' },
    { from: 'aisha', to: 'urwa', d: 'M116 116C119 144 119 170 116 196' },
    { from: 'urwa', to: 'hisham', d: 'M116 196C112 250 113 300 116 346' },
    { from: 'hisham', to: 'yahya', d: 'M116 346C100 410 46 420 44 490', thin: true },
    { from: 'hisham', to: 'hammad', d: 'M116 346C118 410 117 470 116 530', thin: true },
    { from: 'hisham', to: 'numayr', d: 'M116 346C132 410 186 420 188 490', thin: true },
    { from: 'yahya', to: 'canon', d: 'M44 490C42 590 98 610 116 670', thin: true },
    { from: 'hammad', to: 'canon', d: 'M116 530C115 580 115 630 116 670', thin: true },
    { from: 'numayr', to: 'canon', d: 'M188 490C190 590 134 610 116 670', thin: true },
    { from: 'event', to: 'zayd', d: 'M266 52C269 74 269 96 266 116' },
    { from: 'zayd', to: 'yazid', d: 'M266 116C263 144 263 170 266 196' },
    { from: 'yazid', to: 'amash', d: 'M266 196C270 250 269 300 266 346' },
    { from: 'amash', to: 'muawiya', d: 'M266 346C263 410 263 460 266 510' },
    { from: 'muawiya', to: 'kufan', d: 'M266 510C269 570 268 630 266 670' },
  ],
  contact: { d: 'M144 336C164 312 218 312 238 336', x: 191, y: 262, lines: ['historical', 'contact problem,', 'not an', 'attested isnād'] },
  tiers: [],
};

export const layouts: Layout[] = [wide, narrow];

/** Everyone on a strand with this person: those the report came from, and those it went to. */
export function strandOf(id: string, lengths: Length[]): Set<string> {
  const walk = (start: string, next: (at: string) => string[]): string[] =>
    next(start).flatMap((found) => [found, ...walk(found, next)]);
  return new Set([
    id,
    ...walk(id, (at) => lengths.filter((l) => l.to === at).map((l) => l.from)),
    ...walk(id, (at) => lengths.filter((l) => l.from === at).map((l) => l.to)),
  ]);
}
