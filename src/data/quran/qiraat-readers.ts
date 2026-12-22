/* The readers and transmitters of the Qira'at Atlas, and the five centers they
   are grouped by. This is the one place a reader is declared: the import script
   (scripts/quran/build-qiraat-data.mjs) resolves attributions to these ids and
   the pages draw their filters, colors and collation bars from them.

   To add a reading tradition outside the ten (shadhdh or historical reports),
   add its readers here and set `tier` on its readings. The tiers for them are
   declared below; pages list only the tiers the data uses, so nothing appears
   until there are readings for it.

   Death dates are AH, as Ibn al-Jazarī gives them in al-Nashr. Where he
   reports disagreement the date he prefers is used. */

export type CenterId = 'medina' | 'mecca' | 'basra' | 'syria' | 'kufa';
export type TierId = 'seven' | 'ten' | 'isolated' | 'shadhdh' | 'historical';

export interface Center {
  id: CenterId;
  name: string;
  ar: string;
}

export interface Tier {
  id: TierId;
  name: string;
  /** What the tier holds, in one sentence. */
  text: string;
}

export interface Transmitter {
  id: string;
  name: string;
  /** AH, as printed: a year, or how al-Nashr qualifies it. */
  died: string;
}

export interface Reader {
  id: string;
  name: string;
  ar: string;
  died: number;
  center: CenterId;
  tier: TierId;
  transmitters: Transmitter[];
}

/* In the order al-Nashr takes the readers' cities. */
export const CENTERS: readonly Center[] = [
  { id: 'medina', name: 'Medina', ar: 'المدينة' },
  { id: 'mecca', name: 'Mecca', ar: 'مكة' },
  { id: 'basra', name: 'Basra', ar: 'البصرة' },
  { id: 'syria', name: 'Syria', ar: 'الشام' },
  { id: 'kufa', name: 'Kufa', ar: 'الكوفة' },
];

export const TIERS: readonly Tier[] = [
  { id: 'seven', name: 'The Seven', text: 'Forms held by at least one of the seven readers Ibn Mujāhid (d. 324 AH) chose.' },
  { id: 'ten', name: 'The Three only', text: 'Forms held only by Abū Jaʿfar, Yaʿqūb or Khalaf, who complete the ten.' },
  { id: 'isolated', name: 'Isolated reports', text: 'Forms al-Nashr reports from a single route, or records and sets aside.' },
  { id: 'shadhdh', name: 'Shādhdh', text: 'Readings reported outside the ten.' },
  { id: 'historical', name: 'Historical', text: 'Readings known from early works, companions’ codices and manuscripts.' },
];

export const READERS: readonly Reader[] = [
  {
    id: 'nafi', name: 'Nāfiʿ', ar: 'نافع', died: 169, center: 'medina', tier: 'seven',
    transmitters: [{ id: 'qalun', name: 'Qālūn', died: '220' }, { id: 'warsh', name: 'Warsh', died: '197' }],
  },
  {
    id: 'abu-jafar', name: 'Abū Jaʿfar', ar: 'أبو جعفر', died: 130, center: 'medina', tier: 'ten',
    transmitters: [{ id: 'ibn-wardan', name: 'Ibn Wardān', died: 'c. 160' }, { id: 'ibn-jammaz', name: 'Ibn Jammāz', died: 'after 170' }],
  },
  {
    id: 'ibn-kathir', name: 'Ibn Kathīr', ar: 'ابن كثير', died: 120, center: 'mecca', tier: 'seven',
    transmitters: [{ id: 'bazzi', name: 'al-Bazzī', died: '250' }, { id: 'qunbul', name: 'Qunbul', died: '291' }],
  },
  {
    id: 'abu-amr', name: 'Abū ʿAmr', ar: 'أبو عمرو', died: 154, center: 'basra', tier: 'seven',
    transmitters: [{ id: 'duri-amr', name: 'al-Dūrī', died: '246' }, { id: 'susi', name: 'al-Sūsī', died: '261' }],
  },
  {
    id: 'yaqub', name: 'Yaʿqūb', ar: 'يعقوب', died: 205, center: 'basra', tier: 'ten',
    transmitters: [{ id: 'ruways', name: 'Ruways', died: '238' }, { id: 'rawh', name: 'Rawḥ', died: '234 or 235' }],
  },
  {
    id: 'ibn-amir', name: 'Ibn ʿĀmir', ar: 'ابن عامر', died: 118, center: 'syria', tier: 'seven',
    transmitters: [{ id: 'hisham', name: 'Hishām', died: '245' }, { id: 'ibn-dhakwan', name: 'Ibn Dhakwān', died: '242' }],
  },
  {
    id: 'asim', name: 'ʿĀṣim', ar: 'عاصم', died: 127, center: 'kufa', tier: 'seven',
    transmitters: [{ id: 'shuba', name: 'Shuʿba', died: '193' }, { id: 'hafs', name: 'Ḥafṣ', died: '180' }],
  },
  {
    id: 'hamza', name: 'Ḥamza', ar: 'حمزة', died: 156, center: 'kufa', tier: 'seven',
    transmitters: [{ id: 'khalaf-hamza', name: 'Khalaf', died: '229' }, { id: 'khallad', name: 'Khallād', died: '220' }],
  },
  {
    id: 'kisai', name: 'al-Kisāʾī', ar: 'الكسائي', died: 189, center: 'kufa', tier: 'seven',
    transmitters: [{ id: 'abu-al-harith', name: 'Abū al-Ḥārith', died: '240' }, { id: 'duri-kisai', name: 'al-Dūrī', died: '246' }],
  },
  {
    id: 'khalaf', name: 'Khalaf al-ʿĀshir', ar: 'خلف العاشر', died: 229, center: 'kufa', tier: 'ten',
    transmitters: [{ id: 'ishaq', name: 'Isḥāq', died: '286' }, { id: 'idris', name: 'Idrīs', died: '292' }],
  },
];

/** Every transmitter with its reader, in collation order: one column each. */
export const SLOTS = READERS.flatMap((reader) => reader.transmitters.map((transmitter) => ({ ...transmitter, reader })));
