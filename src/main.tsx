import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { AppStore } from './application/appStore';
import { SessionController } from './application/sessionController';
import { TreadmillController } from './application/treadmillController';
import { readPanel } from './domain/treadmill';
import type { Segment } from './domain/timeline';
import { FtmsTreadmillLink } from './infrastructure/ftmsTreadmillLink';
import { LocalStorageDataRepository, LocalStorageSessionRepository } from './infrastructure/localStorageRepositories';
import { TREADMILL_CATALOG } from './infrastructure/treadmillCatalog';
import { WakeLockScreenLock } from './infrastructure/wakeLockScreenLock';
import { WebAudioCuePlayer } from './infrastructure/webAudioCuePlayer';
import { App } from './presentation/App';
import { AppContext, notice } from './presentation/appContext';
import { formatDecimal, formatNumber, formatSpokenDuration } from './presentation/format';
import { t } from './presentation/i18n/ptBR';
import './presentation/styles/tokens.css';
import './presentation/styles/app.css';

const createId = () => crypto.randomUUID();
const store = new AppStore(new LocalStorageDataRepository());
const treadmill = new TreadmillController(new FtmsTreadmillLink());
const cues = new WebAudioCuePlayer();

function describeSegment({ paceTypeId, speedKmh, inclinePercent, durationSeconds }: Segment): string {
  const { display, value } = readPanel(store.activeTreadmill.value, speedKmh);
  const speed = display === 'levels' ? t.session.spokenLevel(String(value)) : formatDecimal(value);
  const incline = inclinePercent === 0 ? null : formatNumber(inclinePercent);
  return t.session.spoken(store.findPaceType(paceTypeId)?.name ?? '', speed, incline, formatSpokenDuration(durationSeconds));
}

const sessions = new SessionController({
  store, treadmill, cues, createId, describeSegment,
  repository: new LocalStorageSessionRepository(), screenLock: new WakeLockScreenLock(), now: Date.now,
});

/** Updates wait for a tap: reloading by itself would drop the treadmill connection in the middle of a run. */
const applyUpdate = registerSW({
  onNeedRefresh: () => {
    notice.value = { message: t.update.available, actionLabel: t.update.apply, action: () => void applyUpdate(true) };
  },
});

void navigator.storage?.persist?.();

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element');
render(
  <AppContext.Provider value={{ store, sessions, treadmill, cues, catalog: TREADMILL_CATALOG, createId }}>
    <App />
  </AppContext.Provider>,
  root,
);
