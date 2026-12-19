import { computed, signal, type ReadonlySignal, type Signal } from '@preact/signals';
import type { IsoDate } from '../domain/calendar';
import type { CompletedSession } from '../domain/history';
import type { PaceType } from '../domain/paceType';
import { applyPlan, assignWorkout, removeWorkout, type PeriodPlan } from '../domain/schedule';
import type { Treadmill } from '../domain/treadmill';
import { usesPaceType, type Workout } from '../domain/workout';
import { DEFAULT_DATA } from './defaultData';
import type { AppData, DataRepository, Preferences } from './ports';

interface Identified {
  readonly id: string;
}

function upsert<T extends Identified>(items: readonly T[], item: T): readonly T[] {
  const exists = items.some(({ id }) => id === item.id);
  return exists ? items.map((current) => (current.id === item.id ? item : current)) : [...items, item];
}

function without<T extends Identified>(items: readonly T[], id: string): readonly T[] {
  return items.filter((item) => item.id !== id);
}

export class AppStore {
  private readonly state: Signal<AppData>;
  readonly data: ReadonlySignal<AppData>;
  readonly activeTreadmill: ReadonlySignal<Treadmill | null>;
  readonly hasStorageFailure = signal(false);

  constructor(private readonly repository: DataRepository) {
    this.state = signal(repository.load() ?? DEFAULT_DATA);
    this.data = computed(() => this.state.value);
    this.activeTreadmill = computed(() => {
      const { treadmills, activeTreadmillId } = this.state.value;
      return treadmills.find(({ id }) => id === activeTreadmillId) ?? null;
    });
  }

  findWorkout(id: string | undefined): Workout | null {
    return this.state.value.workouts.find((workout) => workout.id === id) ?? null;
  }

  findPaceType(id: string): PaceType | null {
    return this.state.value.paceTypes.find((paceType) => paceType.id === id) ?? null;
  }

  saveWorkout(workout: Workout): void {
    this.update({ workouts: upsert(this.state.value.workouts, workout) });
  }

  deleteWorkout(id: string): void {
    const { workouts, schedule } = this.state.value;
    this.update({ workouts: without(workouts, id), schedule: removeWorkout(schedule, id) });
  }

  assignWorkout(date: IsoDate, workoutId: string | null): void {
    this.update({ schedule: assignWorkout(this.state.value.schedule, date, workoutId) });
  }

  applyPlan(plan: PeriodPlan): void {
    this.update({ schedule: applyPlan(this.state.value.schedule, plan) });
  }

  savePaceType(paceType: PaceType): void {
    this.update({ paceTypes: upsert(this.state.value.paceTypes, paceType) });
  }

  isPaceTypeInUse(id: string): boolean {
    return this.state.value.workouts.some((workout) => usesPaceType(workout, id));
  }

  deletePaceType(id: string): void {
    this.update({ paceTypes: without(this.state.value.paceTypes, id) });
  }

  saveTreadmill(treadmill: Treadmill): void {
    this.update({ treadmills: upsert(this.state.value.treadmills, treadmill), activeTreadmillId: treadmill.id });
  }

  selectTreadmill(id: string | null): void {
    this.update({ activeTreadmillId: id });
  }

  deleteTreadmill(id: string): void {
    const { treadmills, activeTreadmillId } = this.state.value;
    this.update({
      treadmills: without(treadmills, id),
      activeTreadmillId: activeTreadmillId === id ? null : activeTreadmillId,
    });
  }

  recordSession(session: CompletedSession): void {
    this.update({ history: [session, ...this.state.value.history] });
  }

  setPreferences(preferences: Preferences): void {
    this.update({ preferences });
  }

  /** Returns an undo that only touches what the change modified, so later edits elsewhere survive. */
  trackChanges(change: () => void): () => void {
    const previous = this.state.value;
    change();
    const current = this.state.value;
    const changedKeys = (Object.keys(previous) as (keyof AppData)[]).filter((key) => previous[key] !== current[key]);
    const reverted: Partial<AppData> = Object.fromEntries(changedKeys.map((key) => [key, previous[key]]));
    return () => this.update(reverted);
  }

  replaceAll(data: AppData): void {
    this.update(data);
  }

  private update(changes: Partial<AppData>): void {
    this.state.value = { ...this.state.value, ...changes };
    try {
      this.repository.save(this.state.value);
      this.hasStorageFailure.value = false;
    } catch (error) {
      console.error('Could not persist app data', error);
      this.hasStorageFailure.value = true;
    }
  }
}
