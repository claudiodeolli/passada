import { totalSeconds, type Segment } from '../../domain/timeline';
import { nudgeSpeed, readPanel } from '../../domain/treadmill';
import { useApp } from '../appContext';
import { Stepper } from '../components/fields';
import { Icon } from '../components/Icon';
import { Skyline } from '../components/Skyline';
import { formatClock, formatDecimal, formatDistance, formatPanel } from '../format';
import { t } from '../i18n/ptBR';

const INCLINE_INCREMENT = 0.5;

export function SessionScreen() {
  const { sessions } = useApp();
  return sessions.isOver.value ? <SessionResult /> : <RunningSession />;
}

function RunningSession() {
  const { sessions, store } = useApp();
  const session = sessions.session.value;
  const position = sessions.position.value;
  if (!session || !position) return null;
  const { segment, next, remainingSeconds } = position;
  const paceType = store.findPaceType(segment.paceTypeId);
  const isPaused = sessions.isPaused.value;

  return (
    <main class={`session${isPaused ? ' is-paused' : ''}`} data-color={paceType?.color}>
      <div class="session-drain" style={{ transform: `scaleY(${remainingSeconds / segment.durationSeconds})` }} />
      <header>
        <span>{segment.repetitions > 1 && t.session.repetition(segment.repetition, segment.repetitions)}</span>
        <span>{t.session.remaining} {formatClock(totalSeconds(session.timeline) - sessions.elapsedSeconds.value)}</span>
      </header>
      <Skyline timeline={session.timeline} cursorSecond={sessions.elapsedSeconds.value} />
      <div class="session-now">
        <h1>{isPaused ? t.session.paused : paceType?.name ?? t.unknownPace}</h1>
        <p class="session-clock" role="timer">{formatClock(remainingSeconds)}</p>
        <p class="session-feeling">
          {paceType?.feeling}
          {paceType?.heartRateBpm && <span>{t.session.bpm(paceType.heartRateBpm.min, paceType.heartRateBpm.max)}</span>}
        </p>
      </div>
      <Targets segment={segment} />
      <BeltStatus />
      <p class="session-next">{next ? <>{t.session.next}: <NextSegment segment={next} /></> : t.session.last}</p>
      <SessionControls isPaused={isPaused} />
    </main>
  );
}

function Targets({ segment }: { readonly segment: Segment }) {
  const { sessions, store } = useApp();
  const treadmill = store.activeTreadmill.value;
  const reading = readPanel(treadmill, segment.speedKmh);
  const minimumIncline = Math.min(0, treadmill?.inclinePercent?.min ?? 0);
  const changeIncline = (direction: 1 | -1) =>
    sessions.adjustTarget('inclinePercent', Math.max(minimumIncline, segment.inclinePercent + direction * INCLINE_INCREMENT));

  return (
    <div class="session-targets">
      <Stepper label={t.session.speed} value={formatPanel(reading)}
        onStep={(direction) => sessions.adjustTarget('speedKmh', nudgeSpeed(treadmill, segment.speedKmh, direction))} />
      <Stepper label={t.session.incline} value={`${t.session.incline} ${formatDecimal(segment.inclinePercent)}%`} onStep={changeIncline} />
      {reading.isOutOfRange && <p>{t.session.outOfRange}</p>}
    </div>
  );
}

function BeltStatus() {
  const { treadmill } = useApp();
  const speed = treadmill.reportedSpeedKmh.value;
  if (treadmill.hasFailure.value) return <p class="session-belt" role="alert">{t.session.beltFailure}</p>;
  return speed === null ? null : <p class="session-belt">{t.session.beltSpeed(formatDecimal(speed))}</p>;
}

function NextSegment({ segment }: { readonly segment: Segment }) {
  const { store } = useApp();
  const name = store.findPaceType(segment.paceTypeId)?.name ?? t.unknownPace;
  const reading = readPanel(store.activeTreadmill.value, segment.speedKmh);
  return <b>{name}, {formatPanel(reading)}, {formatClock(segment.durationSeconds)}</b>;
}

function SessionControls({ isPaused }: { readonly isPaused: boolean }) {
  const { sessions } = useApp();
  return (
    <footer>
      <div class="session-controls">
        <button type="button" aria-label={t.session.skipBack} onClick={() => sessions.skipBack()}><Icon name="previous" /></button>
        <button type="button" class="session-pause" aria-label={isPaused ? t.session.resume : t.session.pause}
          onClick={() => sessions.togglePause()}><Icon name={isPaused ? 'play' : 'pause'} /></button>
        <button type="button" aria-label={t.session.skipForward} onClick={() => sessions.skipForward()}><Icon name="next" /></button>
      </div>
      <button type="button" class="session-end" disabled={!isPaused} onClick={() => sessions.end()}>{t.session.end}</button>
    </footer>
  );
}

function SessionResult() {
  const { sessions } = useApp();
  const session = sessions.session.value;
  if (!session) return null;
  const isComplete = sessions.position.value === null;
  const seconds = sessions.activeSeconds.value;
  const distance = sessions.distanceKm.value;
  const averageSpeed = seconds > 0 ? (distance / seconds) * 3600 : 0;

  return (
    <main class="screen result">
      <header class="page-header"><h1>{isComplete ? t.session.complete : t.session.partial}</h1></header>
      <p>{session.workoutName}</p>
      <Skyline timeline={session.timeline} cursorSecond={sessions.elapsedSeconds.value} />
      <dl>
        <div><dt>{t.session.time}</dt><dd>{formatClock(Math.round(seconds))}</dd></div>
        <div><dt>{t.session.distance}</dt><dd>{formatDistance(distance)}</dd></div>
        <div><dt>{t.session.averageSpeed}</dt><dd>{formatDecimal(averageSpeed)} {t.common.kmh}</dd></div>
      </dl>
      <div class="actions">
        <button type="button" class="primary" onClick={() => sessions.save()}>{t.session.save}</button>
        <button type="button" class="quiet danger" onClick={() => sessions.discard()}>{t.session.discard}</button>
      </div>
    </main>
  );
}
