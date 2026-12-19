import { addDays, DAYS_PER_WEEK, startOfWeek, toIsoDate, type IsoDate } from '../../domain/calendar';
import { summarize } from '../../domain/history';
import type { Workout } from '../../domain/workout';
import { useApp } from '../appContext';
import { Section } from '../components/fields';
import { StartButton } from '../components/StartButton';
import { WorkoutSelect } from '../components/WorkoutSelect';
import { WorkoutSummary } from '../components/WorkoutSummary';
import { formatDistance, formatLongDate, formatMinutes, formatShortDate } from '../format';
import { t } from '../i18n/ptBR';
import { ROUTES } from '../router';
import { useState } from 'preact/hooks';

const RECENT_SESSIONS = 5;

export function TodayScreen() {
  const { store } = useApp();
  const today = toIsoDate(new Date());
  const [chosenId, setChosenId] = useState<string | null>(null);
  const planned = store.findWorkout(store.data.value.schedule[today]);
  const workout = store.findWorkout(chosenId ?? undefined) ?? planned;

  return (
    <main class="screen">
      <header class="page-header"><h1>{formatLongDate(today)}</h1></header>
      {workout ? <TodayWorkout workout={workout} today={today} /> : <NothingPlanned />}
      <div class="field">
        <span class="field-label">{t.today.doAnother}</span>
        <WorkoutSelect label={t.today.doAnother} value={chosenId} emptyLabel={t.today.chooseWorkout} onChange={setChosenId} />
      </div>
      <UpcomingDays today={today} />
      <History today={today} />
    </main>
  );
}

function TodayWorkout({ workout, today }: { readonly workout: Workout; readonly today: IsoDate }) {
  const { history } = useApp().store.data.value;
  const isDone = history.some((session) => session.isComplete && session.date === today && session.workoutName === workout.name);
  return (
    <article class="today">
      {isDone && <p class="done">{t.today.done}</p>}
      <h2>{workout.name}</h2>
      <WorkoutSummary workout={workout} />
      <StartButton workout={workout} label={isDone ? t.today.repeat : t.today.start} />
    </article>
  );
}

function NothingPlanned() {
  return (
    <article class="today">
      <p>{t.today.nothingPlanned}</p>
      <a class="secondary" href={`#${ROUTES.planner}`}>{t.today.program}</a>
    </article>
  );
}

function UpcomingDays({ today }: { readonly today: IsoDate }) {
  const { store } = useApp();
  const upcoming = Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(today, index + 1))
    .flatMap((date) => {
      const workout = store.findWorkout(store.data.value.schedule[date]);
      return workout ? [{ date, workout }] : [];
    });
  if (upcoming.length === 0) return null;
  return (
    <Section title={t.today.upcoming}>
      <ul class="rows">
        {upcoming.map(({ date, workout }) => (
          <li key={date}><span>{workout.name}</span><small>{formatShortDate(date)}</small></li>
        ))}
      </ul>
    </Section>
  );
}

function History({ today }: { readonly today: IsoDate }) {
  const { history } = useApp().store.data.value;
  const weekStart = startOfWeek(today);
  const week = summarize(history, weekStart, addDays(weekStart, DAYS_PER_WEEK - 1));
  if (history.length === 0) return <p class="hint">{t.today.noHistory}</p>;
  return (
    <>
      <Section title={t.today.thisWeek}>
        <p class="totals">
          <span>{t.today.sessions(week.sessionCount)}</span>
          <span>{formatMinutes(week.durationSeconds)}</span>
          <span>{formatDistance(week.distanceKm)}</span>
        </p>
      </Section>
      <Section title={t.today.recent}>
        <ul class="rows">
          {history.slice(0, RECENT_SESSIONS).map((session) => (
            <li key={session.id}>
              <span>{session.workoutName}{!session.isComplete && ` (${t.today.partial})`}</span>
              <small>{formatShortDate(session.date)}, {formatMinutes(session.durationSeconds)}, {formatDistance(session.distanceKm)}</small>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
