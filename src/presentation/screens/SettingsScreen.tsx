import { parseBackup } from '../../application/dataValidation';
import { notify, runWithUndo, useApp } from '../appContext';
import { copyText, readText } from '../clipboard';
import { Section, Toggle } from '../components/fields';
import { PageHeader } from '../components/PageHeader';
import { formatDecimal } from '../format';
import { t } from '../i18n/ptBR';
import { NEW_ID, ROUTES } from '../router';

const isInstalled = () => matchMedia('(display-mode: standalone)').matches;

export function SettingsScreen() {
  return (
    <main class="screen">
      <PageHeader title={t.tabs.settings} />
      {!isInstalled() && <Section title={t.settings.install}><p>{t.settings.installHint}</p></Section>}
      <Paces />
      <Sounds />
      <Backup />
    </main>
  );
}

function Paces() {
  const { paceTypes } = useApp().store.data.value;
  return (
    <Section title={t.settings.paces}>
      <ul class="paces">
        {paceTypes.map(({ id, name, color, speedKmh, heartRateBpm }) => (
          <li key={id}>
            <a href={`#${ROUTES.pace(id)}`}>
              <i data-color={color} />
              <span>{name}
                <small>
                  {formatDecimal(speedKmh.min)}–{formatDecimal(speedKmh.max)} {t.common.kmh}
                  {heartRateBpm && `, ${t.session.bpm(heartRateBpm.min, heartRateBpm.max)}`}
                </small>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a class="secondary" href={`#${ROUTES.pace(NEW_ID)}`}>{t.settings.addPace}</a>
    </Section>
  );
}

function Sounds() {
  const { store, cues } = useApp();
  const { preferences } = store.data.value;
  const test = () => {
    cues.unlock();
    if (preferences.playsBeeps) cues.segmentChange(true);
    if (preferences.speaksChanges) cues.speak(t.settings.testPhrase);
  };
  return (
    <Section title={t.settings.sounds}>
      <Toggle label={t.settings.beeps} isOn={preferences.playsBeeps}
        onChange={(playsBeeps) => store.setPreferences({ ...preferences, playsBeeps })} />
      <Toggle label={t.settings.voice} isOn={preferences.speaksChanges}
        onChange={(speaksChanges) => store.setPreferences({ ...preferences, speaksChanges })} />
      <button type="button" class="secondary" onClick={test}>{t.settings.testSound}</button>
    </Section>
  );
}

async function exportFile(content: string): Promise<void> {
  const file = new File([content], t.settings.backupFile, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((error: unknown) => console.info('Share dismissed', error));
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(link.href);
}

function Backup() {
  const { store } = useApp();
  const serialize = () => JSON.stringify(store.data.value);
  const restore = (content: string) => {
    const data = parseBackup(content);
    if (data) runWithUndo(store, t.settings.imported, () => store.replaceAll(data));
    else notify(t.settings.invalidBackup);
  };
  const copy = async () => notify((await copyText(serialize())) ? t.settings.copied : t.settings.clipboardFailure);
  const paste = async () => {
    const content = await readText();
    if (content === null) notify(t.settings.clipboardFailure);
    else restore(content);
  };
  const importFile = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (file) restore(await file.text());
    input.value = '';
  };

  return (
    <Section title={t.settings.backup}>
      <p class="hint">{t.settings.backupHint}</p>
      <div class="pair">
        <button type="button" class="secondary" onClick={() => void exportFile(serialize())}>{t.settings.exportFile}</button>
        <label class="secondary">{t.settings.importFile}
          <input type="file" accept="application/json,.json" onChange={(event) => void importFile(event.currentTarget)} />
        </label>
        <button type="button" class="secondary" onClick={() => void copy()}>{t.settings.copyBackup}</button>
        <button type="button" class="secondary" onClick={() => void paste()}>{t.settings.pasteBackup}</button>
      </div>
    </Section>
  );
}
