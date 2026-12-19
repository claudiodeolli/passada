import { useState } from 'preact/hooks';
import { addMonths, monthGrid, startOfMonth, toIsoDate, type IsoDate } from '../../domain/calendar';
import { buildTimeline, type Segment } from '../../domain/timeline';
import type { Workout } from '../../domain/workout';
import { useApp } from '../appContext';
import { Section } from '../components/fields';
import { Icon } from '../components/Icon';
import { StartButton } from '../components/StartButton';
import { WorkoutSelect } from '../components/WorkoutSelect';
import { WorkoutSummary } from '../components/WorkoutSummary';
import { dayOfMonth, formatLongDate, formatMonth } from '../format';
import { t } from '../i18n/ptBR';
import { ROUTES } from '../router';

function fastestSegment(workout: Workout): Segment | null {
  return buildTimeline(workout).reduce<Segment | null>(
    (fastest, segment) => (!fastest || segment.speedKmh > fastest.speedKmh ? segment : fastest), null);
}

export function CalendarScreen() {
  const { store } = useApp();
  const today = toIsoDate(new Date());
  const [month, setMonth] = useState(startOfMonth(today));
  const [selectedDate, setSelectedDate] = useState(today);
  const plannedCount = Object.keys(store.data.value.schedule).filter((date) => startOfMonth(date) === month).length;

  return (
    <main class="screen">
      <header class="page-header month-header">
        <button type="button" class="round" aria-label={t.calendar.previousMonth} onClick={() => setMonth(addMonths(month, -1))}><Icon name="back" /></button>
        <h1>{formatMonth(month)}</h1>
        <button type="button" class="round" aria-label={t.calendar.nextMonth} onClick={() => setMonth(addMonths(month, 1))}><Icon name="forward" /></button>
      </header>
      <div class="weekdays" aria-hidden="true">{t.weekdayInitials.map((initial, index) => <span key={index}>{initial}</span>)}</div>
      <div class="month">
        {monthGrid(month).map((date) => (
          <DayCell key={date} date={date} isOutside={startOfMonth(date) !== month} isToday={date === today}
            isSelected={date === selectedDate} onSelect={setSelectedDate} />
        ))}
      </div>
      <p class="hint">{t.calendar.planned(plannedCount)}</p>
      <a class="secondary" href={`#${ROUTES.planner}`}>{t.calendar.program}</a>
      <SelectedDay date={selectedDate} />
    </main>
  );
}

interface DayCellProps {
  readonly date: IsoDate;
  readonly isOutside: boolean;
  readonly isToday: boolean;
  readonly isSelected: boolean;
  readonly onSelect: (date: IsoDate) => void;
}

function DayCell({ date, isOutside, isToday, isSelected, onSelect }: DayCellProps) {
  const { store } = useApp();
  const { schedule, history } = store.data.value;
  const workout = store.findWorkout(schedule[date]);
  const fastest = workout && fastestSegment(workout);
  const isDone = history.some((session) => session.isComplete && session.date === date);
  const label = [formatLongDate(date), workout?.name, isDone && t.calendar.done].filter(Boolean).join(', ');
  return (
    <button type="button" class={`day${isOutside ? ' is-outside' : ''}`} aria-label={label} aria-pressed={isSelected}
      aria-current={isToday ? 'date' : undefined} onClick={() => onSelect(date)}>
      <span>{dayOfMonth(date)}</span>
      {isDone ? <Icon name="check" /> : <i data-color={fastest ? store.findPaceType(fastest.paceTypeId)?.color : undefined} />}
    </button>
  );
}

function SelectedDay({ date }: { readonly date: IsoDate }) {
  const { store } = useApp();
  const workoutId = store.data.value.schedule[date] ?? null;
  const workout = store.findWorkout(workoutId ?? undefined);
  return (
    <Section title={formatLongDate(date)}>
      <WorkoutSelect label={t.calendar.workoutOfDay} value={workoutId} onChange={(id) => store.assignWorkout(date, id)} />
      {workout && <WorkoutSummary workout={workout} />}
      {workout && date === toIsoDate(new Date()) && <StartButton workout={workout} />}
    </Section>
  );
}
