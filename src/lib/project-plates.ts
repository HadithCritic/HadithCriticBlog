/* The figures on the project cards of /projects/. Each is drawn from the
   project's own data, so a card shows something true about what the project
   holds. Time runs left to right in every figure that has it. Build time only;
   a figure that cannot be read fails the build. */
import { featuredNarration, writingHadithNarration } from './home-corpus';
import featured from '../data/hadith/featured-narration.json';
import { historyChronology, type ChronologyFigure } from './home-history';
import { libraryWorks, surahEntries, type SurahState } from '../data/tafsir/tafsir-library';
import { academicStudies } from '../data/research/academic-studies';
import { holdersOf } from './qiraat';
import { surahHref, variantAt } from './qiraat-data';

/* ── Hadith: one chain, earliest first ───────────────────────────── */

export interface ChainNode {
  en: string;
  ar: string;
  role: 'source' | 'narrator' | 'compiler';
}

export interface ChainPlate {
  nodes: ChainNode[];
  /** The words the chain carries, as the edition prints them. */
  wordsAr: string;
  wordsEn: string;
  citation: string;
  href?: string;
}

/** The text inside the last pair of `open`/`close` marks, or null. */
function quoted(text: string, open: string, close: string): string | null {
  const end = text.lastIndexOf(close);
  const start = end > 0 ? text.lastIndexOf(open, end - 1) : -1;
  return start >= 0 ? text.slice(start + open.length, end).trim() : null;
}

export function chainPlate(): ChainPlate {
  const narration = featuredNarration();
  const wordsAr = quoted(narration.matnAr, '«', '»');
  const wordsEn = quoted(narration.matnEn, "'", "'");
  if (!wordsAr || !wordsEn) throw new Error('Projects: the featured narration has no quoted saying to set on its card.');
  return {
    nodes: [
      { en: 'The Prophet', ar: 'النبي ﷺ', role: 'source' },
      /* The export lists the chain from the compiler's teacher upward. */
      ...[...narration.chain].reverse().map((link) => ({ ...link, role: 'narrator' as const })),
      { en: narration.compiler, ar: featured.compiler_short_ar, role: 'compiler' },
    ],
    wordsAr,
    wordsEn,
    citation: `${narration.collection}, no. ${narration.number}`,
    href: narration.href,
  };
}

/** The opening of the report on writing and narrating from the Prophet. */
export function hadithHeroPlate(): ChainPlate {
  const narration = writingHadithNarration();
  const wordsAr = 'لَا تَكْتُبُوا عَنِّي، وَمَنْ كَتَبَ عَنِّي غَيْرَ الْقُرْآنِ فَلْيَمْحُهُ، وَحَدِّثُوا عَنِّي وَلَا حَرَجَ';
  const wordsEn = 'Do not write from me. Whoever has written anything from me other than the Qurʾān, let him erase it. Narrate from me, and there is no harm in that.';
  if (!narration.matnAr.startsWith(`«${wordsAr}`) || !narration.matnEn.startsWith(`“${wordsEn}`)) {
    throw new Error('Hadith hero: the excerpt no longer matches the library record.');
  }

  return {
    nodes: [
      { en: 'The Prophet', ar: 'النبي ﷺ', role: 'source' },
      ...[...narration.chain].reverse().map((link) => ({ ...link, role: 'narrator' as const })),
      { en: 'Muslim', ar: 'مسلم', role: 'compiler' },
    ],
    wordsAr,
    wordsEn,
    citation: `${narration.citation}, no. ${narration.number}`,
    href: narration.href,
  };
}

/* ── Tafsir: which surahs each commentary covers ────────────────── */

export interface WeaveRow {
  id: string;
  name: string;
  died: number;
  /** One cell per surah, 1 to 114: 1 to 4 by how much commentary it has, 0 for none yet. */
  cells: Array<{ level: number; state: SurahState }>;
  covered: number;
}

export function weavePlate(): WeaveRow[] {
  const rows = [...libraryWorks]
    .sort((a, b) => a.died - b.died)
    .map((work) => {
      const entries = surahEntries(work.id);
      if (entries.length !== 114) throw new Error(`Projects: ${work.name} does not list all 114 surahs.`);
      return {
        id: work.id,
        name: work.name,
        died: work.died,
        cells: entries.map((entry) => ({ level: entry.level, state: entry.state })),
        covered: entries.filter((entry) => entry.state === 'available').length,
      };
    });
  if (!rows.length) throw new Error('Projects: there are no tafsir commentaries to weave.');
  return rows;
}

/* ── History: the books at their authors' deaths ────────────────── */

export function railPlate(): ChronologyFigure {
  return historyChronology();
}

/* ── ICMA: where the register's chains converge ─────────────────── */

export interface ConvergenceNode {
  name: string;
  died: number;
  /** Studies in the register that name this common link. */
  studies: number;
}

export interface ConvergencePlate {
  nodes: ConvergenceNode[];
  /** Studies whose common link carries no death date, so it is not placed. */
  unplaced: number;
  total: number;
}

const DATED_LINK = /^(.*?)\s*\(d\.\s*(\d+)\s*AH\)/;

export function convergencePlate(): ConvergencePlate {
  const studies = academicStudies.filter((study) => study.category === 'icma');
  const byYear = new Map<number, ConvergenceNode>();
  let unplaced = 0;
  for (const study of studies) {
    const match = study.commonLink?.match(DATED_LINK);
    if (!match) {
      unplaced += 1;
      continue;
    }
    const died = Number(match[2]);
    /* The same person is sometimes named in full: keep the shorter form. */
    const name = match[1].replace(/^Muḥammad b\. Muslim /, '').trim();
    const node = byYear.get(died);
    if (!node) byYear.set(died, { name, died, studies: 1 });
    else byYear.set(died, { ...node, name: name.length < node.name.length ? name : node.name, studies: node.studies + 1 });
  }
  if (!byYear.size) throw new Error('Projects: no ICMA study in the register names a dated common link.');
  return {
    nodes: [...byYear.values()].sort((a, b) => a.died - b.died),
    unplaced,
    total: studies.length,
  };
}

/* ── Qira'at: one word in every form ────────────────────────────── */

export interface CollationPlate {
  forms: Array<{ ar: string; latin: string; who: string; holders: string }>;
  source: string;
  href: string;
}

/** Q 1:4, where the ten divide between "master" and "king". */
export function collationPlate(): CollationPlate {
  const word = variantAt(1, 4, 1);
  return {
    forms: word.readings.map((reading) => ({
      ar: reading.form,
      latin: reading.latin,
      who: reading.who,
      holders: holdersOf(reading).flatMap((group) => group.holders.map((holder) => holder.name)).join(', '),
    })),
    source: 'Q 1:4; one cell for each of the twenty transmitters',
    href: surahHref(1, 4),
  };
}
