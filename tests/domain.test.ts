import { describe, expect, it } from 'vitest';
import { addMonths, monthGrid, weekdayIndex } from '../src/domain/calendar';
import { applyPlan, countPlanned, EMPTY_WEEK, type WeekPlan } from '../src/domain/schedule';
import {
  activeSeconds, adjustTarget, distanceCovered, isFinished, pause, positionAt, resume, skipBack, skipForward, startSession,
} from '../src/domain/session';
import { buildTimeline, locate, totalDistance, totalSeconds } from '../src/domain/timeline';
import { estimateLevels, readPanel, speedFromBelt, type Treadmill } from '../src/domain/treadmill';
import type { Workout } from '../src/domain/workout';

const RUN_SECONDS = 120;
const WALK_SECONDS = 60;
const CYCLES = 8;
const CYCLE_SECONDS = RUN_SECONDS + WALK_SECONDS;
const START = 1_000_000;

const workout: Workout = {
  id: 'w', name: 'Intervals',
  blocks: [{
    id: 'b', repetitions: CYCLES,
    steps: [
      { id: 'run', paceTypeId: 'interval', durationSeconds: RUN_SECONDS, speedKmh: 9, inclinePercent: 1 },
      { id: 'walk', paceTypeId: 'walk', durationSeconds: WALK_SECONDS, speedKmh: 6, inclinePercent: 0 },
    ],
  }],
};
const timeline = buildTimeline(workout);
const session = startSession({ workoutId: 'w', workoutName: 'Intervals', scheduledDate: '2026-12-18', timeline, now: START });
const at = (seconds: number) => START + seconds * 1000;

describe('timeline', () => {
  it('buildTimeline_WithRepeatedCycle_ExpandsEveryRepetition', () => {
    expect(timeline).toHaveLength(CYCLES * 2);
    expect(totalSeconds(timeline)).toBe(CYCLES * CYCLE_SECONDS);
    expect(totalDistance(timeline)).toBeCloseTo(CYCLES * 0.4);
  });

  it('locate_AtSegmentBoundary_ReturnsNextSegment', () => {
    const position = locate(timeline, RUN_SECONDS);

    expect(position?.segment.paceTypeId).toBe('walk');
    expect(position?.remainingSeconds).toBe(WALK_SECONDS);
  });
});

describe('session', () => {
  it('positionAt_AfterLongSuspension_FollowsWallClock', () => {
    expect(positionAt(session, at(500))).toBe(500);
    expect(isFinished(session, at(99_999))).toBe(true);
  });

  it('pause_ThenResume_IgnoresPausedTime', () => {
    const resumed = resume(pause(session, at(30)), at(300));

    expect(positionAt(resumed, at(310))).toBe(40);
    expect(activeSeconds(resumed, at(310))).toBe(40);
  });

  it('skipForward_MidSegment_CountsOnlyTimeActuallyRun', () => {
    const skipped = skipForward(session, at(20));

    expect(positionAt(skipped, at(20))).toBe(RUN_SECONDS);
    expect(activeSeconds(skipped, at(30))).toBe(30);
    expect(distanceCovered(skipped, at(20))).toBeCloseTo((9 * 20) / 3600);
  });

  it('skipForward_WhilePaused_StaysPaused', () => {
    const skipped = skipForward(pause(session, at(20)), at(50));

    expect(positionAt(skipped, at(900))).toBe(RUN_SECONDS);
  });

  it('skipBack_JustAfterSegmentStart_GoesToPreviousSegment', () => {
    expect(positionAt(skipBack(session, at(RUN_SECONDS + 1)), at(RUN_SECONDS + 1))).toBe(0);
    expect(positionAt(skipBack(session, at(RUN_SECONDS + 10)), at(RUN_SECONDS + 10))).toBe(RUN_SECONDS);
  });

  it('adjustTarget_DuringRun_ChangesRemainingRunsOnly', () => {
    const adjusted = adjustTarget(session, 'speedKmh', 10, at(CYCLE_SECONDS + 5));

    expect(adjusted.timeline.slice(0, 4).map(({ speedKmh }) => speedKmh)).toEqual([9, 6, 10, 6]);
  });
});

describe('schedule', () => {
  const week: WeekPlan = ['a', null, 'b', null, 'a', null, null];

  it('applyPlan_ForWholeYear_FollowsWeekdays', () => {
    const schedule = applyPlan({}, { start: '2027-01-01', end: '2027-12-31', weeks: [week], replacesExisting: true });

    expect(Object.entries(schedule).every(([date, id]) => week[weekdayIndex(date)] === id)).toBe(true);
    expect(Object.keys(schedule)).toHaveLength(157);
  });

  it('applyPlan_WithAlternatingWeeks_RotatesFromFirstWeek', () => {
    const plan = { start: '2026-12-23', end: '2027-01-06', weeks: [week, EMPTY_WEEK], replacesExisting: true };

    expect(Object.keys(applyPlan({}, plan))).toEqual(['2026-12-23', '2026-12-25', '2027-01-04', '2027-01-06']);
    expect(countPlanned(plan)).toBe(4);
  });

  it('applyPlan_KeepingExisting_OnlyFillsEmptyDays', () => {
    const existing = { '2026-12-21': 'x', '2026-12-22': 'y' };
    const plan = { start: '2026-12-21', end: '2026-12-23', weeks: [week] };

    expect(applyPlan(existing, { ...plan, replacesExisting: false })).toEqual({ ...existing, '2026-12-23': 'b' });
    expect(applyPlan(existing, { ...plan, replacesExisting: true })).toEqual({ '2026-12-21': 'a', '2026-12-23': 'b' });
  });
});

describe('calendar', () => {
  it('addMonths_FromLastDay_ClampsToShorterMonth', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2026-12-18', 12)).toBe('2027-12-18');
  });

  it('monthGrid_AnyMonth_CoversWholeWeeks', () => {
    expect(monthGrid('2026-12-18')).toHaveLength(35);
    expect(monthGrid('2026-12-18')[0]).toBe('2026-11-30');
  });
});

describe('treadmill', () => {
  const treadmill: Treadmill = {
    id: 't', name: 'Gym', speedKmh: { min: 1, max: 16 }, inclinePercent: null, display: 'kmh', levels: [],
  };

  it('readPanel_WithMilesDisplay_ConvertsSpeed', () => {
    expect(readPanel({ ...treadmill, display: 'mph' }, 8).value).toBeCloseTo(4.97, 2);
  });

  it('readPanel_WithLevels_ReturnsNearestLevel', () => {
    const levels = [{ level: 3, speedKmh: 6 }, { level: 4, speedKmh: 8.2 }];

    expect(readPanel({ ...treadmill, display: 'levels', levels }, 8.5).value).toBe(4);
  });

  it('readPanel_AboveMaximum_ClampsAndWarns', () => {
    expect(readPanel(treadmill, 18)).toEqual({ display: 'kmh', value: 16, isOutOfRange: true });
  });

  it('speedFromBelt_WithTenLaps_ReturnsKmh', () => {
    expect(speedFromBelt(3, 10, 12)).toBeCloseTo(9);
  });

  it('estimateLevels_AcrossRange_StartsAndEndsAtLimits', () => {
    const levels = estimateLevels({ min: 1, max: 16 }, 10);

    expect([levels[0]?.speedKmh, levels[9]?.speedKmh]).toEqual([1, 16]);
  });
});
