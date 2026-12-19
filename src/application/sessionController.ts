import { computed, signal } from '@preact/signals';
import type { IsoDate } from '../domain/calendar';
import type { CompletedSession } from '../domain/history';
import * as sessions from '../domain/session';
import type { SegmentTarget, Session } from '../domain/session';
import { buildTimeline, locate, totalSeconds, type Segment } from '../domain/timeline';
import type { Workout } from '../domain/workout';
import type { AppStore } from './appStore';
import type { CuePlayer, ScreenLock, SessionRepository } from './ports';
import type { TreadmillController } from './treadmillController';

const TICK_MILLISECONDS = 200;
export const COUNTDOWN_SECONDS = 3;

export interface SessionDependencies {
  readonly store: AppStore;
  readonly treadmill: TreadmillController;
  readonly repository: SessionRepository;
  readonly cues: CuePlayer;
  readonly screenLock: ScreenLock;
  readonly describeSegment: (segment: Segment) => string;
  readonly createId: () => string;
  readonly now: () => number;
}

export class SessionController {
  readonly session = signal<Session | null>(null);
  private readonly isEnding = signal(false);
  private readonly clock = signal(0);
  private timer: ReturnType<typeof setInterval> | null = null;
  private announcedIndex: number | null = null;
  private lastCountdown: number | null = null;

  readonly elapsedSeconds = computed(() =>
    this.session.value ? sessions.positionAt(this.session.value, this.clock.value) : 0);
  readonly position = computed(() =>
    this.session.value ? locate(this.session.value.timeline, this.elapsedSeconds.value) : null);
  readonly isPaused = computed(() => this.session.value !== null && sessions.isPaused(this.session.value));
  readonly isOver = computed(() => this.session.value !== null && (this.isEnding.value || this.position.value === null));
  readonly activeSeconds = computed(() =>
    this.session.value ? sessions.activeSeconds(this.session.value, this.clock.value) : 0);
  readonly distanceKm = computed(() =>
    this.session.value ? sessions.distanceCovered(this.session.value, this.clock.value) : 0);

  constructor(private readonly dependencies: SessionDependencies) {
    dependencies.treadmill.onBeltStopped(() => this.pauseAfterBeltStop());
    this.restore();
  }

  start(workout: Workout, scheduledDate: IsoDate): void {
    const { cues, now } = this.dependencies;
    cues.unlock();
    const details = { workoutId: workout.id, workoutName: workout.name, scheduledDate };
    this.isEnding.value = false;
    this.announcedIndex = null;
    this.commit(sessions.startSession({ ...details, timeline: buildTimeline(workout), now: now() }));
    this.sendStart();
    this.run();
  }

  togglePause(): void {
    const { treadmill, cues, now } = this.dependencies;
    const { value: session } = this.session;
    if (!session) return;
    cues.unlock();
    if (sessions.isPaused(session)) {
      this.commit(sessions.resume(session, now()));
      this.sendStart();
      this.run();
      return;
    }
    this.commit(sessions.pause(session, now()));
    treadmill.pause();
  }

  skipForward(): void {
    this.transform(sessions.skipForward);
  }

  skipBack(): void {
    this.transform(sessions.skipBack);
  }

  adjustTarget(target: SegmentTarget, value: number): void {
    this.transform((session, now) => sessions.adjustTarget(session, target, value, now));
    this.sendTarget();
  }

  end(): void {
    if (this.isEnding.value) return;
    this.isEnding.value = true;
    this.transform(sessions.pause);
    this.dependencies.treadmill.stop();
    this.halt();
  }

  save(): void {
    const { value: session } = this.session;
    if (!session) return;
    this.dependencies.store.recordSession(this.toCompletedSession(session));
    this.discard();
  }

  discard(): void {
    this.halt();
    this.commit(null);
    this.isEnding.value = false;
  }

  private toCompletedSession(session: Session): CompletedSession {
    return {
      id: this.dependencies.createId(),
      date: session.scheduledDate,
      workoutName: session.workoutName,
      durationSeconds: Math.round(this.activeSeconds.value),
      distanceKm: this.distanceKm.value,
      isComplete: this.elapsedSeconds.value >= totalSeconds(session.timeline),
    };
  }

  private restore(): void {
    const session = this.dependencies.repository.load();
    if (!session) return;
    this.clock.value = this.dependencies.now();
    this.session.value = session;
    this.announcedIndex = this.position.value?.index ?? null;
    if (!sessions.isPaused(session)) this.run();
  }

  private transform(change: (session: Session, now: number) => Session): void {
    const { value: session } = this.session;
    if (!session) return;
    this.commit(change(session, this.dependencies.now()));
    this.announceChanges();
  }

  private commit(session: Session | null): void {
    this.clock.value = this.dependencies.now();
    this.session.value = session;
    this.dependencies.repository.save(session);
  }

  private run(): void {
    this.dependencies.screenLock.acquire();
    this.timer ??= setInterval(() => this.tick(), TICK_MILLISECONDS);
    this.tick();
  }

  private halt(): void {
    this.dependencies.screenLock.release();
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    this.clock.value = this.dependencies.now();
    if (this.isPaused.value) return;
    this.announceChanges();
    this.announceCountdown();
  }

  private announceChanges(): void {
    const { value: position } = this.position;
    if (!position) {
      this.finish();
      return;
    }
    if (position.index === this.announcedIndex) return;
    const previous = this.session.value?.timeline[this.announcedIndex ?? -1];
    this.announcedIndex = position.index;
    this.lastCountdown = null;
    this.playChange(position.segment, position.segment.speedKmh > (previous?.speedKmh ?? 0));
    if (previous) this.sendTarget();
  }

  private playChange(segment: Segment, isFaster: boolean): void {
    const { cues, store, describeSegment } = this.dependencies;
    const { playsBeeps, speaksChanges } = store.data.value.preferences;
    if (playsBeeps) cues.segmentChange(isFaster);
    if (speaksChanges) cues.speak(describeSegment(segment));
  }

  private announceCountdown(): void {
    const { value: position } = this.position;
    if (!position) return;
    const seconds = Math.ceil(position.remainingSeconds);
    if (seconds > COUNTDOWN_SECONDS || seconds === this.lastCountdown) return;
    this.lastCountdown = seconds;
    if (this.dependencies.store.data.value.preferences.playsBeeps) this.dependencies.cues.countdown();
  }

  private finish(): void {
    if (this.isEnding.value) return;
    if (this.dependencies.store.data.value.preferences.playsBeeps) this.dependencies.cues.finish();
    this.end();
  }

  private pauseAfterBeltStop(): void {
    const { value: session } = this.session;
    if (session && !sessions.isPaused(session)) this.commit(sessions.pause(session, this.dependencies.now()));
  }

  private sendStart(): void {
    const { value: position } = this.position;
    if (position) this.dependencies.treadmill.start(position.segment);
  }

  private sendTarget(): void {
    const { value: position } = this.position;
    if (position && !this.isPaused.value) this.dependencies.treadmill.setTarget(position.segment);
  }
}
