import { useState } from 'preact/hooks';
import { addDays, addMonths, DAYS_PER_WEEK, toIsoDate } from '../../domain/calendar';
import { countPlanned, EMPTY_WEEK, type PeriodPlan, type WeekPlan } from '../../domain/schedule';
import { runWithUndo, useApp } from '../appContext';
import { Section, Stepper, TextField, Toggle } from '../components/fields';
import { PageHeader } from '../components/PageHeader';
import { WorkoutSelect } from '../components/WorkoutSelect';
import { t } from '../i18n/ptBR';
import { navigate, ROUTES } from '../router';

const MAX_CYCLE_WEEKS = 12;

function endOfShortcut(start: string, shortcut: { readonly weeks?: number; readonly months?: number }): string {
  const nextStart = shortcut.weeks ? addDays(start, shortcut.weeks * DAYS_PER_WEEK) : addMonths(start, shortcut.months ?? 0);
  return addDays(nextStart, -1);
}

export function PlannerScreen() {
  const { store } = useApp();
  const [plan, setPlan] = useState<PeriodPlan>(() => {
    const start = toIsoDate(new Date());
    return { start, end: endOfShortcut(start, { months: 1 }), weeks: [EMPTY_WEEK], replacesExisting: true };
  });
  const isValidPeriod = plan.start !== '' && plan.end >= plan.start;
  const plannedCount = isValidPeriod ? countPlanned(plan) : 0;
  const change = (changes: Partial<PeriodPlan>) => setPlan({ ...plan, ...changes });

  const apply = (appliedPlan: PeriodPlan, message: string) => {
    runWithUndo(store, message, () => store.applyPlan(appliedPlan));
    navigate(ROUTES.calendar);
  };

  return (
    <main class="screen">
      <PageHeader title={t.planner.title} onBack={() => navigate(ROUTES.calendar)} />
      <Section title={t.planner.period}>
        <div class="pair">
          <TextField type="date" label={t.common.from} value={plan.start} onChange={(start) => change({ start })} />
          <TextField type="date" label={t.common.to} value={plan.end} onChange={(end) => change({ end })} />
        </div>
        <div class="shortcuts">
          {t.planner.shortcuts.map((shortcut) => (
            <button key={shortcut.label} type="button" disabled={!plan.start}
              onClick={() => change({ end: endOfShortcut(plan.start, shortcut) })}>{shortcut.label}</button>
          ))}
        </div>
        {!isValidPeriod && <p class="warning" role="alert">{t.planner.invalidPeriod}</p>}
      </Section>
      <CycleEditor weeks={plan.weeks} onChange={(weeks) => change({ weeks })} />
      <Toggle label={t.planner.replace} hint={t.planner.replaceHint} isOn={plan.replacesExisting}
        onChange={(replacesExisting) => change({ replacesExisting })} />
      <div class="actions">
        <button type="button" class="primary" disabled={plannedCount === 0} onClick={() => apply(plan, t.planner.applied)}>
          {t.planner.apply(plannedCount)}
        </button>
        <button type="button" class="quiet" disabled={!isValidPeriod}
          onClick={() => apply({ ...plan, weeks: [EMPTY_WEEK], replacesExisting: true }, t.planner.cleared)}>{t.planner.clear}</button>
      </div>
    </main>
  );
}

interface CycleEditorProps {
  readonly weeks: readonly WeekPlan[];
  readonly onChange: (weeks: readonly WeekPlan[]) => void;
}

function CycleEditor({ weeks, onChange }: CycleEditorProps) {
  const resize = (direction: 1 | -1) => {
    if (direction === -1 && weeks.length > 1) onChange(weeks.slice(0, -1));
    if (direction === 1 && weeks.length < MAX_CYCLE_WEEKS) onChange([...weeks, weeks.at(-1) ?? EMPTY_WEEK]);
  };
  const replaceWeek = (weekIndex: number, week: WeekPlan) =>
    onChange(weeks.map((current, index) => (index === weekIndex ? week : current)));

  return (
    <>
      <Section title={t.planner.cycle}>
        <Stepper label={t.planner.cycle} value={String(weeks.length)} onStep={resize} />
        <p class="hint">{t.planner.cycleHint}</p>
      </Section>
      {weeks.map((week, index) => (
        <WeekEditor key={index} title={t.planner.week(index + 1)} week={week} onChange={(changed) => replaceWeek(index, changed)} />
      ))}
    </>
  );
}

interface WeekEditorProps {
  readonly title: string;
  readonly week: WeekPlan;
  readonly onChange: (week: WeekPlan) => void;
}

function WeekEditor({ title, week, onChange }: WeekEditorProps) {
  return (
    <Section title={title}>
      <ul class="week">
        <li>
          <span>{t.planner.everyDay}</span>
          <WorkoutSelect label={`${title}, ${t.planner.everyDay}`} value={null} emptyLabel={t.planner.chooseEveryDay}
            onChange={(workoutId) => onChange(week.map(() => workoutId))} />
        </li>
        {week.map((workoutId, weekday) => (
          <li key={weekday}>
            <span>{t.weekdays[weekday]}</span>
            <WorkoutSelect label={`${title}, ${t.weekdays[weekday]}`} value={workoutId}
              onChange={(changedId) => onChange(week.map((current, index) => (index === weekday ? changedId : current)))} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
