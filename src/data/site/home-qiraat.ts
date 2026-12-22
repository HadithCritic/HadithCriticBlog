/* The words the front page's Qira'at Atlas section opens on: each a place where
   the ten readers divide, with the part of the verse around it, what separates
   the forms in writing or in sound, and what each form says. The glosses are
   editorial, as in the Atlas; the forms and who holds them are read from the
   Atlas data (src/lib/home-qiraat.ts), which fails the build when a form here
   is not one of the word's readings. */
export interface FeaturedWord {
  surah: number;
  verse: number;
  /** The word's place in the verse, counted from 1. */
  place: number;
  /** First and last word of the verse to print around it. */
  phrase: [number, number];
  /** What separates the forms. */
  turnsOn: string;
  /** What each form says, by its transliteration. */
  says: Record<string, string>;
}

export const FEATURED_WORDS: FeaturedWord[] = [
  {
    surah: 1,
    verse: 4,
    place: 1,
    phrase: [1, 3],
    turnsOn: 'A long vowel',
    says: { māliki: 'Master of the Day of Judgment', maliki: 'King of the Day of Judgment' },
  },
  {
    surah: 2,
    verse: 259,
    place: 53,
    phrase: [50, 56],
    turnsOn: 'One dot',
    says: { nunshizuhā: 'See how We raise the bones up', nunshiruhā: 'See how We bring the bones to life' },
  },
  {
    surah: 18,
    verse: 86,
    place: 10,
    phrase: [6, 10],
    turnsOn: 'A long vowel, and yāʾ for hamza',
    says: { ḥamiʾatin: 'He found it setting in a muddy spring', ḥāmiyatin: 'He found it setting in a hot spring' },
  },
  {
    surah: 37,
    verse: 12,
    place: 2,
    phrase: [1, 3],
    turnsOn: 'The last vowel',
    says: { ʿajibta: 'You marvel, while they mock', ʿajibtu: 'I marvel, while they mock' },
  },
  {
    surah: 43,
    verse: 19,
    place: 5,
    phrase: [2, 6],
    turnsOn: 'The dots, and a long vowel',
    says: { ʿibādu: 'The angels, who are servants of the Merciful', ʿinda: 'The angels, who are with the Merciful' },
  },
];
