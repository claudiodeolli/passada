import type { Workout } from './workout';

export interface Segment {
  readonly paceTypeId: string;
  readonly startSecond: number;
  readonly durationSeconds: number;
  readonly speedKmh: number;
  readonly inclinePercent: number;
  readonly repetition: number;
  readonly repetitions: number;
}

export type Timeline = readonly Segment[];

export interface TimelinePosition {
  readonly index: number;
  readonly segment: Segment;
  readonly next: Segment | null;
  readonly remainingSeconds: number;
}

const SECONDS_PER_HOUR = 3600;

export function buildTimeline(workout: Workout): Timeline {
  const segments: Segment[] = [];
  let startSecond = 0;
  for (const { repetitions, steps } of workout.blocks) {
    for (let repetition = 1; repetition <= repetitions; repetition++) {
      for (const step of steps) {
        if (step.durationSeconds <= 0) continue;
        const { paceTypeId, durationSeconds, speedKmh, inclinePercent } = step;
        segments.push({ paceTypeId, durationSeconds, speedKmh, inclinePercent, startSecond, repetition, repetitions });
        startSecond += durationSeconds;
      }
    }
  }
  return segments;
}

export function endOf(segment: Segment): number {
  return segment.startSecond + segment.durationSeconds;
}

export function totalSeconds(timeline: Timeline): number {
  const last = timeline.at(-1);
  return last ? endOf(last) : 0;
}

export function locate(timeline: Timeline, second: number): TimelinePosition | null {
  const index = timeline.findIndex((segment) => second < endOf(segment));
  const segment = timeline[index];
  if (!segment) return null;
  return { index, segment, next: timeline[index + 1] ?? null, remainingSeconds: endOf(segment) - second };
}

export function distanceBetween(timeline: Timeline, from: number, to: number): number {
  return timeline.reduce((kilometers, segment) => {
    const seconds = Math.min(to, endOf(segment)) - Math.max(from, segment.startSecond);
    return seconds > 0 ? kilometers + (segment.speedKmh * seconds) / SECONDS_PER_HOUR : kilometers;
  }, 0);
}

export function totalDistance(timeline: Timeline): number {
  return distanceBetween(timeline, 0, totalSeconds(timeline));
}

/** The fastest segment is what characterises a workout, so it gives the workout its colour and targets. */
export function fastestSegment(timeline: Timeline): Segment | null {
  return timeline.reduce<Segment | null>(
    (fastest, segment) => (!fastest || segment.speedKmh > fastest.speedKmh ? segment : fastest), null);
}
