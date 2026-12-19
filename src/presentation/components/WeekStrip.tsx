import type { CSSProperties } from 'preact';
import { addDays, DAYS_PER_WEEK, startOfWeek, toIsoDate, weekdayIndex, type IsoDate } from '../../domain/calendar';
import { buildTimeline, fastestSegment } from '../../domain/timeline';
import { useApp } from '../appContext';
import { dayOfMonth, formatLongDate } from '../format';
import { t } from '../i18n/ptBR';
import { Icon } from './Icon';

interface WeekStripProps {
  readonly selectedDate: IsoDate;
  readonly selectedColor: string | undefined;
  readonly onSelect: (date: IsoDate) => void;
}

/** The selected day is drawn fused to the card below it, so the strip must sit directly above that card. */
export function WeekStrip({ selectedDate, selectedColor, onSelect }: WeekStripProps) {
  const weekStart = startOfWeek(selectedDate);
  const selectedIndex = weekdayIndex(selectedDate);
  const today = toIsoDate(new Date());
  return (
    <div class="week-strip">
      <i class="day-tab" data-color={selectedColor} data-weekday={selectedIndex} aria-hidden="true"
        style={{ '--weekday': selectedIndex } as CSSProperties} />
      {Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(weekStart, index)).map((date, index) => (
        <button key={date} type="button" aria-label={formatLongDate(date)} aria-pressed={date === selectedDate}
          aria-current={date === today ? 'date' : undefined} data-color={date === selectedDate ? selectedColor : undefined}
          onClick={() => onSelect(date)}>
          <small>{t.weekdayInitials[index]}</small>
          <span>{dayOfMonth(date)}</span>
          <DayMark date={date} />
        </button>
      ))}
    </div>
  );
}

export function DayMark({ date }: { readonly date: IsoDate }) {
  const { store } = useApp();
  const { schedule, history } = store.data.value;
  if (history.some((session) => session.isComplete && session.date === date)) return <Icon name="check" />;
  const workout = store.findWorkout(schedule[date]);
  const fastest = workout && fastestSegment(buildTimeline(workout));
  return <i data-color={fastest ? store.findPaceType(fastest.paceTypeId)?.color : undefined} />;
}
