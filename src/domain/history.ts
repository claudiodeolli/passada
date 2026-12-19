import type { IsoDate } from './calendar';

export interface CompletedSession {
  readonly id: string;
  readonly date: IsoDate;
  readonly workoutName: string;
  readonly durationSeconds: number;
  readonly distanceKm: number;
  readonly isComplete: boolean;
}

export interface HistorySummary {
  readonly sessionCount: number;
  readonly durationSeconds: number;
  readonly distanceKm: number;
}

export function summarize(history: readonly CompletedSession[], start: IsoDate, end: IsoDate): HistorySummary {
  const sessions = history.filter(({ date }) => date >= start && date <= end);
  return {
    sessionCount: sessions.length,
    durationSeconds: sessions.reduce((total, session) => total + session.durationSeconds, 0),
    distanceKm: sessions.reduce((total, session) => total + session.distanceKm, 0),
  };
}
