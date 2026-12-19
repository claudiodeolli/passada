import type { CompletedSession } from '../domain/history';
import type { NumberRange, PaceType } from '../domain/paceType';
import type { Schedule } from '../domain/schedule';
import type { Session } from '../domain/session';
import type { Treadmill } from '../domain/treadmill';
import type { Workout } from '../domain/workout';

export interface Preferences {
  readonly playsBeeps: boolean;
  readonly speaksChanges: boolean;
}

export interface AppData {
  readonly version: 1;
  readonly paceTypes: readonly PaceType[];
  readonly workouts: readonly Workout[];
  readonly schedule: Schedule;
  readonly treadmills: readonly Treadmill[];
  readonly activeTreadmillId: string | null;
  readonly history: readonly CompletedSession[];
  readonly preferences: Preferences;
}

export interface DataRepository {
  load(): AppData | null;
  save(data: AppData): void;
}

export interface SessionRepository {
  load(): Session | null;
  save(session: Session | null): void;
}

export interface CuePlayer {
  unlock(): void;
  countdown(): void;
  segmentChange(isFaster: boolean): void;
  finish(): void;
  speak(text: string): void;
}

export interface ScreenLock {
  acquire(): void;
  release(): void;
}

export interface TreadmillTarget {
  readonly speedKmh: number;
  readonly inclinePercent: number;
}

export interface ConnectedTreadmill {
  readonly name: string;
  readonly speedKmh: NumberRange | null;
  readonly inclinePercent: NumberRange | null;
}

export interface TreadmillEvents {
  onSpeed(speedKmh: number): void;
  onBeltStopped(): void;
  onDisconnected(): void;
}

export interface TreadmillLink {
  isSupported(): boolean;
  connect(events: TreadmillEvents): Promise<ConnectedTreadmill>;
  start(target: TreadmillTarget): Promise<void>;
  setTarget(target: TreadmillTarget): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  disconnect(): void;
}
