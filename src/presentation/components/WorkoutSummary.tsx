import { useMemo } from 'preact/hooks';
import { buildTimeline, totalDistance, totalSeconds } from '../../domain/timeline';
import type { Workout } from '../../domain/workout';
import { formatDistance, formatMinutes } from '../format';
import { Skyline } from './Skyline';

export function WorkoutSummary({ workout }: { readonly workout: Workout }) {
  const timeline = useMemo(() => buildTimeline(workout), [workout]);
  return (
    <>
      <Skyline timeline={timeline} />
      <p class="totals">
        <span>{formatMinutes(totalSeconds(timeline))}</span>
        <span>{formatDistance(totalDistance(timeline))}</span>
      </p>
    </>
  );
}
