import { useState } from 'preact/hooks';
import { PACE_COLORS, type NumberRange, type PaceType } from '../../domain/paceType';
import { runWithUndo, useApp } from '../appContext';
import { NumberField, Section, TextField, Toggle } from '../components/fields';
import { PageHeader } from '../components/PageHeader';
import { t } from '../i18n/ptBR';
import { navigate, ROUTES } from '../router';

const NEW_SPEED: NumberRange = { min: 8, max: 8.5 };
const NEW_HEART_RATE: NumberRange = { min: 140, max: 160 };

const isOrdered = (range: NumberRange | null) => !range || (range.min > 0 && range.min <= range.max);

export function PaceEditorScreen({ id }: { readonly id: string }) {
  const { store, createId } = useApp();
  const stored = store.findPaceType(id);
  const [draft, setDraft] = useState<PaceType>(() => stored ?? {
    id: createId(), name: '', speedKmh: NEW_SPEED, heartRateBpm: null, feeling: '', color: 'blue',
  });
  const change = (changes: Partial<PaceType>) => setDraft({ ...draft, ...changes });
  const isValid = draft.name.trim() !== '' && isOrdered(draft.speedKmh) && isOrdered(draft.heartRateBpm);
  const isInUse = store.isPaceTypeInUse(draft.id);
  const leave = () => navigate(ROUTES.settings);

  const save = () => {
    store.savePaceType({ ...draft, name: draft.name.trim() });
    leave();
  };
  const remove = () => {
    runWithUndo(store, t.settings.paceDeleted, () => store.deletePaceType(draft.id));
    leave();
  };

  return (
    <main class="screen">
      <PageHeader title={stored ? t.settings.paceTitle : t.settings.newPace} onBack={leave} />
      <TextField label={t.common.name} value={draft.name} onChange={(name) => change({ name })} />
      <TextField label={t.settings.feeling} value={draft.feeling} onChange={(feeling) => change({ feeling })} />
      <Section title={t.settings.speedRange}>
        <RangeFields range={draft.speedKmh} onChange={(speedKmh) => change({ speedKmh })} />
      </Section>
      <Section title={t.settings.heartRate}>
        <Toggle label={t.settings.hasHeartRate} isOn={draft.heartRateBpm !== null}
          onChange={(isOn) => change({ heartRateBpm: isOn ? NEW_HEART_RATE : null })} />
        {draft.heartRateBpm && <RangeFields isInteger range={draft.heartRateBpm} onChange={(heartRateBpm) => change({ heartRateBpm })} />}
      </Section>
      <Section title={t.settings.color}>
        <div class="swatches">
          {PACE_COLORS.map((color) => (
            <button key={color} type="button" data-color={color} aria-label={t.colors[color]} aria-pressed={draft.color === color}
              onClick={() => change({ color })} />
          ))}
        </div>
      </Section>
      {!isValid && <p class="warning" role="alert">{t.settings.invalidPace}</p>}
      <div class="actions">
        <button type="button" class="primary" disabled={!isValid} onClick={save}>{t.common.save}</button>
        {stored && <button type="button" class="quiet danger" disabled={isInUse} onClick={remove}>{t.common.remove}</button>}
        {stored && isInUse && <p class="hint">{t.settings.paceInUse}</p>}
      </div>
    </main>
  );
}

interface RangeFieldsProps {
  readonly range: NumberRange;
  readonly isInteger?: boolean;
  readonly onChange: (range: NumberRange) => void;
}

function RangeFields({ range, isInteger = false, onChange }: RangeFieldsProps) {
  return (
    <div class="pair">
      <NumberField label={t.common.minimum} value={range.min} isInteger={isInteger} onChange={(min) => onChange({ ...range, min })} />
      <NumberField label={t.common.maximum} value={range.max} isInteger={isInteger} onChange={(max) => onChange({ ...range, max })} />
    </div>
  );
}
