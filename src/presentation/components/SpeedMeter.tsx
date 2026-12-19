import { useState } from 'preact/hooks';
import { speedFromBelt, speedFromDistance } from '../../domain/treadmill';
import { formatDecimal } from '../format';
import { t } from '../i18n/ptBR';
import { Choice, NumberField, Section } from './fields';

type Method = 'belt' | 'distance';

const DEFAULT_BELT_METERS = 3;
const DEFAULT_LAPS = 20;
const DEFAULT_DISTANCE_METERS = 100;

interface SpeedMeterProps {
  readonly suggestedLevel: number;
  readonly onMeasure: (level: number, speedKmh: number) => void;
}

export function SpeedMeter({ suggestedLevel, onMeasure }: SpeedMeterProps) {
  const [method, setMethod] = useState<Method>('belt');
  const [beltMeters, setBeltMeters] = useState(DEFAULT_BELT_METERS);
  const [laps, setLaps] = useState(DEFAULT_LAPS);
  const [distanceMeters, setDistanceMeters] = useState(DEFAULT_DISTANCE_METERS);
  const [level, setLevel] = useState(suggestedLevel);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const speed = elapsedSeconds === null ? null
    : method === 'belt' ? speedFromBelt(beltMeters, laps, elapsedSeconds) : speedFromDistance(distanceMeters, elapsedSeconds);

  const toggleTimer = () => {
    const now = performance.now();
    setElapsedSeconds(startedAt === null ? null : (now - startedAt) / 1000);
    setStartedAt(startedAt === null ? now : null);
  };

  return (
    <Section title={t.treadmill.meter}>
      <Choice label={t.treadmill.meter} value={method} onChange={setMethod}
        options={[{ value: 'belt', label: t.treadmill.byBelt }, { value: 'distance', label: t.treadmill.byDistance }]} />
      <p class="hint">{method === 'belt' ? t.treadmill.byBeltHint : t.treadmill.byDistanceHint}</p>
      <div class="pair">
        {method === 'belt' && <NumberField label={t.treadmill.beltLength} value={beltMeters} onChange={setBeltMeters} />}
        {method === 'belt' && <NumberField label={t.treadmill.laps} value={laps} isInteger onChange={setLaps} />}
        {method === 'distance' && <NumberField label={t.treadmill.distance} value={distanceMeters} max={10_000} isInteger onChange={setDistanceMeters} />}
        <NumberField label={t.treadmill.level} value={level} min={1} isInteger onChange={setLevel} />
      </div>
      <button type="button" class="secondary" onClick={toggleTimer}>
        {startedAt === null ? t.treadmill.startTimer : t.treadmill.stopTimer}
      </button>
      {speed !== null && (
        <div class="measured" role="status">
          <b>{t.treadmill.measured(formatDecimal(speed))}</b>
          <button type="button" class="secondary" onClick={() => onMeasure(level, Math.round(speed * 10) / 10)}>
            {t.treadmill.useForLevel(level)}
          </button>
        </div>
      )}
    </Section>
  );
}
