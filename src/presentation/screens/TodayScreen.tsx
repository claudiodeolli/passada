import { useState } from 'preact/hooks';
import { addDays, DAYS_PER_WEEK, startOfWeek, toIsoDate, weekdayIndex, type IsoDate } from '../../domain/calendar';
import { summarize } from '../../domain/history';
import { buildTimeline, fastestSegment, totalSeconds } from '../../domain/timeline';
import type { Workout } from '../../domain/workout';
import { useApp } from '../appContext';
import { Section } from '../components/fields';
import { Icon } from '../components/Icon';
import { StartButton } from '../components/StartButton';
import { Targets } from '../components/Targets';
import { WeekStrip } from '../components/WeekStrip';
import { WorkoutCard } from '../components/WorkoutCard';
import { formatDayAndMonth, formatDistance, formatLongDate, formatMinutes, formatShortDate } from '../format';
import { t } from '../i18n/ptBR';
import { scrollToTop } from '../motion';
import { ROUTES } from '../router';

type Side = 'left' | 'right';

const RECENT_SESSIONS = 5;

export function TodayScreen() {
  const { store } = useApp();
  const today = toIsoDate(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [enteringFrom, setEnteringFrom] = useState<Side>('right');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const { schedule } = store.data.value;
  const workout = store.findWorkout(chosenId ?? schedule[selectedDate]);
  const color = usePaceColor(workout);
  const selectDay = (date: IsoDate) => {
    setEnteringFrom(date < selectedDate ? 'left' : 'right');
    setSelectedDate(date);
    setChosenId(null);
  };
  const chooseWorkout = (workoutId: string) => {
    setEnteringFrom('right');
    setChosenId(workoutId);
    scrollToTop();
  };

  return (
    <main class="screen">
      <header class="today-header">
        <h1>{selectedDate === today ? t.tabs.today : t.weekdays[weekdayIndex(selectedDate)]}</h1>
        <p>{selectedDate === today ? formatLongDate(today) : formatDayAndMonth(selectedDate)}</p>
      </header>
      <div class="day-card" data-weekday={weekdayIndex(selectedDate)}>
        <WeekStrip selectedDate={selectedDate} selectedColor={color} onSelect={selectDay} />
        <div class="day-panel" data-color={color} data-from={enteringFrom}>
          {workout
            ? <PlannedWorkout key={`${selectedDate} ${workout.id}`} workout={workout} date={selectedDate} />
            : <RestDay key={selectedDate} />}
        </div>
      </div>
      {workout && <Targets workout={workout} />}
      <OtherWorkouts selectedId={workout?.id ?? null} onSelect={chooseWorkout} />
      <History today={today} />
    </main>
  );
}

function usePaceColor(workout: Workout | null): string | undefined {
  const { store } = useApp();
  const fastest = workout && fastestSegment(buildTimeline(workout));
  return fastest ? store.findPaceType(fastest.paceTypeId)?.color ?? 'slate' : undefined;
}

function PlannedWorkout({ workout, date }: { readonly workout: Workout; readonly date: IsoDate }) {
  const { history } = useApp().store.data.value;
  const isDone = history.some((session) => session.isComplete && session.date === date && session.workoutName === workout.name);
  const editLink = (
    <a href={`#${ROUTES.workout(workout.id)}`} aria-label={`${t.common.edit} ${workout.name}`}><Icon name="settings" /></a>
  );
  return (
    <WorkoutCard workout={workout} corner={editLink}>
      {isDone && <p class="done"><Icon name="check" />{t.today.done}</p>}
      <StartButton workout={workout} label={isDone ? t.today.repeat : t.today.start} />
    </WorkoutCard>
  );
}

function RestDay() {
  return (
    <article class="card is-rest">
      <h2>{t.common.rest}</h2>
      <p>{t.today.nothingPlanned}</p>
      <a class="primary" href={`#${ROUTES.planner}`}>{t.today.program}</a>
    </article>
  );
}

interface OtherWorkoutsProps {
  readonly selectedId: string | null;
  readonly onSelect: (workoutId: string) => void;
}

function OtherWorkouts({ selectedId, onSelect }: OtherWorkoutsProps) {
  const others = useApp().store.data.value.workouts.filter(({ id }) => id !== selectedId);
  if (others.length === 0) return null;
  return (
    <Section title={t.today.doAnother}>
      <ul class="carousel">
        {others.map((workout) => <li key={workout.id}><WorkoutTile workout={workout} onSelect={() => onSelect(workout.id)} /></li>)}
      </ul>
    </Section>
  );
}

function WorkoutTile({ workout, onSelect }: { readonly workout: Workout; readonly onSelect: () => void }) {
  const color = usePaceColor(workout);
  return (
    <button type="button" class="tile" data-color={color} onClick={onSelect}>
      <b>{workout.name}</b>
      <span>{formatMinutes(totalSeconds(buildTimeline(workout)))}</span>
    </button>
  );
}

function History({ today }: { readonly today: IsoDate }) {
  const { history } = useApp().store.data.value;
  const weekStart = startOfWeek(today);
  const week = summarize(history, weekStart, addDays(weekStart, DAYS_PER_WEEK - 1));
  if (history.length === 0) return null;
  return (
    <Section title={t.today.thisWeek}>
      <dl class="targets">
        <div><dt>{t.tabs.workouts}</dt><dd>{week.sessionCount}</dd></div>
        <div><dt>{t.session.time}</dt><dd>{formatMinutes(week.durationSeconds)}</dd></div>
        <div><dt>{t.today.distance}</dt><dd>{formatDistance(week.distanceKm)}</dd></div>
      </dl>
      <ul class="rows">
        {history.slice(0, RECENT_SESSIONS).map((session) => (
          <li key={session.id}>
            <span>{session.workoutName}{!session.isComplete && ` (${t.today.partial})`}
              <small>{formatShortDate(session.date)}</small></span>
            <small>{formatMinutes(session.durationSeconds)}, {formatDistance(session.distanceKm)}</small>
          </li>
        ))}
      </ul>
    </Section>
  );
}
