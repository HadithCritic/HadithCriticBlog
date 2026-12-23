/* Every general rule of recitation, in the order of its chapters. The names and
   explanations are in src/data/quran/qiraat-rule-texts.ts under the same ids. */
import { RULE_CHAPTERS } from '../../../../src/data/quran/qiraat-rule-texts.ts';
import { BETWEEN } from './between-surahs.mjs';
import { BLENDS } from './blends.mjs';
import { TWO_IN_A_WORD, TWO_WHERE_WORDS_MEET } from './hamza.mjs';
import { MOVED_VOWEL, SLIGHT_PAUSE, STOPPING_ON_HAMZA } from './hamza-joining.mjs';
import { HEAVY_LIGHT } from './heavy-light.mjs';
import { INCLINED, INCLINED_STOPS } from './inclined.mjs';
import { LENGTHENING } from './lengthening.mjs';
import { MERGING } from './merging.mjs';
import { NUN } from './nun.mjs';
import { PRONOUNS } from './pronouns.mjs';
import { SINGLE_HAMZA } from './single-hamza.mjs';
import { STOPPING } from './stopping.mjs';

const found = new Map([
  BETWEEN, PRONOUNS, MERGING, NUN, LENGTHENING, TWO_IN_A_WORD, TWO_WHERE_WORDS_MEET, SINGLE_HAMZA,
  MOVED_VOWEL, SLIGHT_PAUSE, INCLINED, INCLINED_STOPS, HEAVY_LIGHT, BLENDS, STOPPING_ON_HAMZA, STOPPING,
].flat().map((rule) => [rule.id, rule]));

const named = RULE_CHAPTERS.flatMap((chapter) => chapter.rules.map(({ id }) => id));
const unnamed = [...found.keys()].filter((id) => !named.includes(id));
if (unnamed.length) throw new Error(`Qira'at rules: no text for ${unnamed.join(', ')}.`);

export const RULES = named.map((id) => {
  const rule = found.get(id);
  if (!rule) throw new Error(`Qira'at rules: ${id} has a text and no rule.`);
  return rule;
});
