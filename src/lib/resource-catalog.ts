/* The catalog on /resources: the pills narrow the list to one kind and the
   search field narrows it further.

     .chip[data-format]     a pill; an empty data-format shows every kind.
                            Without script it is a link to its section
     #resource-query        the search field, hidden until this runs
     [data-resource]        an entry, with data-format and data-search
     .rs-group              a kind; it hides when none of its entries match
     [data-resource-reset]  clears both

   Both choices are kept in the URL (?format=, ?q=) so a view can be shared. */

export interface ResourceCatalog {
  /** Clears the search and the filter if they hide this entry. */
  reveal: (id: string) => void;
}

const plainClick = (event: MouseEvent): boolean => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);

function syncUrl(query: string, format: string): void {
  const url = new URL(location.href);
  for (const [key, value] of [['q', query], ['format', format]]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(history.state, '', url);
}

/** "/" moves to the search field from anywhere on the page. */
function searchShortcut(input: HTMLInputElement | null): void {
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    event.preventDefault();
    input?.focus();
  });
}

export function initResourceCatalog(page: HTMLElement): ResourceCatalog {
  const input = page.querySelector<HTMLInputElement>('#resource-query');
  const count = page.querySelector<HTMLElement>('#resource-count');
  const empty = page.querySelector<HTMLElement>('#resource-empty');
  const resets = [...page.querySelectorAll<HTMLButtonElement>('[data-resource-reset]')];
  const chips = [...page.querySelectorAll<HTMLAnchorElement>('.chip')];
  const entries = [...page.querySelectorAll<HTMLElement>('[data-resource]')];
  const groups = [...page.querySelectorAll<HTMLElement>('.rs-group')];
  const params = new URLSearchParams(location.search);
  const wanted = params.get('format') ?? '';
  let format = chips.some((chip) => chip.dataset.format === wanted) ? wanted : '';
  if (input) input.value = params.get('q') ?? '';

  page.querySelectorAll<HTMLElement>('[data-js-only]').forEach((element) => { element.hidden = false; });

  const apply = (): void => {
    const query = (input?.value ?? '').trim().toLowerCase();
    for (const entry of entries) {
      entry.hidden = !((!query || (entry.dataset.search ?? '').includes(query)) && (!format || entry.dataset.format === format));
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-resource]:not([hidden])');
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.format === format));

    const visible = entries.filter((entry) => !entry.hidden).length;
    if (count) count.textContent = visible < entries.length ? `${visible} of ${entries.length} entries` : `${entries.length} entries`;
    for (const reset of resets) reset.hidden = !query && !format;
    if (empty) empty.hidden = visible > 0;
    syncUrl(query, format);
  };

  const clear = (): void => {
    if (input) input.value = '';
    format = '';
    apply();
  };
  const choose = (chip: HTMLElement): void => {
    format = chip.dataset.format === format ? '' : chip.dataset.format ?? '';
    apply();
  };

  for (const chip of chips) {
    chip.setAttribute('role', 'button');
    chip.addEventListener('click', (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      choose(chip);
    });
    chip.addEventListener('keydown', (event) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      choose(chip);
    });
  }
  input?.addEventListener('input', apply);
  for (const reset of resets) {
    reset.addEventListener('click', () => {
      clear();
      input?.focus();
    });
  }
  searchShortcut(input);
  apply();

  return { reveal: (id) => { if (document.getElementById(id)?.hidden) clear(); } };
}
