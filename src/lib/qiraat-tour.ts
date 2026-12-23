/* The walkthrough on the Atlas front page. It only says which step is on: the
   window beside the steps is moved by qiraat-tour.css, and the bar that fills
   beside a step is a CSS animation whose end brings the next one, so nothing
   runs on a timer. It goes round until it is paused, and holds still while the
   window is off screen. A chosen step plays from its start and goes on from
   there. The speed is the playback rate of the animations themselves. Under
   reduced motion it never plays, and the steps are only chosen. */

/* The start of the animation's name: the bar fills down beside the steps, or across over them. */
const FILL = 'qa-tour-fill';

export function initTour(root: ParentNode): void {
  const tour = root.querySelector<HTMLElement>('[data-qa-tour]');
  const view = tour?.querySelector<HTMLElement>('[data-qa-tour-window]');
  const controls = tour?.querySelector<HTMLElement>('[data-qa-tour-controls]');
  const play = tour?.querySelector<HTMLButtonElement>('[data-qa-tour-play]');
  const speed = tour?.querySelector<HTMLInputElement>('[data-qa-tour-speed]');
  const shown = tour?.querySelector<HTMLElement>('[data-qa-tour-rate]');
  if (!tour || !view || !controls || !play || !speed || !shown || tour.dataset.ready) return;
  tour.dataset.ready = '1';
  const buttons = [...tour.querySelectorAll<HTMLButtonElement>('[data-qa-tour-step]')];
  const plays = 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let step = 1;
  let playing = plays;
  let onScreen = false;

  const setPace = (): void => {
    const rate = Number(speed.value);
    for (const animation of tour.getAnimations({ subtree: true })) animation.updatePlaybackRate(rate);
  };

  const go = (to: number): void => {
    step = to;
    tour.dataset.step = String(to);
    for (const button of buttons) {
      if (Number(button.dataset.qaTourStep) === to) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    /* Two steps can share an animation, which would not start again by itself. */
    for (const animation of tour.getAnimations({ subtree: true })) {
      if (animation instanceof CSSAnimation) animation.currentTime = 0;
    }
    setPace();
  };

  const hold = (): void => {
    tour.toggleAttribute('data-playing', playing);
    tour.toggleAttribute('data-motion-paused', !playing || !onScreen);
    play.textContent = playing ? 'Pause' : 'Play';
  };

  for (const button of buttons) {
    button.addEventListener('click', () => {
      playing = plays;
      if (plays) hold();
      go(Number(button.dataset.qaTourStep));
    });
  }
  if (plays) {
    tour.toggleAttribute('data-auto', true);
    hold();
  }
  go(1);
  requestAnimationFrame(() => requestAnimationFrame(() => tour.toggleAttribute('data-live', true)));
  if (!plays) return;

  controls.hidden = false;
  play.addEventListener('click', () => {
    playing = !playing;
    hold();
  });
  speed.addEventListener('input', () => {
    shown.textContent = `${Number(speed.value)}×`;
    speed.setAttribute('aria-valuetext', `${Number(speed.value)} times`);
    setPace();
  });
  tour.addEventListener('animationend', (event) => {
    if (event.animationName.startsWith(FILL)) go(step % buttons.length + 1);
  });
  const observer = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    hold();
  }, { threshold: 0.4 });
  observer.observe(view);
  document.addEventListener('astro:before-swap', () => observer.disconnect(), { once: true });
}
