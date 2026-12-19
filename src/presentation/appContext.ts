import { signal, type Signal } from '@preact/signals';
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { AppStore } from '../application/appStore';
import type { CuePlayer } from '../application/ports';
import type { SessionController } from '../application/sessionController';
import type { TreadmillController } from '../application/treadmillController';
import type { TreadmillModel } from '../domain/treadmill';
import { t } from './i18n/ptBR';

export interface Notice {
  readonly message: string;
  readonly actionLabel?: string;
  readonly action?: () => void;
}

export interface AppServices {
  readonly store: AppStore;
  readonly sessions: SessionController;
  readonly treadmill: TreadmillController;
  readonly cues: CuePlayer;
  readonly catalog: readonly TreadmillModel[];
  readonly createId: () => string;
}

export const notice: Signal<Notice | null> = signal(null);

export function notify(message: string): void {
  notice.value = { message };
}

export function runWithUndo(store: AppStore, message: string, change: () => void): void {
  const revert = store.trackChanges(change);
  notice.value = { message, actionLabel: t.common.undo, action: revert };
}

export const AppContext = createContext<AppServices | null>(null);

export function useApp(): AppServices {
  const services = useContext(AppContext);
  if (!services) throw new Error('AppContext is missing');
  return services;
}
