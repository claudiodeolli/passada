import { useState } from 'preact/hooks';
import type { PaceType } from '../../domain/paceType';
import { duplicateWorkout, isRunnable, type Block, type Step, type Workout } from '../../domain/workout';
import { runWithUndo, useApp } from '../appContext';
import { BlockEditor } from '../components/BlockEditor';
import { TextField } from '../components/fields';
import { PageHeader } from '../components/PageHeader';
import { StartButton } from '../components/StartButton';
import { WorkoutSummary } from '../components/WorkoutSummary';
import { t } from '../i18n/ptBR';
import { navigate, replaceRoute, ROUTES } from '../router';

const RUN_SECONDS = 120;
const WALK_SECONDS = 60;
const DEFAULT_REPETITIONS = 8;

function createStep(id: string, paceType: PaceType | undefined, durationSeconds: number): Step {
  return { id, paceTypeId: paceType?.id ?? '', durationSeconds, speedKmh: paceType?.speedKmh.min ?? 0, inclinePercent: 0 };
}

function createRunWalkWorkout(paceTypes: readonly PaceType[], createId: () => string): Workout {
  const bySpeed = [...paceTypes].sort((a, b) => a.speedKmh.min - b.speedKmh.min);
  const steps = [createStep(createId(), bySpeed[1] ?? bySpeed[0], RUN_SECONDS), createStep(createId(), bySpeed[0], WALK_SECONDS)];
  return { id: createId(), name: t.workouts.newName, blocks: [{ id: createId(), repetitions: DEFAULT_REPETITIONS, steps }] };
}

export function WorkoutEditorScreen({ id }: { readonly id: string }) {
  const { store, createId } = useApp();
  const stored = store.findWorkout(id);
  const [draft, setDraft] = useState<Workout>(() => stored ?? createRunWalkWorkout(store.data.value.paceTypes, createId));
  const [original] = useState(draft);
  const isChanged = draft !== original;
  const canSave = draft.name.trim() !== '' && isRunnable(draft);

  const setBlocks = (blocks: readonly Block[]) => setDraft({ ...draft, blocks });
  const addBlock = () => {
    const [firstPace] = store.data.value.paceTypes;
    setBlocks([...draft.blocks, { id: createId(), repetitions: 1, steps: [createStep(createId(), firstPace, WALK_SECONDS)] }]);
  };
  const leave = () => {
    if (!isChanged || confirm(t.common.discardChanges)) navigate(ROUTES.workouts);
  };
  const save = () => {
    store.saveWorkout({ ...draft, name: draft.name.trim() });
    navigate(ROUTES.workouts);
  };
  const duplicate = () => {
    const copy = duplicateWorkout(draft, t.workouts.copyOf(draft.name), createId);
    store.saveWorkout(copy);
    replaceRoute(ROUTES.workout(copy.id));
  };
  const remove = () => {
    runWithUndo(store, t.workouts.deleted, () => store.deleteWorkout(draft.id));
    navigate(ROUTES.workouts);
  };

  return (
    <main class="screen">
      <PageHeader title={stored ? t.common.edit : t.workouts.create} onBack={leave} />
      <TextField label={t.common.name} value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
      <WorkoutSummary workout={draft} />
      {draft.blocks.map((block, index) => (
        <BlockEditor key={block.id} block={block} canMoveUp={index > 0}
          onMoveUp={() => setBlocks(moveUp(draft.blocks, index))}
          onChange={(changed) => setBlocks(draft.blocks.map((current) => (current.id === block.id ? changed : current)))}
          onRemove={() => setBlocks(draft.blocks.filter((current) => current.id !== block.id))} />
      ))}
      <button type="button" class="secondary" onClick={addBlock}>{t.workouts.addBlock}</button>
      {!canSave && <p class="warning" role="alert">{t.workouts.notRunnable}</p>}
      <div class="actions">
        <button type="button" class="primary" disabled={!canSave} onClick={save}>{t.common.save}</button>
        {stored && !isChanged && <StartButton workout={stored} />}
        {stored && !isChanged && <button type="button" class="quiet" onClick={duplicate}>{t.workouts.duplicate}</button>}
        {stored && <button type="button" class="quiet danger" onClick={remove}>{t.common.remove}</button>}
      </div>
    </main>
  );
}

function moveUp<T>(items: readonly T[], index: number): readonly T[] {
  const moved = items[index];
  if (moved === undefined || index === 0) return items;
  const others = items.filter((_, position) => position !== index);
  return [...others.slice(0, index - 1), moved, ...others.slice(index - 1)];
}
