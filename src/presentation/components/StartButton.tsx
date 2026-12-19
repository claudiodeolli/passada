import type { Workout } from '../../domain/workout';
import { isRunnable } from '../../domain/workout';
import { toIsoDate } from '../../domain/calendar';
import { useApp } from '../appContext';
import { t } from '../i18n/ptBR';
import { rememberOrigin } from '../motion';
import { Icon } from './Icon';

interface StartButtonProps {
  readonly workout: Workout;
  readonly label?: string;
}

export function StartButton({ workout, label = t.today.start }: StartButtonProps) {
  const { sessions, treadmill } = useApp();
  const willMoveBelt = treadmill.status.value === 'connected';
  const start = (button: HTMLButtonElement) => {
    rememberOrigin(button);
    sessions.start(workout, toIsoDate(new Date()));
  };
  return (
    <button type="button" class="primary" disabled={!isRunnable(workout)}
      onClick={(event) => start(event.currentTarget)}>
      <Icon name="play" />{willMoveBelt ? t.today.startBelt : label}
    </button>
  );
}
