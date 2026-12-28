import { normalizeText } from './hadith-search-core.mjs';

// Whole-name alternatives appear as optional searches. A name alone may refer to several people.
const nameGroups = [
  ['Ibn Masʿūd', 'Ibn Umm ʿAbd', 'ʿAbd Allāh ibn Masʿūd', 'ʿAbd Allāh b. Masʿūd', 'ابن مسعود', 'ابن أم عبد', 'عبد الله بن مسعود'],
  ['Hishām ibn ʿUrwa', 'Hishām b. ʿUrwa', 'هشام بن عروة'],
  ['Abū Hurayra', 'Abu Hurairah', 'أبو هريرة', 'أبي هريرة'],
  ['Ibn ʿAbbās', 'ʿAbd Allāh ibn ʿAbbās', 'ʿAbd Allāh b. ʿAbbās', 'ابن عباس', 'عبد الله بن عباس'],
];

const collectionNames = {
  'sahih-al-bukhari': ['Bukhari', 'al-Bukhārī', 'البخاري', 'صحيح البخاري'],
  'sahih-muslim': ['Ṣaḥīḥ Muslim', 'Muslim ibn al-Ḥajjāj', 'صحيح مسلم'],
  'sunan-abi-dawud': ['Abu Dawud', 'Abū Dāwūd', 'أبو داود', 'سنن أبي داود'],
  'musnad-ahmad': ['Aḥmad ibn Ḥanbal', 'Ahmad bin Hanbal', 'مسند أحمد', 'أحمد بن حنبل'],
  'fadail-al-quran-abu-ubayd': ['Virtues of the Quran', 'فضائل القرآن', 'أبو عبيد'],
};

export const collectionAliases = slug => collectionNames[slug] ?? [];

export function relatedQueries(query) {
  const key = normalizeText(query);
  const group = nameGroups.find(names => names.some(name => normalizeText(name) === key));
  return group?.filter(name => normalizeText(name) !== key).slice(0, 3) ?? [];
}

const spellingWords = [...new Set(normalizeText([
  'Qurʾān reading Prophet messenger prayer fasting pilgrimage narration isnād matn narrator recitation hadith',
  ...nameGroups.flat(), ...Object.values(collectionNames).flat(),
].join(' ')).split(' '))].filter(word => /^[a-z]{4,}$/.test(word));

function editDistance(a, b) {
  const rows = [Array.from({length: b.length + 1}, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let value = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, rows[i - 2][j - 2] + 1);
      }
      row.push(value);
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
}

export function spellingSuggestions(query, vocabulary = spellingWords) {
  if (!/^[\p{Script=Latin}\p{M}\s'\u02bf\u02be\u2018\u2019.-]+$/u.test(query)) return [];
  const words = normalizeText(query).split(' ');
  const candidates = [];
  for (const [index, word] of words.entries()) {
    if (word.length < 4 || word.length > 24 || vocabulary.includes(word)) continue;
    const limit = word.length >= 8 ? 2 : 1;
    for (const alternative of vocabulary) {
      if (Math.abs(alternative.length - word.length) > limit) continue;
      const distance = editDistance(word, alternative);
      if (distance > limit) continue;
      const corrected = words.slice();
      corrected[index] = alternative;
      candidates.push({distance, query: corrected.join(' ')});
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  return [...new Set(candidates.map(candidate => candidate.query))].slice(0, 3);
}
