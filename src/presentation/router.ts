import { signal } from '@preact/signals';
import { transitionScreen, type Direction } from './motion';

export const ROUTES = {
  today: '/hoje', calendar: '/agenda', workouts: '/treinos', treadmill: '/esteira', settings: '/ajustes', planner: '/programar',
  workout: (id: string) => `/treinos/${encodeURIComponent(id)}`,
  treadmillEditor: (id: string) => `/esteira/${encodeURIComponent(id)}`,
  pace: (id: string) => `/ajustes/${encodeURIComponent(id)}`,
} as const;

const TAB_ORDER: readonly string[] = [ROUTES.today, ROUTES.calendar, ROUTES.workouts, ROUTES.treadmill, ROUTES.settings];

export const NEW_ID = 'novo';

export interface Route {
  readonly section: string;
  readonly id: string | null;
}

function parseHash(): Route {
  const [, section = '', id] = location.hash.replace(/^#/, '').split('/');
  return { section: `/${section || 'hoje'}`, id: id ? decodeURIComponent(id) : null };
}

export const route = signal<Route>(parseHash());

export function tabIndexOf(section: string): number {
  const tab = section === ROUTES.planner ? ROUTES.calendar : section;
  return Math.max(0, TAB_ORDER.indexOf(tab));
}

/** Screens sit on a line: tabs from left to right, with the inner screens of a tab right after it. */
function positionOf({ section, id }: Route): number {
  const isInnerScreen = id !== null || section === ROUTES.planner;
  return tabIndexOf(section) * 2 + (isInnerScreen ? 1 : 0);
}

function directionTo(target: Route): Direction {
  return positionOf(target) < positionOf(route.value) ? 'backward' : 'forward';
}

function showCurrentRoute(): void {
  route.value = parseHash();
  window.scrollTo(0, 0);
}

let isAnimatedBySystem = false;
window.addEventListener('popstate', (event) => {
  isAnimatedBySystem = event.hasUAVisualTransition;
});

window.addEventListener('hashchange', () => {
  if (isAnimatedBySystem) showCurrentRoute();
  else transitionScreen(directionTo(parseHash()), showCurrentRoute);
});

export function navigate(path: string): void {
  location.hash = path;
}

export function replaceRoute(path: string): void {
  location.replace(`#${path}`);
}
