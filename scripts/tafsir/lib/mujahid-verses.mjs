/* Matches the Qur'anic wording quoted in Tafsīr Mujāhid to the verses it comes
   from. The edition spells the Qur'an in modern letters and the site's text is
   in the Uthmanic spelling, so both are reduced to their consonants first:
   the vowel letters (alif, wāw, yāʾ), hamza and every mark are dropped, a
   letter written twice counts once (اليل, الليل), and tāʾ marbūṭa counts as
   tāʾ (نعمت, نعمة). */
import { readFileSync } from 'node:fs';

const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200c-\u200f]/g;

export const plain = (text) => text.replace(MARKS, '');
export const consonants = (text) => plain(text).replace(/ة/g, 'ت').replace(/[^\u0621-\u064a]|[ءأإآاؤئوىي]/g, '').replace(/(.)\1+/g, '$1');

const letters = (text) => plain(text).replace(/[أإآٱ]/g, 'ا').replace(/[^\u0621-\u064a]/g, '');
/* Names the edition uses that are not the site's. */
const ALSO_CALLED = { الزلزله: 99, الانشراح: 94, المسد: 111, الدهر: 76, المؤمن: 40 };

export function quran(root = 'src/data/quran') {
  const names = JSON.parse(readFileSync(`${root}/quran-sura-names.json`, 'utf8'));
  const verses = JSON.parse(readFileSync(`${root}/quran-verses.json`, 'utf8'));
  const numberOf = new Map([
    ...names.map(({ n, ar }) => [letters(ar), n]),
    ...Object.entries(ALSO_CALLED).map(([ar, n]) => [letters(ar), n]),
  ]);
  /* Each surah as one run of consonants, with the verse every letter is in. */
  const runs = new Map(names.map(({ n, verses: count }) => {
    let text = '';
    const at = [];
    for (let v = 1; v <= count; v += 1) {
      /* The site's text leaves out 9:128 and 9:129. */
      const part = consonants(verses[`${n}:${v}`]?.ar ?? '');
      text += part;
      for (let i = 0; i < part.length; i += 1) at.push(v);
    }
    return [n, { text, at }];
  }));

  /** Every place a wording stands in a surah, as [first verse, last verse]. */
  function places(quote, surah) {
    const wanted = consonants(quote);
    const { text, at } = runs.get(surah);
    const found = [];
    if (!wanted) return found;
    for (let i = text.indexOf(wanted); i >= 0; i = text.indexOf(wanted, i + 1)) found.push([at[i], at[i + wanted.length - 1]]);
    return found;
  }
  return {
    names,
    surahNumber: (name) => numberOf.get(letters(name)) ?? null,
    verseCount: (n) => names[n - 1].verses,
    places,
    anywhere: (quote) => names.flatMap(({ n }) => places(quote, n).map(([from, to]) => ({ surah: n, from, to }))),
  };
}

/** The quotations of an Arabic report in order: the wording and the edition's reference, if it prints one. */
export function quotations(ar) {
  const text = plain(ar);
  const found = [];
  const pattern = /\{([^{}]*)\}\s*(?:\[(?:سورة:\s*)?([^\]\d:،]+?)(?:،\s*آية رقم)?\s*(?::\s*(\d+))?\s*\])?/g;
  for (const [, quote, surah, verse] of text.matchAll(pattern)) {
    found.push({ quote: quote.replace(/⦗[^⦘]*⦘/g, ' ').replace(/\s+/g, ' ').trim(), surah: surah ?? null, verse: verse ? Number(verse) : null });
  }
  return found;
}
