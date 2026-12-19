/** Calendar day as YYYY-MM-DD in the user's own time zone. */
export type IsoDate = string;

export const DAYS_PER_WEEK = 7;

export function toIsoDate(date: Date): IsoDate {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromIsoDate(isoDate: IsoDate): Date {
  const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(isoDate: IsoDate, days: number): IsoDate {
  const date = fromIsoDate(isoDate);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function addMonths(isoDate: IsoDate, months: number): IsoDate {
  const date = fromIsoDate(isoDate);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return toIsoDate(date);
}

/** Monday is 0 and Sunday is 6. */
export function weekdayIndex(isoDate: IsoDate): number {
  return (fromIsoDate(isoDate).getDay() + 6) % DAYS_PER_WEEK;
}

export function startOfWeek(isoDate: IsoDate): IsoDate {
  return addDays(isoDate, -weekdayIndex(isoDate));
}

export function startOfMonth(isoDate: IsoDate): IsoDate {
  return `${isoDate.slice(0, 7)}-01`;
}

export function datesBetween(start: IsoDate, end: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function monthGrid(month: IsoDate): IsoDate[] {
  const firstDay = startOfMonth(month);
  const lastDay = addDays(addMonths(firstDay, 1), -1);
  return datesBetween(startOfWeek(firstDay), addDays(startOfWeek(lastDay), DAYS_PER_WEEK - 1));
}
