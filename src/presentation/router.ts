import { signal } from '@preact/signals';

export const ROUTES = {
  today: '/hoje', calendar: '/agenda', workouts: '/treinos', treadmill: '/esteira', settings: '/ajustes', planner: '/programar',
  workout: (id: string) => `/treinos/${encodeURIComponent(id)}`,
  treadmillEditor: (id: string) => `/esteira/${encodeURIComponent(id)}`,
  pace: (id: string) => `/ajustes/${encodeURIComponent(id)}`,
} as const;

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

window.addEventListener('hashchange', () => {
  route.value = parseHash();
  window.scrollTo(0, 0);
});

export function navigate(path: string): void {
  location.hash = path;
}

export function replaceRoute(path: string): void {
  location.replace(`#${path}`);
}
