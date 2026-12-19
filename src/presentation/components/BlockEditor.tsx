import { MAX_REPETITIONS, type Block, type Step } from '../../domain/workout';
import { useApp } from '../appContext';
import { t } from '../i18n/ptBR';
import { Stepper } from './fields';
import { Icon } from './Icon';
import { StepEditor } from './StepEditor';

interface BlockEditorProps {
  readonly block: Block;
  readonly canMoveUp: boolean;
  readonly onMoveUp: () => void;
  readonly onChange: (block: Block) => void;
  readonly onRemove: () => void;
}

export function BlockEditor({ block, canMoveUp, onMoveUp, onChange, onRemove }: BlockEditorProps) {
  const { createId } = useApp();
  const changeRepetitions = (direction: 1 | -1) =>
    onChange({ ...block, repetitions: Math.min(MAX_REPETITIONS, Math.max(1, block.repetitions + direction)) });
  const replaceStep = (changed: Step) =>
    onChange({ ...block, steps: block.steps.map((step) => (step.id === changed.id ? changed : step)) });
  const addStep = () => {
    const template = block.steps.at(-1);
    if (template) onChange({ ...block, steps: [...block.steps, { ...template, id: createId() }] });
  };
  const removeStep = (id: string) => {
    const steps = block.steps.filter((step) => step.id !== id);
    if (steps.length > 0) onChange({ ...block, steps });
    else onRemove();
  };

  return (
    <section class="block">
      <header>
        <span>{t.workouts.repeat}</span>
        <Stepper label={t.workouts.times} value={`${block.repetitions}×`} onStep={changeRepetitions} />
        <span class="block-tools">
          {canMoveUp && <button type="button" class="round" aria-label={t.workouts.moveUp} onClick={onMoveUp}><Icon name="up" /></button>}
          <button type="button" class="round" aria-label={t.workouts.removeBlock} onClick={onRemove}><Icon name="close" /></button>
        </span>
      </header>
      {block.steps.map((step) => (
        <StepEditor key={step.id} step={step} onChange={replaceStep} onRemove={() => removeStep(step.id)} />
      ))}
      <button type="button" class="quiet" onClick={addStep}><Icon name="plus" />{t.workouts.addStep}</button>
    </section>
  );
}
