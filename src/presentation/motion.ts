export type Direction = 'forward' | 'backward';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export const prefersReducedMotion = (): boolean => reducedMotion.matches;

/** Preact renders in a microtask, so a macrotask is late enough to find the new screen in the document. */
const nextRender = () => new Promise<void>((resolve) => { setTimeout(resolve); });

/** The change is applied on a later frame: never wrap anything that iOS only allows inside the tap, such as audio. */
export function transitionScreen(direction: Direction, change: () => void): void {
  if (!('startViewTransition' in document) || prefersReducedMotion()) {
    change();
    return;
  }
  document.documentElement.dataset.direction = direction;
  const transition = document.startViewTransition(async () => {
    change();
    await nextRender();
  });
  // Rejects when another tap interrupts the animation; the screen change itself still happens.
  transition.ready.catch((reason: unknown) => console.debug('Screen animation skipped', reason));
}

export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

/** Lets the running screen grow out of the button that started it. */
export function rememberOrigin(element: Element): void {
  const { left, top, width, height } = element.getBoundingClientRect();
  const { style } = document.documentElement;
  style.setProperty('--origin-x', `${left + width / 2}px`);
  style.setProperty('--origin-y', `${top + height / 2}px`);
}
