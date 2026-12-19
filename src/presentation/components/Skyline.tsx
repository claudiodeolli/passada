import type { CSSProperties } from 'preact';
import { totalSeconds, type Timeline } from '../../domain/timeline';

const MINIMUM_EFFORT = 0.16;

interface SkylineProps {
  readonly timeline: Timeline;
  readonly cursorSecond?: number;
}

/** Draws the workout as bars: width is time, height and weight are speed. */
export function Skyline({ timeline, cursorSecond }: SkylineProps) {
  const speeds = timeline.map(({ speedKmh }) => speedKmh);
  const fastest = Math.max(...speeds, 1);
  const slowest = Math.min(...speeds, fastest);
  const effortOf = (speedKmh: number) =>
    fastest === slowest ? 1 : MINIMUM_EFFORT + (1 - MINIMUM_EFFORT) * ((speedKmh - slowest) / (fastest - slowest));

  return (
    <div class="skyline" aria-hidden="true">
      {timeline.map(({ speedKmh, durationSeconds }, index) => (
        <i key={index} style={{ flexGrow: durationSeconds, '--effort': effortOf(speedKmh) } as CSSProperties} />
      ))}
      {cursorSecond !== undefined && (
        <b style={{ left: `${(cursorSecond / Math.max(1, totalSeconds(timeline))) * 100}%` }} />
      )}
    </div>
  );
}
