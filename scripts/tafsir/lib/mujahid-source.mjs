/* What was settled by reading the source of Tafsīr Mujāhid, kept apart from
   the script that applies it (build-tafsir-mujahid.mjs). Rows are the rows of
   Shamela book 12810 counted from 0, as the translation files count them. */

/** Rows that go on with the report of the row before, cut where a printed page ends. */
export const CONTINUED = new Set([1243, 1244, 1288, 1479, 1971]);

/** A heading the edition repeats where a part of the manuscript opens in the middle of a surah. */
export const PART_HEADING = 1151;

/** The rows that open a part of the manuscript: each gives the whole chain down to the book's transmitter again. */
export const PART_OPENINGS = [2, 251, 541, 830, 1152, 1433, 1757, 1996];

/** Reports whose chain the source gives only in part, or not at all. */
export const PARTIAL_CHAIN = {
  182: 'The source has no chain before “I heard Mujahid say”; the start of the report may be lost.',
  1211: 'The chain begins at Said ibn Jubayr; the names before him are not in the source.',
};

/** Translations found doubtful on reading them against the Arabic, and not yet settled. */
export const DOUBTFUL = {
  295: '“if he has no good deed of his own” renders إن لم تكن له حسنة, which may instead speak of the girl: “if she is not comely”.',
};

/** Changes to the supplied English, each as [wrong, right], applied to the whole row. */
export const ENGLISH = {
  388: [['; the same chain of transmission.', '. Abd al-Rahman informed us, saying: Ibrahim related to us, saying: Adam related to us, saying: Warqa informed us, from Ibn Abi Najih, from Mujahid, the like of it.']],
  1242: [[' [...]" [The Arabic text of this page breaks off here, mid-sentence, in the source edition.]', '']],
  1243: [['[...] her mother.', 'her mother.']],
  1302: [['so defeat them.', 'so take your due from them.']],
  1392: [['they dried up. The red water', 'they dried up. ⦗p. 554⦘ The red water']],
  1687: [['And from Mujahid, he said:', 'Abd al-Rahman informed us, saying: Ibrahim informed us, saying: Adam informed us, saying: Warqa informed us, from Ibn Abi Najih, from Mujahid, who said:']],
  1748: [['And Mujahid said: He says:', 'Abd al-Rahman informed us, saying: Ibrahim related to us, saying: Adam related to us, saying: Warqa related to us, from Ibn Abi Najih, from Mujahid, who said: He says:']],
  1802: [['Mujahid said: "The beloved to their husbands; as for His word atraban, He says: equals."', 'Abd al-Rahman informed us, saying: Ibrahim informed us, saying: Adam informed us, saying: Warqa informed us, from Ibn Abi Najih, from Mujahid, who said: "Those who make themselves beloved to their husbands; as for His word atraban, He says: equals."']],
  1806: [['Mujahid said: "The hinth is sin."', 'Abd al-Rahman informed us, saying: Ibrahim informed us, saying: Adam informed us, saying: Warqa informed us, from Ibn Abi Najih, from Mujahid, who said: "The hinth is sin."']],
};

/** Slips that run through the supplied English. */
export const ENGLISH_EVERYWHERE = [
  [/(ʿ?Abd|ʿ?Ubayd) God\b/g, '$1 Allah'], // a name caught by the change of Allah to God
  [/Waraqāʾ/g, 'Warqāʾ'],
  [/\(ﷺ\)/g, 'ﷺ'],
  [/\[p\. (\d+)\]/g, '⦗p. $1⦘'],
];

/** The translator's remarks, taken out of the text and kept as notes; null drops one that is wrong. */
export const REMARKS = {
  820: ['[The transmitted wording of the last two sentences is confused.]', 'The transmitted wording of the last two sentences is confused.'],
  1150: ['[The text of this report is cut off at this point in the transmitted edition; the page numbering jumps from 498 to 503.]', null],
  1431: ['[The entry breaks off here in the source edition.]', 'The closing quotation mark is missing in the source, so the entry may be cut short.'],
  1451: ['[The entry breaks off here in the source edition.]', 'The closing quotation mark is missing in the source, so the entry may be cut short.'],
};

/** Verses set by hand for wording that stands in several places of its surah, by row and the reference the source prints. */
export const PLACES = {
  '147 2:255': '3:2',
  '876 7:150': '18:6',
  '1190 26:121': '26:128',
  '1401 25:12': '34:52',
  '1494 3:113': '39:9',
  '1515 2:196': '40:3',
  '2065 2:22': '85:1',
};

/** Rows whose wording agrees with the verse though the letters do not match: 11:14 is written فإلم there, and in 23:55-56 the braces close a word early. */
export const AGREES = new Set([626, 1096]);
