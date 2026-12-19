import { totalSeconds, type Timeline } from '../../domain/timeline';
import { useApp } from '../appContext';

const MINIMUM_HEIGHT_PERCENT = 22;

interface SkylineProps {
  readonly timeline: Timeline;
  readonly cursorSecond?: number;
}

/** Draws the workout as bars: width is time, height is speed and colour is the pace type. */
export function Skyline({ timeline, cursorSecond }: SkylineProps) {
  const { store } = useApp();
  const fastest = Math.max(...timeline.map(({ speedKmh }) => speedKmh), 1);
  const heightOf = (speedKmh: number) =>
    MINIMUM_HEIGHT_PERCENT + (100 - MINIMUM_HEIGHT_PERCENT) * (speedKmh / fastest) ** 2;

  return (
    <div class="skyline" aria-hidden="true">
      {timeline.map((segment, index) => (
        <i
          key={index}
          data-color={store.findPaceType(segment.paceTypeId)?.color}
          style={{ flexGrow: segment.durationSeconds, height: `${heightOf(segment.speedKmh)}%` }}
        />
      ))}
      {cursorSecond !== undefined && (
        <b style={{ left: `${(cursorSecond / Math.max(1, totalSeconds(timeline))) * 100}%` }} />
      )}
    </div>
  );
}
