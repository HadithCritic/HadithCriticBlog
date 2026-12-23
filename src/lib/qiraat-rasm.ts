/* Where the forms of a word differ in the rasm, the skeletal text: its letters
   without dots, vowels or hamza. Each entry groups the forms by how they are
   spelled, one mark for each form, so "010" sets the second apart from the
   first and third. An alif that a form sounds and the codices leave out is a
   spelling habit, not a difference, unless al-Dani or Abu Dawud records it.
   The entries are in src/data/quran/qiraat-rasm.json, by hand, apart from the
   readings because build-qiraat-data.mjs writes those anew. No DOM and no file
   access, so the pages, the page scripts and the tests share it. */

/** The codices themselves differ; they agree and a form needs another letter; or only a final ya is at stake. */
export type RasmKind = 'codices' | 'letters' | 'yaa';

export interface WordRasm {
  kind: RasmKind;
  /** The spelling each form belongs to, a digit for each in the order of the word's readings. */
  spelling: string;
  /** What the codices have. Every kind but the final ya has one. */
  note?: string;
  cite?: string;
}

export interface RasmEntry extends WordRasm {
  /** The transliterations the spellings were written for, in order. */
  forms: string[];
}

export type RasmFilter = '' | 'any' | 'codices' | 'yaa';

export const RASM_FILTERS: Array<{ id: RasmFilter; name: string }> = [
  { id: '', name: 'All words' },
  { id: 'any', name: 'The skeleton differs' },
  { id: 'codices', name: 'The codices differ' },
  { id: 'yaa', name: 'Only a final yāʾ differs' },
];

/** Whether a word is among those a choice asks for. A final ya is kept apart, so it does not swamp the rest. */
export const hasRasm = (rasm: WordRasm | undefined, filter: RasmFilter): boolean =>
  Boolean(rasm) && (filter === 'any' ? rasm?.kind !== 'yaa' : rasm?.kind === filter);

/** What a word's entry says of its spelling, after the words "Skeletal text". */
export const rasmNote = (rasm: Pick<WordRasm, 'note'>): string => rasm.note ?? 'The forms differ in a final yāʾ.';

/** A word's skeletal text where its forms differ in it, or an error where that was not written for these forms in this order. */
export function rasmFor(entry: RasmEntry | undefined, forms: string[], ref: string): WordRasm | undefined {
  if (!entry) return undefined;
  if (entry.forms.join('|') !== forms.join('|') || entry.spelling.length !== forms.length) {
    throw new Error(`Qira'at: the skeletal text of ${ref} is for ${entry.forms.join(', ')}, but its forms are ${forms.join(', ')}.`);
  }
  const { kind, spelling, note, cite } = entry;
  return { kind, spelling, ...(note ? { note } : {}), ...(cite ? { cite } : {}) };
}
