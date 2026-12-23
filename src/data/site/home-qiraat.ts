/* The words the front page's Qira'at Atlas section opens on: each a place where
   the ten readers divide, with the part of the verse around it, what separates
   the forms in writing or in sound. The forms, what each says in English and
   who holds them are read from the Atlas data (src/lib/home-qiraat.ts), which
   fails the build when a word here is not one of its variants. */
export interface FeaturedWord {
  surah: number;
  verse: number;
  /** The word's place in the verse, counted from 1. */
  place: number;
  /** First and last word of the verse to print around it. */
  phrase: [number, number];
  /** The same part of the verse in the site's translation, Rashad Khalifa's. */
  english: string;
  /** What separates the forms. */
  turnsOn: string;
}

export const FEATURED_WORDS: FeaturedWord[] = [
  {
    surah: 1,
    verse: 4,
    place: 1,
    phrase: [1, 3],
    english: 'Master of the Day of Judgment.',
    turnsOn: 'A long vowel',
  },
  {
    surah: 2,
    verse: 259,
    place: 53,
    phrase: [50, 56],
    english: 'Now, note how we construct the bones, then cover them with flesh.',
    turnsOn: 'One dot',
  },
  {
    surah: 18,
    verse: 86,
    place: 10,
    phrase: [6, 10],
    english: 'He found the sun setting in a vast ocean.',
    turnsOn: 'A long vowel, and yāʾ for hamza',
  },
  {
    surah: 37,
    verse: 12,
    place: 2,
    phrase: [1, 3],
    english: 'While you are awed, they mock.',
    turnsOn: 'The last vowel',
  },
  {
    surah: 43,
    verse: 19,
    place: 5,
    phrase: [2, 6],
    english: 'The angels, who are servants of the Most Gracious.',
    turnsOn: 'The dots, and a long vowel',
  },
];
