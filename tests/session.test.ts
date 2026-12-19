import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStore } from '../src/application/appStore';
import { isAppData, parseBackup } from '../src/application/dataValidation';
import { DEFAULT_DATA } from '../src/application/defaultData';
import type { TreadmillEvents, TreadmillLink } from '../src/application/ports';
import { SessionController } from '../src/application/sessionController';
import { TreadmillController } from '../src/application/treadmillController';
import type { Session } from '../src/domain/session';
import type { Workout } from '../src/domain/workout';

const DATE = '2026-12-18';
const RUN = { id: 'run', paceTypeId: 'interval', durationSeconds: 10, speedKmh: 9.5, inclinePercent: 1 };
const WALK = { id: 'walk', paceTypeId: 'walk', durationSeconds: 5, speedKmh: 5.5, inclinePercent: 0 };
const workout: Workout = { id: 'w', name: 'Test', blocks: [{ id: 'b', repetitions: 2, steps: [RUN, WALK] }] };

function createFixture(stored: Session | null = null) {
  const store = new AppStore({ load: () => null, save: vi.fn() });
  let events: TreadmillEvents | null = null;
  const link = {
    isSupported: () => true,
    connect: vi.fn(async (received: TreadmillEvents) => {
      events = received;
      return { name: 'Gym', speedKmh: null, inclinePercent: null };
    }),
    start: vi.fn(async () => undefined), setTarget: vi.fn(async () => undefined),
    pause: vi.fn(async () => undefined), stop: vi.fn(async () => undefined), disconnect: vi.fn(),
  } satisfies TreadmillLink;
  const cues = { unlock: vi.fn(), countdown: vi.fn(), segmentChange: vi.fn(), finish: vi.fn(), speak: vi.fn() };
  const screenLock = { acquire: vi.fn(), release: vi.fn() };
  const treadmill = new TreadmillController(link);
  const controller = new SessionController({
    store, treadmill, cues, screenLock, repository: { load: () => stored, save: vi.fn() },
    describeSegment: ({ paceTypeId }) => paceTypeId, createId: () => 'id', now: () => Date.now(),
  });
  return { store, link, cues, screenLock, treadmill, controller, stopBelt: () => events?.onBeltStopped() };
}

describe('SessionController', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('run_UntilTheEnd_AnnouncesEachSegmentAndSavesHistory', () => {
    const { controller, cues, screenLock, store } = createFixture();

    controller.start(workout, DATE);
    vi.advanceTimersByTime(31_000);

    expect(cues.speak.mock.calls.flat()).toEqual(['interval', 'walk', 'interval', 'walk']);
    expect(cues.countdown).toHaveBeenCalledTimes(12);
    expect(cues.finish).toHaveBeenCalledOnce();
    expect(controller.isOver.value).toBe(true);
    expect(screenLock.release).toHaveBeenCalled();
    controller.save();
    expect(store.data.value.history[0]).toMatchObject({ date: DATE, durationSeconds: 30, isComplete: true });
    expect(controller.session.value).toBeNull();
  });

  it('end_BeforeFinishing_SavesPartialSession', () => {
    const { controller, store } = createFixture();

    controller.start(workout, DATE);
    vi.advanceTimersByTime(8_000);
    controller.end();
    controller.save();

    expect(store.data.value.history[0]).toMatchObject({ durationSeconds: 8, isComplete: false });
  });

  it('connectedTreadmill_OnSegmentChange_ReceivesNewTarget', async () => {
    const { controller, treadmill, link } = createFixture();
    await treadmill.connect();

    controller.start(workout, DATE);
    vi.advanceTimersByTime(10_200);

    expect(link.start).toHaveBeenCalledWith(expect.objectContaining({ speedKmh: 9.5, inclinePercent: 1 }));
    expect(link.setTarget).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ speedKmh: 5.5 }));
    vi.advanceTimersByTime(20_000);
    expect(link.stop).toHaveBeenCalledOnce();
  });

  it('beltStopped_DuringRun_PausesAndNeverRestartsBelt', async () => {
    const { controller, treadmill, link, stopBelt } = createFixture();
    await treadmill.connect();
    controller.start(workout, DATE);

    stopBelt();
    vi.advanceTimersByTime(60_000);

    expect(controller.isPaused.value).toBe(true);
    expect(link.start).toHaveBeenCalledOnce();
    expect(link.setTarget).not.toHaveBeenCalled();
  });

  it('restore_WithRunningSession_ContinuesFromWallClock', () => {
    const first = createFixture();
    first.controller.start(workout, DATE);
    const stored = first.controller.session.value;
    first.controller.discard();
    vi.advanceTimersByTime(12_000);

    const { controller } = createFixture(stored);

    expect(controller.position.value?.segment.paceTypeId).toBe('walk');
  });
});

describe('AppStore', () => {
  it('trackChanges_WhenReverted_KeepsLaterUnrelatedEdits', () => {
    const { store } = createFixture();
    store.assignWorkout(DATE, 'default-easy');
    const revert = store.trackChanges(() => store.deleteWorkout('default-easy'));
    store.setPreferences({ playsBeeps: false, speaksChanges: false });

    revert();

    expect(store.data.value.schedule[DATE]).toBe('default-easy');
    expect(store.findWorkout('default-easy')).not.toBeNull();
    expect(store.data.value.preferences.playsBeeps).toBe(false);
  });
});

describe('backup', () => {
  it('parseBackup_WithExportedData_RoundTrips', () => {
    expect(parseBackup(JSON.stringify(DEFAULT_DATA))).toEqual(DEFAULT_DATA);
  });

  it('parseBackup_WithInvalidContent_ReturnsNull', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(isAppData({ ...DEFAULT_DATA, workouts: [{ id: 1 }] })).toBe(false);
  });
});
