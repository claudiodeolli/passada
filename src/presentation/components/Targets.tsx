import { buildTimeline, fastestSegment } from '../../domain/timeline';
import { readPanel } from '../../domain/treadmill';
import type { Workout } from '../../domain/workout';
import { useApp } from '../appContext';
import { formatPace, formatPanel } from '../format';
import { t } from '../i18n/ptBR';

/** Targets of the hardest part of the workout, worded as they appear on the user's treadmill. */
export function Targets({ workout }: { readonly workout: Workout }) {
  const { store } = useApp();
  const segment = fastestSegment(buildTimeline(workout));
  if (!segment) return null;
  const heartRate = store.findPaceType(segment.paceTypeId)?.heartRateBpm;
  return (
    <dl class="targets">
      <div><dt>{t.today.peak}</dt><dd>{formatPanel(readPanel(store.activeTreadmill.value, segment.speedKmh))}</dd></div>
      <div><dt>{t.today.pace}</dt><dd>{t.workouts.expectedPace(formatPace(segment.speedKmh))}</dd></div>
      {heartRate && <div><dt>{t.today.heart}</dt><dd>{t.session.bpm(heartRate.min, heartRate.max)}</dd></div>}
    </dl>
  );
}
