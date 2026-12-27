/* The pop-up with a folio of a manuscript: photograph and transcription. */
const HOME = '/projects/variants/manuscripts';

/** A word: its letters, the state of each letter or '', then surah, verse, first and last word. */
type FolioWord = [text: string, states: string, surah?: number, verse?: number, first?: number, last?: number];

interface Folio {
  name: string;
  place: string;
  when: string;
  folio: string;
  /** Who transcribed it. */
  by: string;
  url?: string;
  /** Whose photograph it is; missing where there is none. */
  credit?: string;
  before?: string;
  after?: string;
  lines: Array<[number: string, words: FolioWord[]]>;
}

interface Target {
  id: string;
  folio: string;
  /** surah:verse:first-last */
  at: string;
}

export interface Range {
  surah: number;
  verse: number;
  first: number;
  last: number;
}

export function parseRange(at: string): Range {
  const [surah, verse, words] = at.split(':');
  const [first, last = first] = words.split('-').map(Number);
  return { surah: Number(surah), verse: Number(verse), first, last };
}

/** The letters of a word in runs of the same state. */
export function runs(text: string, states: string): Array<{ text: string; state: string }> {
  if (!states) return [{ text, state: 'w' }];
  const letters = [...text];
  return letters.reduce<Array<{ text: string; state: string }>>((done, letter, i) => {
    const state = 'uxmd'.includes(states[i]) ? states[i] : 'w';
    const last = done.at(-1);
    return last?.state === state ? [...done.slice(0, -1), { text: last.text + letter, state }] : [...done, { text: letter, state }];
  }, []);
}

const fileOf = (folio: string) => folio.replace(/[^A-Za-z0-9.-]/g, '_');

function wordNode(word: FolioWord, range: Range): HTMLElement {
  const [text, states, surah, verse, first = 0, last = 0] = word;
  const wanted = surah === range.surah && verse === range.verse && first <= range.last && last >= range.first;
  const node = document.createElement(wanted ? 'mark' : 'span');
  for (const run of runs(text, states)) {
    if (run.state === 'w') node.append(run.text);
    else {
      const part = document.createElement('i');
      part.className = `qv-${run.state}`;
      part.textContent = run.text;
      node.appendChild(part);
    }
  }
  return node;
}

function lineNode([number, words]: Folio['lines'][number], range: Range, before: string): { line: HTMLElement; verse: string } {
  const line = document.createElement('li');
  line.dataset.line = number;
  let verse = before;
  for (const word of words) {
    const here = word[2] ? `${word[2]}:${word[3]}` : '';
    if (here && here !== verse) {
      const label = document.createElement('small');
      label.textContent = here;
      line.appendChild(label);
      line.append(' ');
      verse = here;
    }
    line.appendChild(wordNode(word, range));
    line.append(' ');
  }
  return { line, verse };
}

interface FolioList {
  manuscripts: Record<string, { name: string; when?: string }>;
  verses: Record<string, Array<[id: number, folio: string, photo?: 1]>>;
}

/** Lists the folios of a verse when its list is opened for the first time. */
function initFolioLists(root: Document): void {
  const data = root.getElementById('qv-folios')?.textContent;
  if (!data) return;
  const { manuscripts, verses } = JSON.parse(data) as FolioList;
  for (const details of root.querySelectorAll<HTMLDetailsElement>('[data-qv-leaves]')) {
    details.addEventListener('toggle', () => {
      const at = details.dataset.qvLeaves!;
      const list = root.createElement('ul');
      for (const [id, folio, photo] of verses[at.split(':')[1]] ?? []) {
        const { name, when } = manuscripts[id];
        const item = root.createElement('li');
        const link = root.createElement('button');
        link.type = 'button';
        link.className = 'qv-folio';
        link.textContent = `${name}, ${folio}`;
        Object.assign(link.dataset, { ms: String(id), folio, at });
        const small = root.createElement('small');
        small.textContent = [when, photo ? 'photograph' : 'transcription only'].filter(Boolean).join(', ');
        item.appendChild(link);
        item.appendChild(small);
        list.appendChild(item);
      }
      details.appendChild(list);
    }, { once: true });
  }
}

