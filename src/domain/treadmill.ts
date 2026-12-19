import type { NumberRange } from './paceType';

export type SpeedDisplay = 'kmh' | 'mph' | 'levels';

export interface SpeedLevel {
  readonly level: number;
  readonly speedKmh: number;
}

export interface Treadmill {
  readonly id: string;
  readonly name: string;
  readonly speedKmh: NumberRange;
  readonly inclinePercent: NumberRange | null;
  readonly display: SpeedDisplay;
  readonly levels: readonly SpeedLevel[];
}

export interface TreadmillModel {
  readonly brand: string;
  readonly model: string;
  readonly speedKmh: NumberRange;
  readonly inclinePercent: NumberRange | null;
  readonly supportsFtms: boolean;
  readonly sourceUrl: string;
}

export interface PanelReading {
  readonly display: SpeedDisplay;
  readonly value: number;
  readonly isOutOfRange: boolean;
}

const KILOMETERS_PER_MILE = 1.609344;

export function clamp(value: number, { min, max }: NumberRange): number {
  return Math.min(max, Math.max(min, value));
}

export function kmhToMph(speedKmh: number): number {
  return speedKmh / KILOMETERS_PER_MILE;
}

export function nearestLevel(levels: readonly SpeedLevel[], speedKmh: number): SpeedLevel | null {
  return levels.reduce<SpeedLevel | null>((nearest, candidate) => {
    if (!nearest) return candidate;
    const isCloser = Math.abs(candidate.speedKmh - speedKmh) < Math.abs(nearest.speedKmh - speedKmh);
    return isCloser ? candidate : nearest;
  }, null);
}

/** Translates a target speed into the number the user must select on the treadmill panel. */
export function readPanel(treadmill: Treadmill | null, speedKmh: number): PanelReading {
  if (!treadmill) return { display: 'kmh', value: speedKmh, isOutOfRange: false };
  const isOutOfRange = speedKmh < treadmill.speedKmh.min || speedKmh > treadmill.speedKmh.max;
  const reachableSpeed = clamp(speedKmh, treadmill.speedKmh);
  if (treadmill.display === 'mph') return { display: 'mph', value: kmhToMph(reachableSpeed), isOutOfRange };
  const level = treadmill.display === 'levels' ? nearestLevel(treadmill.levels, speedKmh) : null;
  if (level) return { display: 'levels', value: level.level, isOutOfRange: false };
  return { display: 'kmh', value: reachableSpeed, isOutOfRange };
}

export function speedFromBelt(beltLengthMeters: number, laps: number, seconds: number): number {
  return speedFromDistance(beltLengthMeters * laps, seconds);
}

export function speedFromDistance(meters: number, seconds: number): number {
  return seconds > 0 ? (meters / seconds) * 3.6 : 0;
}

export function setLevel(levels: readonly SpeedLevel[], updated: SpeedLevel): SpeedLevel[] {
  return [...levels.filter(({ level }) => level !== updated.level), updated].sort((a, b) => a.level - b.level);
}

export function estimateLevels(speedKmh: NumberRange, levelCount: number): SpeedLevel[] {
  const increment = levelCount > 1 ? (speedKmh.max - speedKmh.min) / (levelCount - 1) : 0;
  return Array.from({ length: levelCount }, (_, index) => ({
    level: index + 1,
    speedKmh: Math.round((speedKmh.min + increment * index) * 10) / 10,
  }));
}

const PANEL_INCREMENT = 0.1;

/** Moves one panel step up or down: 0.1 km/h, 0.1 mph or the adjacent level, depending on the treadmill. */
export function nudgeSpeed(treadmill: Treadmill | null, speedKmh: number, direction: 1 | -1): number {
  const isMiles = treadmill?.display === 'mph';
  const increment = isMiles ? PANEL_INCREMENT * KILOMETERS_PER_MILE : PANEL_INCREMENT;
  const level = treadmill?.display === 'levels' ? nearestLevel(treadmill.levels, speedKmh) : null;
  if (!treadmill || !level) return Math.max(PANEL_INCREMENT, roundSpeed(speedKmh + direction * increment));
  const index = treadmill.levels.findIndex((candidate) => candidate.level === level.level);
  return treadmill.levels[index + direction]?.speedKmh ?? speedKmh;
}

function roundSpeed(speedKmh: number): number {
  return Math.round(speedKmh * 100) / 100;
}
