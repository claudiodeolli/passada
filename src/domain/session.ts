import { distanceBetween, endOf, locate, totalSeconds, type Timeline } from './timeline';

export interface Span {
  readonly from: number;
  readonly to: number;
}

/** Position is derived from wall-clock time because iOS suspends page timers when the screen locks. */
export interface Session {
  readonly workoutId: string;
  readonly workoutName: string;
  readonly scheduledDate: string;
  readonly timeline: Timeline;
  readonly completedSpans: readonly Span[];
  readonly spanStart: number;
  readonly resumedAt: number | null;
}

export interface SessionStart {
  readonly workoutId: string;
  readonly workoutName: string;
  readonly scheduledDate: string;
  readonly timeline: Timeline;
  readonly now: number;
}

const RESTART_THRESHOLD_SECONDS = 3;

export function startSession({ now, ...details }: SessionStart): Session {
  return { ...details, completedSpans: [], spanStart: 0, resumedAt: now };
}

export function positionAt(session: Session, now: number): number {
  const runningSeconds = session.resumedAt === null ? 0 : Math.max(0, now - session.resumedAt) / 1000;
  return Math.min(session.spanStart + runningSeconds, totalSeconds(session.timeline));
}

export function isPaused(session: Session): boolean {
  return session.resumedAt === null;
}

export function isFinished(session: Session, now: number): boolean {
  return positionAt(session, now) >= totalSeconds(session.timeline);
}

function moveTo(session: Session, target: number, now: number): Session {
  const from = session.spanStart;
  const to = positionAt(session, now);
  return {
    ...session,
    completedSpans: to > from ? [...session.completedSpans, { from, to }] : session.completedSpans,
    spanStart: target,
    resumedAt: isPaused(session) ? null : now,
  };
}

export function pause(session: Session, now: number): Session {
  return { ...moveTo(session, positionAt(session, now), now), resumedAt: null };
}

export function resume(session: Session, now: number): Session {
  return isPaused(session) ? { ...session, resumedAt: now } : session;
}

export function skipForward(session: Session, now: number): Session {
  const position = locate(session.timeline, positionAt(session, now));
  return position ? moveTo(session, endOf(position.segment), now) : session;
}

export function skipBack(session: Session, now: number): Session {
  const second = positionAt(session, now);
  const position = locate(session.timeline, second);
  if (!position) return session;
  const isPastStart = second - position.segment.startSecond > RESTART_THRESHOLD_SECONDS;
  const target = isPastStart ? position.segment : (session.timeline[position.index - 1] ?? position.segment);
  return moveTo(session, target.startSecond, now);
}

export type SegmentTarget = 'speedKmh' | 'inclinePercent';

/** The adjustment carries over to later segments of the same pace type, so it is only made once per workout. */
export function adjustTarget(session: Session, target: SegmentTarget, value: number, now: number): Session {
  const position = locate(session.timeline, positionAt(session, now));
  if (!position) return session;
  const { paceTypeId, [target]: previousValue } = position.segment;
  const timeline = session.timeline.map((segment, index) =>
    index >= position.index && segment.paceTypeId === paceTypeId && segment[target] === previousValue
      ? { ...segment, [target]: value }
      : segment,
  );
  return { ...session, timeline };
}

function allSpans(session: Session, now: number): readonly Span[] {
  return [...session.completedSpans, { from: session.spanStart, to: positionAt(session, now) }];
}

export function activeSeconds(session: Session, now: number): number {
  return allSpans(session, now).reduce((seconds, span) => seconds + span.to - span.from, 0);
}

export function distanceCovered(session: Session, now: number): number {
  return allSpans(session, now).reduce((km, span) => km + distanceBetween(session.timeline, span.from, span.to), 0);
}
