/* Blog archive and branch hubs: full-text search and order.

   The archive is complete without this module: every study is listed, and
   each branch chip is a link to that branch's own page. With script, the
   search field appears and reaches into the full text through
   /search-index.json, and the state is kept in the URL (?q=, ?order=oldest)
   so a searched view can be shared and survives a reload.

   Branches are pages, not filters: /blogs?category=X, an address the
   archive used to keep, is sent on to X's page with its search and order. */

interface SearchSection {
  heading: string;
  slug: string;
  text: string;
}

interface SearchDoc {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  sections: SearchSection[];
  fullText: string;
}

interface Match {
  section: SearchSection | null;
  snippet: string;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function snippetOf(text: string, term: string): string {
  const at = text.toLowerCase().indexOf(term);
  if (at === -1) return '';
  const start = Math.max(0, at - 70);
  const end = Math.min(text.length, at + term.length + 90);
  const body = `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
  return escapeHtml(body).replace(
    new RegExp(`(${escapeRegExp(escapeHtml(term))})`, 'gi'),
    '<mark class="search-match-mark">$1</mark>'
  );
}

/* The first section whose heading or text holds the term, else the full text. */
function findMatch(doc: SearchDoc | undefined, term: string): Match | null {
  if (!doc) return null;
  for (const section of doc.sections) {
    const inText = section.text.toLowerCase().includes(term);
    if (inText || section.heading.toLowerCase().includes(term)) {
      return { section, snippet: snippetOf(inText ? section.text : section.heading, term) };
    }
  }
  if (doc.fullText.toLowerCase().includes(term)) return { section: null, snippet: snippetOf(doc.fullText, term) };
  return null;
}

/* /blogs?category=Name&q=… goes to that branch's page, keeping q and order.
   Returns true when the page is being replaced. */
function redirectLegacyBranch(page: HTMLElement): boolean {
  const params = new URLSearchParams(location.search);
  const wanted = params.get('category')?.trim().toLowerCase();
  if (!wanted || page.dataset.branch) return false;
  const link = [...page.querySelectorAll<HTMLAnchorElement>('#bi-filters a[data-category]')].find(
    (item) => (item.dataset.category ?? '').toLowerCase() === wanted
  );
  params.delete('category');
  const rest = params.toString();
  if (!link) {
    history.replaceState(null, '', `${location.pathname}${rest ? `?${rest}` : ''}${location.hash}`);
    return false;
  }
  location.replace(`${link.pathname}${rest ? `?${rest}` : ''}`);
  return true;
}

function initArchive(): void {
  const page = document.querySelector<HTMLElement>('.bi-page');
  /* DOMContentLoaded and astro:page-load can both fire; bind once. */
  if (!page || page.dataset.hcInit === 'true') return;
  page.dataset.hcInit = 'true';

  if (redirectLegacyBranch(page)) return;

  const rows = [...page.querySelectorAll<HTMLLIElement>('.bi-row')];
  const years = [...page.querySelectorAll<HTMLElement>('.bi-year')];
  const ledger = page.querySelector<HTMLElement>('#ledger');
  const input = page.querySelector<HTMLInputElement>('#archive-search-input');
  const clear = page.querySelector<HTMLButtonElement>('#archive-search-clear');
  const reset = page.querySelector<HTMLButtonElement>('#archive-reset-btn');
  const empty = page.querySelector<HTMLElement>('#ledger-empty');
  const emptyReset = page.querySelector<HTMLButtonElement>('#ledger-empty-reset');
  const status = page.querySelector<HTMLElement>('#archive-result-count .bi-status-text');
  /* Cast: the worker types in scope shadow the DOM's select element. */
  const order = page.querySelector('#archive-order') as unknown as HTMLSelectElement | null;

  page.querySelectorAll<HTMLElement>('[data-js-only]').forEach((element) => (element.hidden = false));

  /* The branch a hub lists, which its count names; empty on /blogs. */
  const hub = page.dataset.branch ?? '';
  let query = '';

  /* On a phone the chips scroll sideways; bring the hub's own into view. */
  const filterNav = page.querySelector<HTMLElement>('.bi-filter-nav');
  const here = filterNav?.querySelector<HTMLElement>('[aria-current="page"]');
  if (filterNav && here && filterNav.scrollWidth > filterNav.clientWidth) {
    const offset = here.getBoundingClientRect().left - filterNav.getBoundingClientRect().left;
    filterNav.scrollLeft += offset - (filterNav.clientWidth - here.offsetWidth) / 2;
  }

  /* Full-text index, fetched on the first search. */
  const docs = new Map<string, SearchDoc>();
  let indexRequest: Promise<void> | null = null;
  const loadIndex = (): Promise<void> => {
    indexRequest ??= fetch('/search-index.json')
      .then((response) => (response.ok ? (response.json() as Promise<SearchDoc[]>) : []))
      .then((list) => {
        list.forEach((doc) => docs.set(doc.id, doc));
        if (query) apply();
      })
      .catch(() => {
        /* Titles and abstracts still match without the full-text index. */
      });
    return indexRequest;
  };

  const syncUrl = (): void => {
    const url = new URL(location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (order?.value === 'oldest') url.searchParams.set('order', 'oldest');
    else url.searchParams.delete('order');
    history.replaceState(null, '', url);
  };

  const renderMatch = (row: HTMLLIElement, match: Match | null): void => {
    const id = row.dataset.id ?? '';
    const link = row.querySelector<HTMLAnchorElement>('.bi-row__link');
    const box = row.querySelector<HTMLElement>('.bi-row__match');
    const desc = row.querySelector<HTMLElement>('.bi-row__desc');
    link?.setAttribute('href', match?.section?.slug ? `/blogs/${id}/#${match.section.slug}` : `/blogs/${id}/`);
    if (!box) return;
    if (match?.snippet) {
      const where = match.section ? match.section.heading : 'the text of the study';
      box.innerHTML =
        `<p class="bi-match__where">Matched in ${escapeHtml(where)}</p>` +
        `<p class="bi-match__text">${match.snippet}</p>`;
      box.hidden = false;
      if (desc) desc.hidden = true;
    } else {
      box.innerHTML = '';
      box.hidden = true;
      if (desc) desc.hidden = false;
    }
  };

