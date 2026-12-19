import type { Workout } from '../../domain/workout';
import { isRunnable } from '../../domain/workout';
import { toIsoDate } from '../../domain/calendar';
import { useApp } from '../appContext';
import { t } from '../i18n/ptBR';
import { Icon } from './Icon';

interface StartButtonProps {
  readonly workout: Workout;
  readonly label?: string;
}

export function StartButton({ workout, label = t.today.start }: StartButtonProps) {
  const { sessions, treadmill } = useApp();
  const willMoveBelt = treadmill.status.value === 'connected';
  return (
    <button type="button" class="primary" disabled={!isRunnable(workout)}
      onClick={() => sessions.start(workout, toIsoDate(new Date()))}>
      <Icon name="play" />{willMoveBelt ? t.today.startBelt : label}
    </button>
  );
}
