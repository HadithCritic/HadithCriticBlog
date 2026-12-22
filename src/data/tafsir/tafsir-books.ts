/* The commentaries read as books (/projects/tafsir/<id>/): who wrote each one
   and how it reached print. Their reports are in ./commentaries/<id>.json;
   src/lib/tafsir-book.ts reads them. Mujāhid, al-Zamakhsharī and al-Ṭabarī are
   still read verse by verse (tafsir-editions.ts and tafsir.ts). */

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
}

export const tafsirBooks: BookText[] = [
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
  },
];

export const bookText = (id: string): BookText | undefined => tafsirBooks.find((book) => book.id === id);
