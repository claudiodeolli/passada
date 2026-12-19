import { useApp } from '../appContext';
import { t } from '../i18n/ptBR';

interface WorkoutSelectProps {
  readonly label: string;
  readonly value: string | null;
  readonly emptyLabel?: string;
  readonly onChange: (workoutId: string | null) => void;
}

export function WorkoutSelect({ label, value, emptyLabel = t.common.rest, onChange }: WorkoutSelectProps) {
  const { workouts } = useApp().store.data.value;
  return (
    <select aria-label={label} value={value ?? ''} onChange={(event) => onChange(event.currentTarget.value || null)}>
      <option value="">{emptyLabel}</option>
      {workouts.map((workout) => <option key={workout.id} value={workout.id}>{workout.name}</option>)}
    </select>
  );
}
