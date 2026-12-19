import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import { buildTimeline, fastestSegment, totalDistance, totalSeconds } from '../../domain/timeline';
import type { Workout } from '../../domain/workout';
import { useApp } from '../appContext';
import { formatDistance, formatMinutes } from '../format';
import { Skyline } from './Skyline';

interface WorkoutCardProps {
  readonly workout: Workout;
  readonly title?: string;
  readonly corner?: ComponentChildren;
  readonly children?: ComponentChildren;
}

export function WorkoutCard({ workout, title = workout.name, corner, children }: WorkoutCardProps) {
  const { store } = useApp();
  const timeline = useMemo(() => buildTimeline(workout), [workout]);
  const paceType = store.findPaceType(fastestSegment(timeline)?.paceTypeId ?? '');
  return (
    <article class="card" data-color={paceType?.color ?? 'slate'}>
      {corner && <div class="card-corner">{corner}</div>}
      <h2>{title}</h2>
      <ul class="chips">
        <li>{formatMinutes(totalSeconds(timeline))}</li>
        <li>{formatDistance(totalDistance(timeline))}</li>
        {paceType && <li>{paceType.name}</li>}
      </ul>
      <Skyline timeline={timeline} />
      {children}
    </article>
  );
}
