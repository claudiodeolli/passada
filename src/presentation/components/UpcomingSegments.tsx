import type { Timeline } from '../../domain/timeline';
import { readPanel } from '../../domain/treadmill';
import { useApp } from '../appContext';
import { formatClock, formatPanel } from '../format';
import { t } from '../i18n/ptBR';

const VISIBLE_SEGMENTS = 3;

interface UpcomingSegmentsProps {
  readonly timeline: Timeline;
  readonly currentIndex: number;
}

export function UpcomingSegments({ timeline, currentIndex }: UpcomingSegmentsProps) {
  const { store } = useApp();
  const upcoming = timeline.slice(currentIndex + 1, currentIndex + 1 + VISIBLE_SEGMENTS);
  if (upcoming.length === 0) return <p class="session-last">{t.session.last}</p>;
  return (
    <ol class="upcoming" aria-label={t.session.next}>
      {upcoming.map((segment) => {
        const paceType = store.findPaceType(segment.paceTypeId);
        return (
          <li key={segment.startSecond} data-color={paceType?.color ?? 'slate'}>
            <b>{paceType?.name ?? t.unknownPace}</b>
            <span>{formatClock(segment.durationSeconds)}</span>
            <span>{formatPanel(readPanel(store.activeTreadmill.value, segment.speedKmh))}</span>
          </li>
        );
      })}
    </ol>
  );
}
