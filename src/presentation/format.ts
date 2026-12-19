import { fromIsoDate, type IsoDate } from '../domain/calendar';
import { paceSecondsPerKm } from '../domain/paceType';
import type { PanelReading } from '../domain/treadmill';
import { t } from './i18n/ptBR';

const LOCALE = 'pt-BR';
const oneDecimal = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const upToTwoDecimals = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2, useGrouping: false });

export const formatDecimal = (value: number) => oneDecimal.format(value);
export const formatNumber = (value: number) => upToTwoDecimals.format(value);

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const paddedSeconds = String(seconds % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${paddedSeconds}` : `${minutes}:${paddedSeconds}`;
}

export function formatSpokenDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const parts = [
    minutes > 0 && `${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`,
    seconds > 0 && `${seconds} segundos`,
  ];
  return parts.filter(Boolean).join(' e ');
}

export const formatMinutes = (totalSeconds: number) => `${Math.round(totalSeconds / 60)} min`;
export const formatDistance = (kilometers: number) => `${formatDecimal(kilometers)} km`;
export const formatPace = (speedKmh: number) => formatClock(paceSecondsPerKm(speedKmh));

export function formatPanel({ display, value }: PanelReading): string {
  if (display === 'levels') return t.treadmill.levelReading(String(value));
  return `${formatDecimal(value)} ${t.common[display]}`;
}

function formatDate(isoDate: IsoDate, options: Intl.DateTimeFormatOptions): string {
  const text = new Intl.DateTimeFormat(LOCALE, options).format(fromIsoDate(isoDate));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const formatLongDate = (date: IsoDate) => formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' });
export const formatDayAndMonth = (date: IsoDate) => formatDate(date, { day: 'numeric', month: 'long' });
export const formatShortDate = (date: IsoDate) => formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
export const formatMonth = (date: IsoDate) => formatDate(date, { month: 'long', year: 'numeric' });
export const dayOfMonth = (date: IsoDate) => fromIsoDate(date).getDate();
