/* The privacy page's live line: what this site has saved in this browser, and
   a button that clears it.

     [data-saved]          the wrapper, hidden until this runs
     [data-saved-list]     the sentence that names what is saved
     [data-saved-clear]    the button; it shows only when something is saved
     [data-saved-without]  the advice for readers without script */

/** What each key the site writes to localStorage holds, in the reader's words. */
const NAMES: Record<string, string> = {
  'hc-hadith-view': 'the language in the hadith texts',
  'hc-hadith-chains': 'the chains setting in the hadith texts',
  'hc-history-last': 'your last place in a History book',
  'hc-history-reader-fs': 'the text size in the History books',
  'hc-history-tone': 'the page tone in the History books',
  'hc-tafsir-lang': 'the language in the tafsir readers',
  'hc-tafsir-size': 'the text size in the tafsir readers',
  'hc-tafsir-tone': 'the page color in the tafsir readers',
  'hc-tafsir-side': 'whether the contents are open in the tafsir readers',
  'hc-tafsir-last': 'your last place in the tafsir readers',
  'hc-tafsir-arabic': 'the Arabic setting in the tafsir readers',
  'tafsir-reader-size': 'the text size in the tafsir readers',
  'tafsir-reader-highlights': 'the highlights setting in the tafsir readers',
  'hc-shamail-theme': 'the page tone in the Shama\u2019il',
  'shamail-reading-mode': 'the page tone in the Shama\u2019il',
  'shamail-1-reading-mode': 'the page tone in the Shama\u2019il',
};

/** "a", "a and b", "a, b, and c". */
function joined(items: string[]): string {
  if (items.length < 3) return items.join(' and ');
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
}

/** The sentence for a set of storage keys. A key with no name here is shown as it is. */
export function savedSentence(keys: string[]): string {
  if (keys.length === 0) return 'Nothing is saved in this browser.';
  const named = [...new Set(keys.map((key) => NAMES[key] ?? `\u201c${key}\u201d`))].sort();
  return `Saved in this browser now: ${joined(named)}.`;
}

function savedKeys(): string[] | null {
  try {
    return Object.keys(localStorage);
  } catch {
    return null; /* Storage is blocked, so the site can save nothing. */
  }
}

export function initSavedSettings(root: ParentNode = document): void {
  const wrapper = root.querySelector<HTMLElement>('[data-saved]');
  const list = root.querySelector<HTMLElement>('[data-saved-list]');
  const clear = root.querySelector<HTMLButtonElement>('[data-saved-clear]');
  const without = root.querySelector<HTMLElement>('[data-saved-without]');
  if (!wrapper || !list || !clear) return;

  const show = (): void => {
    const keys = savedKeys() ?? [];
    list.textContent = savedSentence(keys);
    clear.hidden = keys.length === 0;
  };

  clear.addEventListener('click', () => {
    try {
      localStorage.clear();
    } catch {
      list.textContent = 'Your browser did not allow it. Clear this site\u2019s data in the browser\u2019s settings.';
      return;
    }
    show();
    /* The button is gone, so the sentence that reports the result takes focus. */
    list.focus();
  });

  wrapper.hidden = false;
  if (without) without.hidden = true;
  show();
}
