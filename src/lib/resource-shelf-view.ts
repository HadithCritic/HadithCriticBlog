/* The shelf at the head of /resources.

     [data-shelf]            the shelf
     [data-spine]            a spine, a link to its entry in the catalog,
                             with data-title and data-measure
     [data-shelf-readout]    the line under the shelf that names the spine
                             under the pointer or the focus

   The shelf is one stop for the Tab key; the arrow keys, Home and End move
   along it. Without script every spine is an ordinary link. */

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** `reveal` puts an entry back in view when a search or filter has hidden it. */
export function initResourceShelf(page: HTMLElement, reveal: (id: string) => void): void {
  const shelf = page.querySelector<HTMLElement>('[data-shelf]');
  if (!shelf) return;
  const spines = [...shelf.querySelectorAll<HTMLAnchorElement>('[data-spine]')];
  const readout = shelf.querySelector<HTMLElement>('[data-shelf-readout]');
  const title = shelf.querySelector<HTMLElement>('[data-shelf-title]');
  const measure = shelf.querySelector<HTMLElement>('[data-shelf-measure]');
  const spineAt = (target: EventTarget | null): HTMLAnchorElement | null => (target instanceof Element ? target.closest<HTMLAnchorElement>('[data-spine]') : null);

  const describe = (spine: HTMLAnchorElement | null): void => {
    if (title) title.textContent = spine?.dataset.title ?? `${spines.length} spines`;
    if (measure) measure.textContent = spine?.dataset.measure ?? 'Point to one for its title; select it for its entry';
  };
  const hold = (current: HTMLAnchorElement): void => {
    for (const spine of spines) spine.tabIndex = spine === current ? 0 : -1;
  };

  shelf.addEventListener('pointerover', (event) => {
    const spine = spineAt(event.target);
    if (spine) describe(spine);
  });
  shelf.addEventListener('pointerleave', () => describe(null));
  shelf.addEventListener('focusin', (event) => {
    const spine = spineAt(event.target);
    if (!spine) return;
    hold(spine);
    describe(spine);
  });
  shelf.addEventListener('focusout', () => describe(null));
  shelf.addEventListener('keydown', (event) => {
    const spine = spineAt(event.target);
    if (!spine || event.altKey || event.ctrlKey || event.metaKey) return;
    const last = spines.length - 1;
    const step = STEP[event.key];
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : step ? Math.min(last, Math.max(0, spines.indexOf(spine) + step)) : -1;
    if (next < 0) return;
    event.preventDefault();
    spines[next].focus();
  });
  shelf.addEventListener('click', (event) => {
    const spine = spineAt(event.target);
    if (spine) reveal(spine.hash.slice(1));
  });

  if (spines.length) hold(spines[0]);
  if (readout) readout.hidden = false;
  describe(null);
}
