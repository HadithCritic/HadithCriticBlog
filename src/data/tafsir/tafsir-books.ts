/* The commentaries read as books (/projects/tafsir/<id>/): who wrote each one
   and how it reached print, and what its pages say about its order and its
   numbers. Their reports are in ./commentaries/<id>.json;
   src/lib/tafsir-book.ts reads them. al-Zamakhsharī's book is made of passages
   and not of reports (kashshaf.ts); al-Ṭabarī is read verse by verse
   (tafsir.ts). */

/** The wording a book's surah pages need, where the books differ. */
export interface BookReading {
  /** The order its reports stand in, as "in the order of …". */
  order: string;
  /** How to read the cards, at the top of every surah. */
  key: string;
  /** The link after it, to the title page's section on the arrangement. */
  keyLink: string;
  /** The two kinds of report the marks tell apart. */
  kinds: [string, string];
  /** What the large number beside a report is. */
  mark: string;
  /** Whether a report is cited by the edition's number or by its page. */
  cite: 'number' | 'page';
  /** Over the verses of other surahs: "<others> al-Baqara." */
  others: string;
  end: string;
  /** Set where a surah is divided by the verses the author cites, instead of
      numbered report by report: his name as the reports spell it. */
  phrases?: { author: string };
}

export interface BookText {
  id: string;
  /** Short name, as on the other commentaries' cards. */
  name: string;
  /** The name on breadcrumbs and labels. */
  short: string;
  author: string;
  died: number;
  title: string;
  arabic: string;
  attribution: string;
  /** The introduction on its card and under its title. */
  blurb: string;
  painting: { src: string; width: number; height: number; alt: string };
  reading: BookReading;
}

export const tafsirBooks: BookText[] = [
  {
    id: 'mujahid',
    name: 'Mujāhid ibn Jabr',
    short: 'Mujāhid',
    author: 'Abū al-Ḥajjāj Mujāhid ibn Jabr al-Makkī',
    died: 104,
    title: 'Tafsīr Mujāhid',
    arabic: 'تفسير مجاهد',
    attribution: 'Commentary transmitted by Ādam ibn Abī Iyās from Warqāʾ',
    blurb:
      'Explanations of the Qur’an from Mujāhid of Mecca (d. 104 AH) and others of the first generations, as Ādam ibn Abī Iyās transmitted them. The reports stand in the order of the edition, with the Arabic beside the English.',
    painting: {
      src: '/images/tafsir/mujahid-commentary-scene.webp',
      width: 2172,
      height: 724,
      alt: 'A teacher in a white turban, an open book before him, speaks with two students under a palm-leaf roof; the Kaaba stands in the valley behind them.',
    },
    reading: {
      order: 'the edition',
      key: 'The surah as the book has it, a card to each verse it takes up. The phrases explained are marked in the verse, and each stands beside its reports. Page numbers are those of the 1989 edition.',
      keyLink: 'About the arrangement',
      kinds: ['From Mujāhid', 'From someone else'],
      mark: 'Report',
      cite: 'page',
      others: 'Explained in the edition under',
      end: 'End of the book',
      phrases: { author: 'Mujahid' },
    },
  },
  {
    id: 'thawri',
    name: 'Sufyān al-Thawrī',
    short: 'al-Thawrī',
    author: 'Abū ʿAbd Allāh Sufyān ibn Saʿīd ibn Masrūq al-Thawrī al-Kūfī',
    died: 161,
    title: 'Tafsīr al-Thawrī',
    arabic: 'تفسير الثوري',
    attribution: 'Commentary transmitted by Abū Ḥudhayfa al-Nahdī',
    blurb:
      'What Sufyān of Kufa (d. 161 AH) handed down and said about the Qur’an, from al-Baqara to al-Ṭūr. The reports stand in the order of the manuscript, with the Arabic beside the English.',
    painting: {
      src: '/images/tafsir/sufyan-al-thawri-commentary-scene.webp',
      width: 2172,
      height: 724,
      alt: 'A teacher in a white turban explains a page to two students seated under a palm-leaf shelter in a courtyard.',
    },
    reading: {
      order: 'the manuscript',
      key: 'The reports stand in the manuscript’s order, each under the verse it explains, whose number is in brackets where the edition prints none. Beside each are its place in the manuscript and its number in the printed edition.',
      keyLink: 'About the order',
      kinds: ['With a chain', 'Sufyān himself'],
      mark: 'Place',
      cite: 'number',
      others: 'Explained in the manuscript under',
      end: 'End of the manuscript',
    },
  },
];

export const bookText = (id: string): BookText | undefined => tafsirBooks.find((book) => book.id === id);
