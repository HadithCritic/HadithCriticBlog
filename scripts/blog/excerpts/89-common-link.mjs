/* Typeset excerpts for study 89, as quoted in the revised study.
 *
 * Debating the Origins: Seyfeddin Kara, "Debating the Origins: The Sanctity
 * of Madina in Ḥadīth Narratives", Journal of Islamic Studies 37, no. 2
 * (2026): 163–207, doi 10.1093/jis/etaf047. Pages are the printed issue's.
 * Integrity: Kara, The Integrity of the Qurʾan (Edinburgh University Press,
 * 2024), printed page. In Search: Kara, In Search of ʿAlī Ibn Abī Ṭālib's
 * Codex (Gerlach Press, 2018), pp. 91 and 92; its running heads are the
 * chapter title on odd pages and the book title on even ones.
 *
 * Text is as quoted in the study, including British spelling, with line-end
 * hyphens removed and footnote markers left out. Every passage here has
 * note calls in the source (checked against the printed pages), so each
 * says notesOmitted, and the caption says so. `work` is the caption's
 * citation; *asterisks* there mark titles set in italic. Segments: ctx is the
 * surrounding sentence, set lighter; q is the passage quoted in the study;
 * hl is the phrase the argument turns on. *asterisks* mark italics. */

const DEBATING = {
  work: 'Kara, “Debating the Origins,” *Journal of Islamic Studies* (2026)',
  href: 'https://doi.org/10.1093/jis/etaf047',
  notesOmitted: true,
};
const INTEGRITY = {
  work: 'Kara, *The Integrity of the Qurʾan* (Edinburgh University Press, 2024)',
  href: 'https://www.jstor.org/stable/10.3366/jj.15478459',
  notesOmitted: true,
};
const IN_SEARCH = {
  work: 'Kara, *In Search of ʿAlī Ibn Abī Ṭālib’s Codex* (Gerlach Press, 2018)',
  notesOmitted: true,
};
const JOURNAL_EVEN = (n) => ({ left: `${n}`, right: 'JOURNAL OF ISLAMIC STUDIES', rightShort: 'J. ISLAMIC STUDIES' });
const JOURNAL_ODD = (n) => ({ left: 'DEBATING THE ORIGINS', right: `${n}` });

export const excerpts = {
  'kara-correlation': {
    ...DEBATING,
    page: 'p. 178',
    head: JOURNAL_EVEN(178),
    segments: [
      { k: 'q', t: 'If such a correlation can be established, it can contribute to reconstruction of the original wording' },
      { k: 'hl', t: 'as uttered by the source or transmitted by the Common Link.' },
      { k: 'q', t: 'At this stage, it is possible also to identify the individuals who changed the original text during the transmission process after the Common Link.' },
    ],
  },
  'kara-informant': {
    ...IN_SEARCH,
    page: 'p. 91',
    head: { left: '91', right: '4. INTRODUCTION TO ISNĀD-CUM-MATN METHODOLOGY', rightShort: 'ISNĀD-CUM-MATN METHODOLOGY' },
    segments: [
      { k: 'q', t: 'But accepting the possibility that the single strand traditions might be authentic (of course with the possibility that they may also be the product of a fabrication process) gives rise to a question: Was there any transmission before the common link? For Motzki the answer is affirmative,' },
      { k: 'hl', t: 'as there could be an actual informant or an alleged informant.' },
      { k: 'q', t: 'This answer is based on Motzki’s approach to the science of ḥadīth that unless otherwise proven, ḥadīths should be considered genuine historical evidences and the burden of proof must be on scholars to establish them as inauthentic.' },
    ],
  },
  'kara-possibilities': {
    ...IN_SEARCH,
    page: 'p. 92',
    head: { left: 'IN SEARCH OF ʿALĪ IBN ABĪ ṬĀLIB’S CODEX', leftShort: 'IN SEARCH OF ʿALĪ’S CODEX', right: '92' },
    segments: [
      { k: 'q', t: 'Although he believes some of the common links did not know from whom they had heard certain traditions and therefore' },
      { k: 'hl', t: 'named the most likely source,' },
      { k: 'q', t: 'some of them still possessed the knowledge of from whom they had heard the tradition first. In this case, he considered the common link as a terminus ante quem. Motzki also accepts the possibility that the common link might have invented some of the matn or isnād of traditions themselves. He notes that ‘It might be difficult to find out what really happened but there are cases where the evidence points to one of these possibilities’ and his method is designed to investigate the evidences and then identify the best possibility.' },
    ],
  },
  'kara-exceedingly-rare': {
    ...INTEGRITY,
    page: 'p. 16',
    head: { left: '16', right: 'THE INTEGRITY OF THE QUR’AN', rightShort: 'THE INTEGRITY OF THE QUR’AN' },
    segments: [
      { k: 'q', t: 'It is essential to highlight that the primary purpose of this methodology is not necessarily the authentication of traditions; instead, its central aim revolves around tracing these traditions back to specific points in time. This is based on the understanding that whether authentic or not, traditions ‘have a history’. Furthermore, while engaged in the dating process, there exists' },
      { k: 'hl', t: 'the remote possibility – albeit exceedingly rare – of authenticating certain traditions.' },
      { k: 'q', t: 'In this method, the abundance of variant narrations within a tradition assumes paramount importance. A richer diversity of variants enhances the robustness of the analytical outcome. However, it is crucial to note that this variation should not be confined solely to the isnāds; for the authentication of a tradition to be feasible, there must also exist textual variations of the same tradition. This premise is grounded in the idea that reports handed down from one generation to another are bound to change.' },
    ],
  },
  'kara-interdependence': {
    ...INTEGRITY,
    page: 'p. 21',
    head: { left: 'THE INTEGRITY OF THE QUR’AN', right: '21' },
    segments: [
      { k: 'q', t: 'They pointed out that Shoemaker’s fixation on the chains prevents him from recognising that while a robust analysis of chains may necessitate a dense network of transmitters when exclusively dealing with chains, the method also considers various versions of the text. Consequently, a dense network of transmitters is not a prerequisite. By taking into account the textual variants, one can already draw' },
      { k: 'hl', t: 'secure conclusions about the interdependence of texts' },
      { k: 'q', t: 'with a less extensive network of transmitters.' },
    ],
  },
  'kara-grand-plot': {
    ...DEBATING,
    page: 'p. 175',
    head: JOURNAL_ODD(175),
    segments: [
      { k: 'q', t: 'I am unaware of any other scholarly tradition whose practitioners are labelled en masse as professional forgers on the basis of limited and circumstantial evidence, and whose innocence (not guilt) must be proven. For such a grand plot to be effective,' },
      { k: 'hl', t: 'generations of Muslim scholars would have had to collaborate' },
      { k: 'q', t: 'in the elaborate forgery. This unfounded scepticism against Islam and Muslim scholars is best understood as an example of the cultural superiority complex identified by Motzki as ‘special biases’.' },
    ],
  },
};
