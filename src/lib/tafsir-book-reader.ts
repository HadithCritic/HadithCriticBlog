/* What a commentary's reading page adds to the shared reader
   (history-reader.js): the menu of verses and the choice of languages. */

const LANG_KEY = 'hc-tafsir-lang';
const LANGS = ['both', 'en', 'ar'] as const;
type Lang = (typeof LANGS)[number];

const asLang = (value: string | undefined): Lang => LANGS.find((lang) => lang === value) ?? 'both';

function remember(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* Storage can be disabled: the choice lasts for this page. */
  }
}

function initLanguages(reader: HTMLElement): void {
  const buttons = [...reader.querySelectorAll<HTMLButtonElement>('[data-tb-lang]')];
  const show = (lang: Lang): void => {
    reader.dataset.lang = lang;
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.tbLang === lang)));
  };
  buttons.forEach((button) => button.addEventListener('click', () => {
    const lang = asLang(button.dataset.tbLang);
    show(lang);
    remember(lang);
  }));
  show(asLang(reader.dataset.lang));
}

/* The menu keeps its choice until the reader leaves it, so arrow keys can walk
   the verses. A jump takes the focus away, so it is given back. An address
   that is already open does not scroll by itself. */
function initVerses(reader: HTMLElement): void {
  const menu = reader.querySelector('[data-tb-verse]') as HTMLSelectElement | null;
  if (!menu) return;
  let jumping = false;
  menu.addEventListener('change', () => {
    const verse = Number.parseInt(menu.value, 10);
    if (!Number.isInteger(verse) || verse < 1) return;
    const target = `v${verse}`;
    jumping = true;
    if (location.hash === `#${target}`) document.getElementById(target)?.scrollIntoView();
    else location.hash = target;
    menu.focus({ preventScroll: true });
    jumping = false;
  });
  menu.addEventListener('blur', () => {
    if (!jumping) menu.value = '';
  });
}

export function initBookReader(): void {
  const reader = document.querySelector<HTMLElement>('[data-tb-reader]');
  if (!reader) return;
  initLanguages(reader);
  initVerses(reader);
}
