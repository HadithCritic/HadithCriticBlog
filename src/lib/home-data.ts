/* Every figure the front page prints, read from the data each part of the
   site is built from. The page does no arithmetic of its own; a figure that
   cannot be read fails the build (see requireCount). Build time only. */
import { getCollection, type CollectionEntry } from 'astro:content';
import { LIBRARY_TEXTS } from './hadith-library';
import { libraryWorks, surahPageHref } from '../data/tafsir/tafsir-library';
import tafsirCoverage from '../data/tafsir/tafsir-coverage.json';
import { requireCount } from './home-data-core';
import { compilerMap, writingHadithNarration, type CompilerMapFigure, type NarrationFigure } from './home-corpus';
import { historyShelf, type HistoryShelfFigure } from './home-history';
import { verseLayers, type VerseLayersFigure } from './home-tafsir';
import { weavePlate, type WeaveRow } from './project-plates';
import { studyTabs, type StudyTab } from './home-studies';
import { qiraatFigure, type QiraatFigure } from './home-qiraat';
import { youtubeFigure, type YoutubeFigure } from './home-youtube';
import { openSourceFigure, type OpenSourceFigure } from './home-open-source';

export type Study = CollectionEntry<'articles'>;

export interface TafsirWorkFigure {
  id: string;
  name: string;
  author: string;
  died: number;
  /** What the work is counted in: "passage", "report" or "printed page". */
  unit: string;
  english: number;
  href: string;
}

export interface HomeData {
  studies: { all: Study[]; tabs: StudyTab[] };
  corpus: { texts: number; map: CompilerMapFigure; narration: NarrationFigure };
  tafsir: { works: TafsirWorkFigure[]; layers: VerseLayersFigure; weave: WeaveRow[] };
  history: { shelf: HistoryShelfFigure };
  qiraat: QiraatFigure;
  youtube: YoutubeFigure;
  openSource: OpenSourceFigure;
}

type CoverageEntry = { unit: string; english: number };

function tafsirWorks(): TafsirWorkFigure[] {
  const coverage = tafsirCoverage as Record<string, CoverageEntry | undefined>;
  return libraryWorks.map((work) => {
    const entry = coverage[work.id];
    if (!entry) throw new Error(`Front page: no tafsir coverage for "${work.id}". Rerun build-tafsir-coverage.mjs.`);
    return {
      id: work.id,
      name: work.short,
      author: work.author,
      died: requireCount(`${work.id} death year`, work.died),
      unit: entry.unit,
      english: requireCount(`${work.id} English units`, entry.english),
      href: surahPageHref(work.id, 1),
    };
  });
}

export async function loadHomeData(): Promise<HomeData> {
  const all = (
    await getCollection('articles', ({ data }) => (import.meta.env.DEV || !data.draft) && !data.preview)
  ).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  if (!all.length) throw new Error('Front page: there are no published studies to show.');

  const works = tafsirWorks();

  return {
    studies: {
      all,
      tabs: studyTabs(all),
    },
    corpus: { texts: requireCount('hadith texts', LIBRARY_TEXTS.length), map: compilerMap(), narration: writingHadithNarration() },
    tafsir: { works, layers: await verseLayers(), weave: weavePlate() },
    history: { shelf: await historyShelf() },
    qiraat: qiraatFigure(),
    youtube: youtubeFigure(),
    openSource: openSourceFigure(),
  };
}
