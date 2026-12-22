/* Where the manuscript of al-Thawrī's Tafsīr has each report, for the reports
   whose place cannot be read off the label the edition prints.

   The edition (Dār al-Kutub al-ʿIlmiyya, 1403/1983, from Imtiyāz ʿAlī
   ʿArshī's, printed in India) sorts the reports by verse. Its label gives a
   report's number, its place in the printed surah (al-Baqara leaves this one
   out) and its place in the manuscript's surah. When the edition takes a
   report from another surah of the manuscript, a footnote says which. The
   entries here follow those footnotes; `page` is the printed page the
   footnote is on. With them applied, every place a footnote names fills a gap
   in the numbering of its surah. */

/** Reports the edition moved to another surah: report number → its place in the manuscript. */
export const MOVED = {
  30: { surah: 3, at: 38, page: 48 },
  58: { surah: 4, at: 56, page: 56 },
  121: { surah: 4, at: 47, page: 70 },
  122: { surah: 4, at: 22, page: 70 },
  132: { surah: 3, at: 30, page: 73 },
  147: { surah: 19, at: 9, page: 77 },
  153: { surah: 2, at: 93, page: 78 },
  154: { surah: 2, at: 94, page: 79 },
  155: { surah: 2, at: 95, page: 79 },
  174: { surah: 4, at: 52, page: 83 },
  205: { surah: 3, at: 21, page: 92 },
  206: { surah: 3, at: 22, page: 92 },
  207: { surah: 3, at: 3, page: 92 },
  223: { surah: 5, at: 5, page: 97 },
  256: { surah: 6, at: 15, page: 104 },
  263: { surah: 10, at: 5, page: 106 },
  341: { surah: 8, at: 11, page: 126 },
  350: { surah: 25, at: 13, page: 129 },
  362: { surah: 51, at: 7, page: 132 },
  461: { surah: 15, at: 17, page: 156 },
  465: { surah: 15, at: 6, page: 157 },
  466: { surah: 15, at: 8, page: 157 },
  467: { surah: 15, at: 20, page: 158 },
  490: { surah: 13, at: 16, page: 165 },
  498: { surah: 41, at: 5, page: 167 },
  548: { surah: 20, at: 31, page: 179 },
  605: { surah: 22, at: 33, page: 194 },
  695: { surah: 25, at: 11, page: 216 },
  703: { surah: 21, at: 35, page: 218 },
  706: { surah: 21, at: 39, page: 219 },
  744: { surah: 38, at: 12, page: 229 },
  745: { surah: 15, at: 18, page: 229 },
  756: { surah: 27, at: 2, page: 234 },
  760: { surah: 14, at: 3, page: 236 },
  802: { surah: 21, at: 9, page: 250 },
  803: { surah: 43, at: 12, page: 251 },
  804: { surah: 43, at: 1, page: 251 },
  859: { surah: 15, at: 7, page: 266 },
  861: { surah: 40, at: 6, page: 267 },
  862: { surah: 42, at: 7, page: 267 },
  864: { surah: 43, at: 18, page: 268 },
  872: { surah: 7, at: 18, page: 270 },
  889: { surah: 43, at: 16, page: 275 },
  910: { surah: 51, at: 5, page: 283 },
};

/** Labels the digital text misreads, corrected from the printed page. */
export const LABELS = { 261: 26, 300: 25, 815: 11 };

/** Reports the manuscript gives twice: report number → the second place. */
export const REPEATED = {
  29: { surah: 3, at: 32, page: 48 },
  101: { surah: 2, at: 134, page: 66 },
  701: { surah: 23, at: 12, page: 217 },
  778: { surah: 4, at: 54, page: 242 },
};
