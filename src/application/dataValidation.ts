import type { AppData } from './ports';

type Guard = (value: unknown) => boolean;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isListOf(value: unknown, isItem: Guard): boolean {
  return Array.isArray(value) && value.every(isItem);
}

function isNamed(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string';
}

const isRange: Guard = (value) => isRecord(value) && Number.isFinite(value.min) && Number.isFinite(value.max);

const isOptionalRange: Guard = (value) => value === null || isRange(value);

const isStep: Guard = (value) => isRecord(value) && typeof value.paceTypeId === 'string'
  && [value.durationSeconds, value.speedKmh, value.inclinePercent].every(Number.isFinite);

const isBlock: Guard = (value) => isRecord(value) && Number.isInteger(value.repetitions) && isListOf(value.steps, isStep);

const isWorkout: Guard = (value) => isNamed(value) && isListOf(value.blocks, isBlock);

const isPaceType: Guard = (value) => isNamed(value) && isRange(value.speedKmh) && isOptionalRange(value.heartRateBpm)
  && typeof value.color === 'string' && typeof value.feeling === 'string';

const isTreadmill: Guard = (value) => isNamed(value) && isRange(value.speedKmh) && isOptionalRange(value.inclinePercent)
  && typeof value.display === 'string' && isListOf(value.levels, isRecord);

const isCompletedSession: Guard = (value) => isRecord(value)
  && [value.id, value.date, value.workoutName].every((text) => typeof text === 'string')
  && [value.durationSeconds, value.distanceKm].every(Number.isFinite);

const isSchedule: Guard = (value) => isRecord(value) && Object.values(value).every((id) => typeof id === 'string');

export function isAppData(value: unknown): value is AppData {
  return isRecord(value) && value.version === 1
    && isListOf(value.paceTypes, isPaceType) && isListOf(value.workouts, isWorkout)
    && isListOf(value.treadmills, isTreadmill) && isListOf(value.history, isCompletedSession)
    && isSchedule(value.schedule) && isRecord(value.preferences);
}

export function parseBackup(text: string): AppData | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return isAppData(parsed) ? parsed : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}
