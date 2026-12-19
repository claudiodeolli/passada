import type { NumberRange } from '../domain/paceType';

export const FTMS_UUID = {
  service: 0x1826,
  treadmillData: 0x2acd,
  speedRange: 0x2ad4,
  inclineRange: 0x2ad5,
  controlPoint: 0x2ad9,
  machineStatus: 0x2ada,
} as const;

const OP_CODE = {
  requestControl: 0x00,
  setSpeed: 0x02,
  setIncline: 0x03,
  startOrResume: 0x07,
  stopOrPause: 0x08,
  response: 0x80,
} as const;

const RESULT_SUCCESS = 0x01;
const STOP = 0x01;
const PAUSE = 0x02;
const STATUS_STOPPED_BY_USER = 0x02;
const STATUS_STOPPED_BY_SAFETY_KEY = 0x03;
const MORE_DATA_FLAG = 0x0001;
const SPEED_RESOLUTION = 100;
const INCLINE_RESOLUTION = 10;

export type Command = Uint8Array<ArrayBuffer>;

export interface ControlResponse {
  readonly opCode: number;
  readonly isSuccess: boolean;
}

function littleEndian(opCode: number, value: number): Command {
  return Uint8Array.of(opCode, value & 0xff, (value >> 8) & 0xff);
}

export const encodeRequestControl = (): Command => Uint8Array.of(OP_CODE.requestControl);
export const encodeStart = (): Command => Uint8Array.of(OP_CODE.startOrResume);
export const encodeStop = (): Command => Uint8Array.of(OP_CODE.stopOrPause, STOP);
export const encodePause = (): Command => Uint8Array.of(OP_CODE.stopOrPause, PAUSE);

export function encodeSpeed(speedKmh: number): Command {
  return littleEndian(OP_CODE.setSpeed, Math.round(speedKmh * SPEED_RESOLUTION));
}

export function encodeIncline(inclinePercent: number): Command {
  return littleEndian(OP_CODE.setIncline, Math.round(inclinePercent * INCLINE_RESOLUTION));
}

export function decodeResponse(data: DataView): ControlResponse | null {
  if (data.byteLength < 3 || data.getUint8(0) !== OP_CODE.response) return null;
  return { opCode: data.getUint8(1), isSuccess: data.getUint8(2) === RESULT_SUCCESS };
}

/** The FTMS "more data" flag is inverted: instantaneous speed is present only when the bit is 0. */
export function decodeSpeed(data: DataView): number | null {
  if (data.byteLength < 4 || data.getUint16(0, true) & MORE_DATA_FLAG) return null;
  return data.getUint16(2, true) / SPEED_RESOLUTION;
}

export function decodeSpeedRange(data: DataView): NumberRange {
  return { min: data.getUint16(0, true) / SPEED_RESOLUTION, max: data.getUint16(2, true) / SPEED_RESOLUTION };
}

export function decodeInclineRange(data: DataView): NumberRange {
  return { min: data.getInt16(0, true) / INCLINE_RESOLUTION, max: data.getInt16(2, true) / INCLINE_RESOLUTION };
}

export function isStopStatus(data: DataView): boolean {
  return [STATUS_STOPPED_BY_USER, STATUS_STOPPED_BY_SAFETY_KEY].includes(data.getUint8(0));
}