  const apply = (): void => {
    let visible = 0;
    for (const row of rows) {
      let match: Match | null = null;
      let matches = !query;
      if (query) {
        match = findMatch(docs.get(row.dataset.id ?? ''), query);
        matches = (row.dataset.search ?? '').includes(query) || match !== null;
      }
      const show = matches;
      row.hidden = !show;
      renderMatch(row, show ? match : null);
      if (show) visible += 1;
    }

    for (const year of years) {
      const shown = year.querySelectorAll('.bi-row:not([hidden])').length;
      year.hidden = shown === 0;
      const count = year.querySelector<HTMLElement>('.bi-year__count');
      if (count) {
        const total = Number(count.dataset.total ?? shown);
        const noun = (n: number) => (n === 1 ? 'study' : 'studies');
        count.textContent = shown === total ? `${total} ${noun(total)}` : `${shown} of ${total} ${noun(total)}`;
      }
    }

    if (empty) empty.hidden = visible > 0;
    if (reset) reset.hidden = !query;
    if (clear) clear.hidden = !query;

    if (status) {
      const noun = visible === 1 ? 'study' : 'studies';
      const branch = hub ? ` in <strong>${escapeHtml(hub)}</strong>` : '';
      status.innerHTML = query
        ? `<strong>${visible}</strong> ${noun} matching “${escapeHtml(query)}”${branch}`
        : hub
          ? `<strong>${visible}</strong> ${noun}${branch}`
          : `<strong>${visible}</strong> studies in the archive`;
    }
  };

  /* Newest first is the server order; oldest first reverses it. The blog
     index and the branch hubs are each one grid of cards; year groups are
     still sorted as whole groups where a page has them. */
  const sort = (): void => {
    if (!ledger) return;
    const direction = order?.value === 'oldest' ? 1 : -1;
    const sortRows = (list: Element): void => {
      [...list.querySelectorAll<HTMLLIElement>(':scope > .bi-row')]
        .sort((a, b) =>
          (Number(a.dataset.timestamp) - Number(b.dataset.timestamp)) * direction ||
          (Number(a.dataset.folio) - Number(b.dataset.folio)) * direction
        )
        .forEach((row) => list.appendChild(row));
    };
    if (years.length === 0) {
      sortRows(ledger);
      return;
    }
    [...years]
      .sort((a, b) => (Number(a.dataset.year) - Number(b.dataset.year)) * direction)
      .forEach((year) => {
        const list = year.querySelector('.bi-ledger');
        if (list) sortRows(list);
        ledger.appendChild(year);
      });
  };

  const resetAll = (): void => {
    query = '';
    if (input) input.value = '';
    syncUrl();
    apply();
  };

  input?.addEventListener('input', () => {
    query = input.value.trim().toLowerCase();
    if (query) void loadIndex();
    syncUrl();
    apply();
  });

  input?.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !input.value) return;
    input.value = '';
    query = '';
    syncUrl();
    apply();
  });

  clear?.addEventListener('click', () => {
    if (input) {
      input.value = '';
      input.focus();
    }
    query = '';
    syncUrl();
    apply();
  });

  order?.addEventListener('change', () => {
    sort();
    syncUrl();
  });

  reset?.addEventListener('click', resetAll);
  emptyReset?.addEventListener('click', resetAll);

  page.querySelector<HTMLFormElement>('#archive-search-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    input?.dispatchEvent(new Event('input'));
  });

  /* Deep links. */
  const params = new URLSearchParams(location.search);
  const requested = params.get('q');
  if (requested && input) {
    input.value = requested;
    query = requested.trim().toLowerCase();
    void loadIndex();
  }
  if (order && params.get('order') === 'oldest') {
    order.value = 'oldest';
    sort();
  }
  apply();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initArchive, { once: true });
} else {
  initArchive();
}
document.addEventListener('astro:page-load', initArchive);
