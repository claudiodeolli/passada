import type { CSSProperties } from 'preact';
import { useApp } from './appContext';
import { Icon, type IconName } from './components/Icon';
import { NoticeBar } from './components/NoticeBar';
import { t } from './i18n/ptBR';
import { route, ROUTES, tabIndexOf, type Route } from './router';
import { CalendarScreen } from './screens/CalendarScreen';
import { PaceEditorScreen } from './screens/PaceEditorScreen';
import { PlannerScreen } from './screens/PlannerScreen';
import { SessionScreen } from './screens/SessionScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TodayScreen } from './screens/TodayScreen';
import { TreadmillEditorScreen } from './screens/TreadmillEditorScreen';
import { TreadmillScreen } from './screens/TreadmillScreen';
import { WorkoutEditorScreen } from './screens/WorkoutEditorScreen';
import { WorkoutsScreen } from './screens/WorkoutsScreen';

const TABS: readonly { readonly name: IconName & keyof typeof t.tabs; readonly path: string }[] = [
  { name: 'today', path: ROUTES.today },
  { name: 'calendar', path: ROUTES.calendar },
  { name: 'workouts', path: ROUTES.workouts },
  { name: 'treadmill', path: ROUTES.treadmill },
  { name: 'settings', path: ROUTES.settings },
];

export function App() {
  const { sessions, store } = useApp();
  if (sessions.session.value) return <SessionScreen />;
  return (
    <>
      {store.hasStorageFailure.value && <p class="storage-failure" role="alert">{t.common.storageFailure}</p>}
      <CurrentScreen route={route.value} />
      <NoticeBar />
      <TabBar section={route.value.section} />
    </>
  );
}

function CurrentScreen({ route: { section, id } }: { readonly route: Route }) {
  switch (section) {
    case ROUTES.calendar: return <CalendarScreen />;
    case ROUTES.planner: return <PlannerScreen />;
    case ROUTES.workouts: return id ? <WorkoutEditorScreen key={id} id={id} /> : <WorkoutsScreen />;
    case ROUTES.treadmill: return id ? <TreadmillEditorScreen key={id} id={id} /> : <TreadmillScreen />;
    case ROUTES.settings: return id ? <PaceEditorScreen key={id} id={id} /> : <SettingsScreen />;
    default: return <TodayScreen />;
  }
}

function TabBar({ section }: { readonly section: string }) {
  const activeIndex = tabIndexOf(section);
  return (
    <nav class="tabs" style={{ '--active': activeIndex } as CSSProperties}>
      <i class="tab-indicator" aria-hidden="true" />
      {TABS.map(({ name, path }, index) => (
        <a key={name} href={`#${path}`} aria-current={index === activeIndex ? 'page' : undefined}>
          <Icon name={name} />{t.tabs[name]}
        </a>
      ))}
    </nav>
  );
}
