/* The filter of a surah page of the Qur'an Variants Atlas. It hides readings,
   then places and verses with none left. The choices stand in the address. */
const plain = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036fʿʾ’']/g, '').toLowerCase();

const TEXT_KINDS = ['letters', 'words', 'added', 'absent', 'moved'];

export function initVariantsPage(root: Document): void {
  const page = root.querySelector<HTMLElement>('[data-qv-page]');
  const form = page?.querySelector<HTMLFormElement>('[data-qv-filter]');
  if (!page || !form) return;

  const status = page.querySelector<HTMLElement>('[data-qv-status]')!;
  const reset = page.querySelector<HTMLButtonElement>('[data-qv-reset]')!;
  const empty = page.querySelector<HTMLElement>('[data-qv-empty]')!;
  const jump = form.querySelector<HTMLElement>('[data-qv-verse]') as unknown as HTMLSelectElement;
  const rows = [...page.querySelectorAll<HTMLElement>('[data-wording]')].map((row) => ({
    row,
    has: (row.dataset.has ?? '').split(' '),
    kind: row.dataset.kind ?? '',
    canon: row.dataset.canon !== undefined,
    names: plain(row.dataset.names ?? ''),
    more: row.querySelector<HTMLDetailsElement>('.qv-more'),
  }));
  const all = status.textContent ?? '';
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
  const names = ['source', 'kind', 'find'];

  const apply = () => {
    const [source, kind, find] = names.map((name) => field(name).value.trim());
    const wanted = plain(find);
    let count = 0;
    for (const one of rows) {
      const fits =
        (!source || (source === 'ten' ? one.canon : source === 'outside' ? !one.canon : one.has.includes(source))) &&
        (!kind || (kind === 'text' ? TEXT_KINDS.includes(one.kind) : one.kind === kind)) &&
        (!wanted || one.names.includes(wanted));
      one.row.hidden = !fits;
      /* A name found at the end of a long list is shown. */
      if (one.more) one.more.open = Boolean(wanted) && plain(one.more.textContent ?? '').includes(wanted);
      if (fits) count += 1;
    }
    for (const passage of page.querySelectorAll<HTMLElement>('[data-passage]')) passage.hidden = !passage.querySelector('[data-wording]:not([hidden])');
    let verses = 0;
    for (const verse of page.querySelectorAll<HTMLElement>('[data-verse]')) {
      verse.hidden = !verse.querySelector('[data-passage]:not([hidden])') && Boolean(source || kind || wanted);
      if (!verse.hidden) verses += 1;
    }
    const filtered = Boolean(source || kind || wanted);
    status.textContent = filtered ? `${count} ${count === 1 ? 'reading' : 'readings'} in ${verses} ${verses === 1 ? 'verse' : 'verses'}` : all;
    reset.hidden = !filtered;
    empty.hidden = count > 0;
    const url = new URL(location.href);
    for (const name of names) {
      if (field(name).value) url.searchParams.set(name, field(name).value);
      else url.searchParams.delete(name);
    }
    history.replaceState(null, '', url);
  };

  const params = new URLSearchParams(location.search);
  for (const name of names) field(name).value = params.get(name) ?? '';
  form.hidden = false;
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', (event) => {
    if (event.target !== jump && event.target !== surah) apply();
  });
  jump.addEventListener('change', () => {
    if (jump.value) location.hash = `v${jump.value}`;
    jump.value = '';
  });
  const surah = form.querySelector<HTMLElement>('[data-qv-surah]') as unknown as HTMLSelectElement;
  surah.addEventListener('change', () => {
    location.href = surah.value + location.search;
  });
  reset.addEventListener('click', () => {
    for (const name of names) field(name).value = '';
    apply();
  });
  if (names.some((name) => field(name).value)) apply();
}
