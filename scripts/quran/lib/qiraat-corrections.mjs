/* Corrections to who reads what in the source catalogs, by entry, each with its
   evidence. An entry becomes as many readings as it has items here: an item
   gives what changes, and the rest stays as the catalog has it. A correction
   that departs from al-Nashr itself also needs a note for the reader, in the
   "notes" of qiraat-supplement.json. */
export const CORRECTIONS = {
  /* 7:186. Both editions of al-Nashr (al-Ḍabbāʿ 2:273, al-Jakanī 5:1713) name
     Abū ʿAmr with the readers of the nūn. He reads the yāʾ with Yaʿqūb and the
     Kufans in Ibn al-Jazarī's own Ṭayyiba ("wa-yā kafā ḥimā") and Taḥbīr
     al-Taysīr (p. 381), in al-Sabʿa (p. 298), al-Taysīr and Itḥāf. */
  'NJ-02867': [{ attribution: 'Nāfiʿ; Abū Jaʿfar; Ibn Kathīr; Ibn ʿĀmir' }],
  'NJ-02869': [{ attribution: 'Abū ʿAmr; ʿĀṣim; Yaʿqūb' }],

  /* 69:42. The catalog gives every reader of the tāʾ the light dhāl of the
     printed text. Al-Nashr's rule for the word at 6:152 divides them, as it does
     at 27:62, and Itḥāf repeats the rule here. */
  'NJ-00539': [
    {
      form: 'تَذَكَّرُونَ',
      attribution: 'Ḥamza; al-Kisāʾī; Khalaf al-ʿĀshir; Ḥafṣ',
      notation: 'hamza kisai khalaf hafs',
      cite: { j: '5:1699', d: '2:266' },
      quote: 'فقرأ حمزة والكسائي وخلف وحفص بتخفيف الذال حيث جاء، وقرأ الباقون بالتشديد',
    },
    { id: 'NJ-00539b', form: 'تَذَّكَّرُونَ' },
  ],
};

/* Cite the passages that name the form or explain its rule. Fragments that
   belonged to a different word or were a paraphrase have been replaced with
   text from the cited passage. A page added only in D is specific to that
   edition. */
const SOURCES = [
  { ids: ['NJ-00151', 'NJ-00152', 'NJ-00153', 'NJ-00154'], d: '1:397, 2:215',
    quote: 'وكذلك مذهبه ومذهب أبي جعفر في حذف همز والصابئين والصابئون في باب الهمز المفرد' },
  { ids: ['NJ-00169', 'NJ-00170'], d: '2:215–217, 236',
    quote: 'وتقدم ضم أبي جعفر سين عسرة' },
  { ids: ['NJ-00171', 'NJ-00172', 'NJ-00173', 'NJ-00174'], d: '2:215–217, 401',
    quote: 'وتقدم لليسرى وللعسرى لأبي جعفر في البقرة عند هزوا' },
  { ids: ['NJ-00207', 'NJ-00208', 'NJ-03162'], d: '2:216, 254',
    quote: 'وأسكن الذال من الأذن وأذن كيف وقع … نافع … فقرأ الكسائي بالرفع في الخمسة' },
  { ids: ['NJ-03499', 'NJ-03500'],
    quote: 'لو أطاعونا ما قتلوا … واختلف عن الحلواني عنه، فروى عنه التشديد ابن عبدان' },
  { ids: ['NJ-03575', 'NJ-03576'], d: '2:184, 247',
    quote: 'واتفق أبو عمرو وأبو جعفر ويعقوب على إثبات ثماني ياءات … وخافون إن في آل عمران' },
  { ids: ['NJ-03217', 'NJ-03218'],
    quote: 'وأمي إلهين فتحهما المدنيان، وأبو عمرو وابن عامر وحفص' },
  { ids: ['NJ-02609', 'NJ-02610'], j: '5:1723–1724, 1751', d: '2:279, 293' },
  { ids: ['NJ-02284'], d: '2:187, 293–297' },
  { ids: ['NJ-02362', 'NJ-02363'],
    quote: 'أني أوفي فتحها نافع، واختلف عن أبي جعفر من روايتيه كما تقدم' },
  { ids: ['NJ-02398', 'NJ-02399'], d: '2:187, 293–297' },
  { ids: ['NJ-02131', 'NJ-02132'], d: '2:266, 303' },
  { ids: ['NJ-02105', 'NJ-02106'],
    quote: 'فقرأ ابن كثير وابن عامر قال بالألف على الخبر … وقرأ الباقون قل بغير ألف على الأمر' },
  { ids: ['NJ-01857', 'NJ-01858'], j: '5:1796–1799', d: '2:317–318' },
  { ids: ['NJ-00120', 'NJ-00121'], d: '2:212, 321' },
  { ids: Array.from({ length: 12 }, (_, i) => `NJ-0${1296 + i}`),
    quote: 'ربي أن إني آنست إني أنا الله إني أخاف ربي أعلم موضعان، فتح الست المدنيان، وابن كثير وأبو عمرو' },
  { ids: ['NJ-00187', 'NJ-00188'], d: '2:215–217, 350' },
  { ids: ['NJ-00576', 'NJ-00577'],
    quote: 'فروى أبو بكر بما يعلمون بالغيب، وقرأ الباقون بالخطاب' },
  { ids: ['NJ-00524', 'NJ-00525'],
    quote: 'فقرأ أبو جعفر بضم الياء، واختلف عن البزي، فروى عنه ابن الحباب كذلك … وروى عنه أبو ربيعة بفتح الياء' },
  { ids: ['NJ-02611', 'NJ-02612'], j: '5:1723–1724, 1952', d: '2:279, 393' },
  { ids: Array.from({ length: 12 }, (_, i) => `NJ-0${3981 + i}`),
    quote: 'فارهبون، فاتقون، تكفرون أثبتهن في الحالتين يعقوب' },
  { ids: Array.from({ length: 12 }, (_, i) => `NJ-00${684 + i}`),
    quote: 'ونذر في الست المواضع، أثبتها وصلا ورش، وأثبتها في الحالين يعقوب' },
];
const sourceById = new Map(SOURCES.flatMap(({ ids, ...source }) => ids.map((id) => [id, source])));

/** The readings an entry of the catalog stands for, corrected. */
export function correct(entry) {
  const source = sourceById.get(entry.id);
  if (source) {
    entry = {
      ...entry, quote: source.quote ?? entry.quote,
      cite: { j: source.j ?? entry.cite.j, d: source.d ?? entry.cite.d },
    };
  }
  return (CORRECTIONS[entry.id] ?? [{}]).map((change) => ({ ...entry, ...change }));
}
