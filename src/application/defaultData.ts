import type { PaceType } from '../domain/paceType';
import type { Block, Step, Workout } from '../domain/workout';
import type { AppData } from './ports';

const DEFAULT_PACE_TYPES: readonly PaceType[] = [
  { id: 'walk', name: 'Caminhada', speedKmh: { min: 5.5, max: 6 }, heartRateBpm: null, color: 'slate', feeling: 'Caminhada firme, recuperando o fôlego' },
  { id: 'easy', name: 'Leve / trote', speedKmh: { min: 7, max: 7.5 }, heartRateBpm: { min: 125, max: 145 }, color: 'green', feeling: 'Conversa em frases inteiras; tem que parecer fácil' },
  { id: 'threshold', name: 'Limiar', speedKmh: { min: 8.5, max: 9 }, heartRateBpm: { min: 160, max: 170 }, color: 'amber', feeling: 'Só frases curtas; confortavelmente difícil' },
  { id: 'interval', name: 'Intervalado', speedKmh: { min: 9.5, max: 10 }, heartRateBpm: { min: 170, max: 180 }, color: 'red', feeling: 'Só 2–3 palavras' },
  { id: 'strides', name: 'Acelerações', speedKmh: { min: 10.5, max: 11 }, heartRateBpm: null, color: 'violet', feeling: 'Rápido e solto, sem sprint' },
];

const MINUTE = 60;
const STRIDE_SECONDS = 20;

function step(id: string, paceTypeId: string, durationSeconds: number): Step {
  const speedKmh = DEFAULT_PACE_TYPES.find((paceType) => paceType.id === paceTypeId)?.speedKmh.min ?? 0;
  return { id, paceTypeId, durationSeconds, speedKmh, inclinePercent: 0 };
}

function block(id: string, repetitions: number, steps: readonly [paceTypeId: string, seconds: number][]): Block {
  return { id, repetitions, steps: steps.map(([paceTypeId, seconds], index) => step(`${id}-${index}`, paceTypeId, seconds)) };
}

const DEFAULT_WORKOUTS: readonly Workout[] = [
  {
    id: 'default-intervals', name: 'Intervalado 8 × 2 min',
    blocks: [
      block('intervals-warmup', 1, [['walk', 5 * MINUTE]]),
      block('intervals-main', 8, [['interval', 2 * MINUTE], ['walk', MINUTE]]),
      block('intervals-cooldown', 1, [['walk', 5 * MINUTE]]),
    ],
  },
  {
    id: 'default-easy', name: 'Leve 30 min',
    blocks: [block('easy-main', 1, [['walk', 5 * MINUTE], ['easy', 30 * MINUTE], ['walk', 5 * MINUTE]])],
  },
  {
    id: 'default-threshold', name: 'Limiar 4 × 5 min',
    blocks: [
      block('threshold-warmup', 1, [['walk', 3 * MINUTE], ['easy', 7 * MINUTE]]),
      block('threshold-main', 4, [['threshold', 5 * MINUTE], ['walk', 2 * MINUTE]]),
      block('threshold-cooldown', 1, [['walk', 5 * MINUTE]]),
    ],
  },
  {
    id: 'default-strides', name: 'Leve + 6 acelerações',
    blocks: [
      block('strides-warmup', 1, [['walk', 5 * MINUTE], ['easy', 20 * MINUTE]]),
      block('strides-main', 6, [['strides', STRIDE_SECONDS], ['walk', MINUTE]]),
      block('strides-cooldown', 1, [['walk', 5 * MINUTE]]),
    ],
  },
];

export const DEFAULT_DATA: AppData = {
  version: 1,
  paceTypes: DEFAULT_PACE_TYPES,
  workouts: DEFAULT_WORKOUTS,
  schedule: {},
  treadmills: [],
  activeTreadmillId: null,
  history: [],
  preferences: { playsBeeps: true, speaksChanges: true },
};
