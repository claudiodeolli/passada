import { useApp } from '../appContext';
import { PageHeader } from '../components/PageHeader';
import { WorkoutSummary } from '../components/WorkoutSummary';
import { t } from '../i18n/ptBR';
import { NEW_ID, ROUTES } from '../router';

export function WorkoutsScreen() {
  const { workouts } = useApp().store.data.value;
  return (
    <main class="screen">
      <PageHeader title={t.tabs.workouts} />
      <a class="primary" href={`#${ROUTES.workout(NEW_ID)}`}>{t.workouts.create}</a>
      {workouts.length === 0 && <p class="hint">{t.workouts.empty}</p>}
      <ul class="workouts">
        {workouts.map((workout) => (
          <li key={workout.id}>
            <a href={`#${ROUTES.workout(workout.id)}`}>
              <h2>{workout.name}</h2>
              <WorkoutSummary workout={workout} />
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
