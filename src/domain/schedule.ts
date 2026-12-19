import { DAYS_PER_WEEK, datesBetween, startOfWeek, weekdayIndex, type IsoDate } from './calendar';

export type Schedule = Readonly<Record<IsoDate, string>>;

/** One entry per weekday, Monday first; null is a rest day. */
export type WeekPlan = readonly (string | null)[];

export interface PeriodPlan {
  readonly start: IsoDate;
  readonly end: IsoDate;
  readonly weeks: readonly WeekPlan[];
  readonly replacesExisting: boolean;
}

export const EMPTY_WEEK: WeekPlan = Array<null>(DAYS_PER_WEEK).fill(null);

export function assignWorkout(schedule: Schedule, date: IsoDate, workoutId: string | null): Schedule {
  const { [date]: _previous, ...others } = schedule;
  return workoutId ? { ...others, [date]: workoutId } : others;
}

export function applyPlan(schedule: Schedule, plan: PeriodPlan): Schedule {
  const result: Record<IsoDate, string> = { ...schedule };
  const firstWeek = startOfWeek(plan.start);
  datesBetween(firstWeek, plan.end).forEach((date, dayOffset) => {
    if (date < plan.start || (result[date] && !plan.replacesExisting)) return;
    const week = plan.weeks[Math.floor(dayOffset / DAYS_PER_WEEK) % plan.weeks.length];
    const workoutId = week?.[weekdayIndex(date)];
    if (workoutId) result[date] = workoutId;
    else delete result[date];
  });
  return result;
}

export function countPlanned(plan: PeriodPlan): number {
  return Object.keys(applyPlan({}, plan)).length;
}

export function removeWorkout(schedule: Schedule, workoutId: string): Schedule {
  return Object.fromEntries(Object.entries(schedule).filter(([, scheduledId]) => scheduledId !== workoutId));
}
