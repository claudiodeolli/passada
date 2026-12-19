import { COUNTDOWN_SECONDS } from '../../application/sessionController';
import { fastestSegment, totalSeconds, type Segment } from '../../domain/timeline';
import { nudgeSpeed, readPanel } from '../../domain/treadmill';
import { useApp } from '../appContext';
import { Stepper } from '../components/fields';
import { Icon } from '../components/Icon';
import { Skyline } from '../components/Skyline';
import { UpcomingSegments } from '../components/UpcomingSegments';
import { formatClock, formatDecimal, formatDistance, formatPanel } from '../format';
import { t } from '../i18n/ptBR';
import { transitionScreen } from '../motion';

const INCLINE_INCREMENT = 0.5;
const SHORT_CLOCK_LENGTH = '0:00'.length;

export function SessionScreen() {
  const { sessions } = useApp();
  return sessions.isOver.value ? <SessionResult /> : <RunningSession />;
}

function RunningSession() {
  const { sessions, store } = useApp();
  const session = sessions.session.value;
  const position = sessions.position.value;
  if (!session || !position) return null;
  const { segment, index, remainingSeconds } = position;
  const paceType = store.findPaceType(segment.paceTypeId);
  const isPaused = sessions.isPaused.value;
  const clock = formatClock(remainingSeconds);
  const isEnding = !isPaused && remainingSeconds <= COUNTDOWN_SECONDS;

  return (
    <main class={`session${isPaused ? ' is-paused' : ''}`} data-color={paceType?.color ?? 'slate'}>
      <SegmentLevel key={index} remainingShare={remainingSeconds / segment.durationSeconds} />
      <header>
        <span>{segment.repetitions > 1 && t.session.repetition(segment.repetition, segment.repetitions)}</span>
        <span>{t.session.remaining} {formatClock(totalSeconds(session.timeline) - sessions.elapsedSeconds.value)}</span>
      </header>
      <Skyline timeline={session.timeline} cursorSecond={sessions.elapsedSeconds.value} />
      <div class="session-now" key={index}>
        <h1 key={String(isPaused)}>{isPaused ? t.session.paused : paceType?.name ?? t.unknownPace}</h1>
        <p class={`session-clock${clock.length > SHORT_CLOCK_LENGTH ? ' is-long' : ''}`} role="timer">
          <span key={isEnding ? clock : undefined} class={isEnding ? 'is-ending' : undefined}>{clock}</span>
        </p>
        <p class="session-feeling">{paceType?.feeling}</p>
        {paceType?.heartRateBpm && <p class="session-heart">{t.session.bpm(paceType.heartRateBpm.min, paceType.heartRateBpm.max)}</p>}
      </div>
      <UpcomingSegments key={`upcoming ${index}`} timeline={session.timeline} currentIndex={index} />
      <footer class="dock">
        {isPaused
          ? <button type="button" class="dock-end" onClick={() => sessions.end()}>{t.session.end}</button>
          : <TargetSteppers segment={segment} />}
        <SessionControls isPaused={isPaused} />
      </footer>
    </main>
  );
}

/** Liquid level that drops as the segment runs out, readable from the corner of the eye. */
function SegmentLevel({ remainingShare }: { readonly remainingShare: number }) {
  return (
    <div class="session-level" aria-hidden="true" style={{ transform: `translateY(${(1 - remainingShare) * 100}%)` }}>
      <svg viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0 10q50-14 100 0t100 0 100 0 100 0v11H0z" /></svg>
    </div>
  );
}

function TargetSteppers({ segment }: { readonly segment: Segment }) {
  const { sessions, store } = useApp();
  const treadmill = store.activeTreadmill.value;
  const reading = readPanel(treadmill, segment.speedKmh);
  const minimumIncline = Math.min(0, treadmill?.inclinePercent?.min ?? 0);
  const changeIncline = (direction: 1 | -1) =>
    sessions.adjustTarget('inclinePercent', Math.max(minimumIncline, segment.inclinePercent + direction * INCLINE_INCREMENT));

  return (
    <div class="dock-targets">
      <Stepper label={t.session.speed} value={formatPanel(reading)}
        onStep={(direction) => sessions.adjustTarget('speedKmh', nudgeSpeed(treadmill, segment.speedKmh, direction))} />
      <Stepper label={t.session.incline} value={`${t.session.incline} ${formatDecimal(segment.inclinePercent)}%`} onStep={changeIncline} />
      {reading.isOutOfRange && <p>{t.session.outOfRange}</p>}
      <BeltStatus />
    </div>
  );
}

function BeltStatus() {
  const { treadmill } = useApp();
  const speed = treadmill.reportedSpeedKmh.value;
  if (treadmill.hasFailure.value) return <p role="alert">{t.session.beltFailure}</p>;
  return speed === null ? null : <p>{t.session.beltSpeed(formatDecimal(speed))}</p>;
}

function SessionControls({ isPaused }: { readonly isPaused: boolean }) {
  const { sessions } = useApp();
  return (
    <div class="dock-controls">
      <button type="button" aria-label={t.session.skipBack} onClick={() => sessions.skipBack()}><Icon name="previous" /></button>
      <button type="button" class="dock-pause" aria-label={isPaused ? t.session.resume : t.session.pause}
        onClick={() => sessions.togglePause()}><Icon key={String(isPaused)} name={isPaused ? 'play' : 'pause'} /></button>
      <button type="button" aria-label={t.session.skipForward} onClick={() => sessions.skipForward()}><Icon name="next" /></button>
    </div>
  );
}

function SessionResult() {
  const { sessions, store } = useApp();
  const session = sessions.session.value;
  if (!session) return null;
  const color = store.findPaceType(fastestSegment(session.timeline)?.paceTypeId ?? '')?.color ?? 'slate';
  const isComplete = sessions.position.value === null;
  const seconds = sessions.activeSeconds.value;
  const distance = sessions.distanceKm.value;
  const averageSpeed = seconds > 0 ? (distance / seconds) * 3600 : 0;

  return (
    <main class="screen result">
      <h1>{isComplete ? t.session.complete : t.session.partial}</h1>
      <article class="card" data-color={color}>
        <h2>{session.workoutName}</h2>
        <Skyline timeline={session.timeline} cursorSecond={sessions.elapsedSeconds.value} />
      </article>
      <dl class="results">
        <div><dt>{t.session.time}</dt><dd>{formatClock(Math.round(seconds))}</dd></div>
        <div><dt>{t.session.distance}</dt><dd>{formatDistance(distance)}</dd></div>
        <div><dt>{t.session.averageSpeed}</dt><dd>{formatDecimal(averageSpeed)} {t.common.kmh}</dd></div>
      </dl>
      <div class="actions">
        <button type="button" class="primary" onClick={() => transitionScreen('backward', () => sessions.save())}>{t.session.save}</button>
        <button type="button" class="quiet danger" onClick={() => transitionScreen('backward', () => sessions.discard())}>{t.session.discard}</button>
      </div>
    </main>
  );
}
