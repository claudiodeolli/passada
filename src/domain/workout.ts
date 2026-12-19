export interface Step {
  readonly id: string;
  readonly paceTypeId: string;
  readonly durationSeconds: number;
  readonly speedKmh: number;
  readonly inclinePercent: number;
}

export interface Block {
  readonly id: string;
  readonly repetitions: number;
  readonly steps: readonly Step[];
}

export interface Workout {
  readonly id: string;
  readonly name: string;
  readonly blocks: readonly Block[];
}

export const MAX_REPETITIONS = 99;

export function isRunnable(workout: Workout): boolean {
  return workout.blocks.some((block) => block.steps.some((step) => step.durationSeconds > 0));
}

export function usesPaceType(workout: Workout, paceTypeId: string): boolean {
  return workout.blocks.some((block) => block.steps.some((step) => step.paceTypeId === paceTypeId));
}

export function duplicateWorkout(workout: Workout, name: string, createId: () => string): Workout {
  return {
    id: createId(),
    name,
    blocks: workout.blocks.map((block) => duplicateBlock(block, createId)),
  };
}

export function duplicateBlock(block: Block, createId: () => string): Block {
  return { ...block, id: createId(), steps: block.steps.map((step) => ({ ...step, id: createId() })) };
}
