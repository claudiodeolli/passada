import { readPanel } from '../../domain/treadmill';
import type { Step } from '../../domain/workout';
import { useApp } from '../appContext';
import { formatPace, formatPanel } from '../format';
import { t } from '../i18n/ptBR';
import { DurationField, NumberField } from './fields';
import { Icon } from './Icon';

const MAX_SPEED_KMH = 30;
const MAX_INCLINE_PERCENT = 40;

interface StepEditorProps {
  readonly step: Step;
  readonly onChange: (step: Step) => void;
  readonly onRemove: () => void;
}

export function StepEditor({ step, onChange, onRemove }: StepEditorProps) {
  const { store } = useApp();
  const { paceTypes } = store.data.value;
  const treadmill = store.activeTreadmill.value;
  const paceType = store.findPaceType(step.paceTypeId);
  const selectPace = (paceTypeId: string) =>
    onChange({ ...step, paceTypeId, speedKmh: store.findPaceType(paceTypeId)?.speedKmh.min ?? step.speedKmh });

  return (
    <div class="step" data-color={paceType?.color}>
      <div class="step-title">
        <select aria-label={t.workouts.pace} value={step.paceTypeId} onChange={(event) => selectPace(event.currentTarget.value)}>
          {!paceType && <option value={step.paceTypeId}>{t.unknownPace}</option>}
          {paceTypes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
        <button type="button" class="round" aria-label={t.workouts.removeStep} onClick={onRemove}><Icon name="close" /></button>
      </div>
      <div class="step-fields">
        <DurationField label={t.workouts.duration} seconds={step.durationSeconds}
          onChange={(durationSeconds) => onChange({ ...step, durationSeconds })} />
        <NumberField label={t.common.kmh} value={step.speedKmh} max={MAX_SPEED_KMH}
          onChange={(speedKmh) => onChange({ ...step, speedKmh })} />
        <NumberField label={t.workouts.incline} value={step.inclinePercent} min={Math.min(0, treadmill?.inclinePercent?.min ?? 0)}
          max={MAX_INCLINE_PERCENT} onChange={(inclinePercent) => onChange({ ...step, inclinePercent })} />
      </div>
      <PanelHint speedKmh={step.speedKmh} />
    </div>
  );
}

function PanelHint({ speedKmh }: { readonly speedKmh: number }) {
  const treadmill = useApp().store.activeTreadmill.value;
  const reading = readPanel(treadmill, speedKmh);
  const isConverted = reading.display !== 'kmh';
  return (
    <p class="step-hint">
      <span>{t.workouts.expectedPace(formatPace(speedKmh))}</span>
      {isConverted && <span>{t.workouts.onPanel(formatPanel(reading))}</span>}
      {reading.isOutOfRange && <span class="warning">{t.workouts.tooFast}</span>}
    </p>
  );
}
