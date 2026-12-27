/* Hijri centuries, as the hadith pages group and name compilers by them. */

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;

/** The Hijri century a death year falls in: 101 to 200 AH is the 2nd century. */
export function centuryOf(year: number): number {
  return Math.ceil(year / 100);
}

export function centuryHeading(century: number): { name: string; range: string } {
  return { name: `${ordinal(century)} century AH`, range: `${(century - 1) * 100 + 1}-${century * 100}` };
}
