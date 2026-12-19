import { useState } from 'preact/hooks';
import type { SpeedDisplay, Treadmill, TreadmillModel } from '../../domain/treadmill';
import { runWithUndo, useApp } from '../appContext';
import { CatalogSearch } from '../components/CatalogSearch';
import { Choice, NumberField, Section, TextField } from '../components/fields';
import { LevelEditor } from '../components/LevelEditor';
import { PageHeader } from '../components/PageHeader';
import { t } from '../i18n/ptBR';
import { navigate, ROUTES } from '../router';

const DEFAULT_SPEED = { min: 1, max: 16 };
const DISPLAYS: readonly SpeedDisplay[] = ['kmh', 'mph', 'levels'];

export function TreadmillEditorScreen({ id }: { readonly id: string }) {
  const { store, createId } = useApp();
  const stored = store.data.value.treadmills.find((treadmill) => treadmill.id === id);
  const [draft, setDraft] = useState<Treadmill>(() => stored ?? {
    id: createId(), name: t.treadmill.newName, speedKmh: DEFAULT_SPEED, inclinePercent: null, display: 'kmh', levels: [],
  });
  const change = (changes: Partial<Treadmill>) => setDraft({ ...draft, ...changes });
  const { speedKmh } = draft;
  const canSave = draft.name.trim() !== '' && speedKmh.min < speedKmh.max;
  const leave = () => navigate(ROUTES.treadmill);

  const selectModel = ({ brand, model, speedKmh: speed, inclinePercent }: TreadmillModel) =>
    change({ name: `${brand} ${model}`, speedKmh: speed, inclinePercent });
  const save = () => {
    store.saveTreadmill({ ...draft, name: draft.name.trim() });
    leave();
  };
  const remove = () => {
    runWithUndo(store, t.treadmill.deleted, () => store.deleteTreadmill(draft.id));
    leave();
  };

  return (
    <main class="screen">
      <PageHeader title={stored ? t.treadmill.editTitle : t.treadmill.add} onBack={leave} />
      {!stored && <CatalogSearch onSelect={selectModel} />}
      <TextField label={t.common.name} value={draft.name} onChange={(name) => change({ name })} />
      <div class="pair">
        <NumberField label={t.treadmill.minimumSpeed} value={speedKmh.min} onChange={(min) => change({ speedKmh: { ...speedKmh, min } })} />
        <NumberField label={t.treadmill.maximumSpeed} value={speedKmh.max} onChange={(max) => change({ speedKmh: { ...speedKmh, max } })} />
      </div>
      <Section title={t.treadmill.display}>
        <Choice label={t.treadmill.display} value={draft.display} onChange={(display) => change({ display })}
          options={DISPLAYS.map((value) => ({ value, label: t.treadmill.displays[value] }))} />
      </Section>
      {draft.display === 'levels' && (
        <LevelEditor levels={draft.levels} speedKmh={speedKmh} onChange={(levels) => change({ levels })} />
      )}
      <div class="actions">
        <button type="button" class="primary" disabled={!canSave} onClick={save}>{t.common.save}</button>
        {stored && <button type="button" class="quiet danger" onClick={remove}>{t.common.remove}</button>}
      </div>
    </main>
  );
}