export function initManuscripts(root: Document): void {
  initFolioLists(root);
  const dialog = root.querySelector<HTMLDialogElement>('[data-qv-ms]');
  if (!dialog) return;
  const part = <T extends HTMLElement>(name: string) => dialog.querySelector<T>(`[data-ms-${name}]`)!;
  const title = part('title');
  const where = part('where');
  const body = part('body');
  const zoom = part<HTMLButtonElement>('zoom');
  const photo = part<HTMLImageElement>('photo');
  const credit = part('credit');
  const status = part('status');
  const lines = part('lines');
  const by = part('by');
  const turns = [...dialog.querySelectorAll<HTMLButtonElement>('[data-ms-turn]')];
  let current: Target | undefined;
  let folio: Folio | undefined;

  const setZoom = (on: boolean) => {
    zoom.setAttribute('aria-pressed', String(on));
    zoom.title = on ? 'Show the whole folio' : 'Enlarge the photograph';
  };

  const noPhoto = (text: string) => {
    body.dataset.photo = 'none';
    status.textContent = text;
  };

  const fill = (one: Folio, target: Target) => {
    title.textContent = `${one.name}, folio ${one.folio}`;
    where.textContent = [one.place, one.when].filter(Boolean).join(', ');
    status.textContent = '';
    setZoom(false);
    if (one.credit === undefined) noPhoto('There is no photograph of this folio here.');
    else {
      body.dataset.photo = 'shown';
      photo.alt = `${one.name}, folio ${one.folio}`;
      photo.src = `${HOME}/photos/${target.id}/${fileOf(one.folio)}.jpg`;
      credit.textContent = one.credit && `Photograph: ${one.credit}`;
    }
    const range = parseRange(target.at);
    let verse = '';
    lines.replaceChildren(
      ...one.lines.map((words) => {
        const made = lineNode(words, range, verse);
        verse = made.verse;
        return made.line;
      }),
    );
    by.textContent = `Transcription: ${one.by}. `;
    if (one.url) {
      const link = document.createElement('a');
      link.href = one.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open the folio at Corpus Coranicum';
      by.appendChild(link);
    }
    for (const turn of turns) turn.disabled = !one[turn.dataset.msTurn as 'before' | 'after'];
    lines.querySelector('mark')?.scrollIntoView({ block: 'center' });
  };

  const open = async (target: Target) => {
    current = target;
    folio = undefined;
    title.textContent = `Folio ${target.folio}`;
    where.textContent = '';
    credit.textContent = '';
    by.textContent = '';
    lines.replaceChildren();
    photo.removeAttribute('src');
    body.dataset.photo = 'none';
    status.textContent = 'Loading the folio.';
    for (const turn of turns) turn.disabled = true;
    if (!dialog.open) dialog.showModal();
    try {
      const answer = await fetch(`${HOME}/text/${target.id}/${fileOf(target.folio)}.json`);
      if (!answer.ok) throw new Error(String(answer.status));
      const one = (await answer.json()) as Folio;
      if (current !== target) return;
      folio = one;
      fill(one, target);
    } catch {
      if (current === target) status.textContent = 'This folio could not be loaded. The manuscripts are only on the computer that holds the project.';
    }
  };

  root.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-ms]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    void open({ id: link.dataset.ms!, folio: link.dataset.folio!, at: link.dataset.at! });
  });
  root.addEventListener('keydown', (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-ms][role="button"]');
    if (link && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      link.click();
    }
  });
  for (const turn of turns) {
    turn.addEventListener('click', () => {
      const next = folio?.[turn.dataset.msTurn as 'before' | 'after'];
      if (next && current) void open({ ...current, folio: next });
    });
  }
  photo.addEventListener('error', () => {
    if (photo.getAttribute('src')) noPhoto('The photograph of this folio is not on this computer yet.');
  });
  zoom.addEventListener('click', () => setZoom(zoom.getAttribute('aria-pressed') !== 'true'));
  /* A click on the dark ground beside the pop-up closes it too. */
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    current = undefined;
    photo.removeAttribute('src');
  });
}
