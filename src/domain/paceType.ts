export type PaceColor = 'slate' | 'green' | 'amber' | 'red' | 'violet' | 'blue' | 'teal' | 'pink';

export const PACE_COLORS: readonly PaceColor[] = ['slate', 'green', 'amber', 'red', 'violet', 'blue', 'teal', 'pink'];

export interface NumberRange {
  readonly min: number;
  readonly max: number;
}

export interface PaceType {
  readonly id: string;
  readonly name: string;
  readonly speedKmh: NumberRange;
  readonly heartRateBpm: NumberRange | null;
  readonly feeling: string;
  readonly color: PaceColor;
}

export function paceSecondsPerKm(speedKmh: number): number {
  return speedKmh > 0 ? Math.round(3600 / speedKmh) : 0;
}
