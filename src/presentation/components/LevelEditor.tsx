import { useState } from 'preact/hooks';
import type { NumberRange } from '../../domain/paceType';
import { estimateLevels, setLevel, type SpeedLevel } from '../../domain/treadmill';
import { t } from '../i18n/ptBR';
import { NumberField, NumberInput, Section } from './fields';
import { Icon } from './Icon';
import { SpeedMeter } from './SpeedMeter';

const DEFAULT_LEVEL_COUNT = 10;
const MAX_LEVEL_COUNT = 40;

interface LevelEditorProps {
  readonly levels: readonly SpeedLevel[];
  readonly speedKmh: NumberRange;
  readonly onChange: (levels: readonly SpeedLevel[]) => void;
}

export function LevelEditor({ levels, speedKmh, onChange }: LevelEditorProps) {
  const [levelCount, setLevelCount] = useState(DEFAULT_LEVEL_COUNT);
  const nextLevel = (levels.at(-1)?.level ?? 0) + 1;

  return (
    <>
      <Section title={t.treadmill.levels}>
        <p class="hint">{t.treadmill.levelsHint}</p>
        <ul class="levels">
          {levels.map(({ level, speedKmh: speed }) => (
            <li key={level}>
              <span>{t.treadmill.level} {level}</span>
              <NumberInput label={t.treadmill.speedOfLevel(level)} value={speed} max={30}
                onChange={(changed) => onChange(setLevel(levels, { level, speedKmh: changed }))} />
              <span>{t.common.kmh}</span>
              <button type="button" class="round" aria-label={t.treadmill.removeLevel(level)}
                onClick={() => onChange(levels.filter((current) => current.level !== level))}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
        <button type="button" class="secondary"
          onClick={() => onChange(setLevel(levels, { level: nextLevel, speedKmh: levels.at(-1)?.speedKmh ?? speedKmh.min }))}>
          {t.treadmill.addLevel}
        </button>
        {levels.length === 0 && (
          <div class="estimate">
            <NumberField label={t.treadmill.levelCount} value={levelCount} min={1} max={MAX_LEVEL_COUNT} isInteger onChange={setLevelCount} />
            <button type="button" class="secondary" onClick={() => onChange(estimateLevels(speedKmh, levelCount))}>{t.treadmill.estimate}</button>
            <p class="hint">{t.treadmill.estimateHint}</p>
          </div>
        )}
      </Section>
      <SpeedMeter suggestedLevel={levels[0]?.level ?? 1}
        onMeasure={(level, speed) => onChange(setLevel(levels, { level, speedKmh: speed }))} />
    </>
  );
}
