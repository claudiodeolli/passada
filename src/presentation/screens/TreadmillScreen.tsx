import { notify, useApp } from '../appContext';
import { copyText } from '../clipboard';
import { Section } from '../components/fields';
import { PageHeader } from '../components/PageHeader';
import { formatNumber } from '../format';
import { t } from '../i18n/ptBR';
import { NEW_ID, ROUTES } from '../router';

const BLUEFY_URL = 'https://apps.apple.com/app/id1492822055';

export function TreadmillScreen() {
  return (
    <main class="screen">
      <PageHeader title={t.tabs.treadmill} />
      <TreadmillPicker />
      <Connection />
    </main>
  );
}

function TreadmillPicker() {
  const { store } = useApp();
  const { treadmills, activeTreadmillId } = store.data.value;
  return (
    <Section title={t.treadmill.mine}>
      <p class="hint">{t.treadmill.mineHint}</p>
      <ul class="options">
        <li>
          <label><input type="radio" name="treadmill" checked={activeTreadmillId === null} onChange={() => store.selectTreadmill(null)} />
            <span>{t.treadmill.none}</span></label>
        </li>
        {treadmills.map(({ id, name, speedKmh }) => (
          <li key={id}>
            <label><input type="radio" name="treadmill" checked={activeTreadmillId === id} onChange={() => store.selectTreadmill(id)} />
              <span>{name}<small>{t.treadmill.limits(formatNumber(speedKmh.min), formatNumber(speedKmh.max))}</small></span></label>
            <a href={`#${ROUTES.treadmillEditor(id)}`}>{t.common.edit}</a>
          </li>
        ))}
      </ul>
      <a class="secondary" href={`#${ROUTES.treadmillEditor(NEW_ID)}`}>{t.treadmill.add}</a>
    </Section>
  );
}

function Connection() {
  const { treadmill } = useApp();
  return (
    <Section title={t.treadmill.connection}>
      <p class="hint">{t.treadmill.connectionHint}</p>
      {treadmill.isSupported ? <ConnectionControls /> : <BluetoothUnavailable />}
    </Section>
  );
}

function ConnectionControls() {
  const { treadmill } = useApp();
  const status = treadmill.status.value;
  const device = treadmill.device.value;
  if (status === 'connected') {
    return (
      <>
        <p role="status"><b>{t.treadmill.connectedTo(device?.name ?? '')}</b></p>
        <p class="hint">{t.treadmill.safety}</p>
        <button type="button" class="secondary" onClick={() => treadmill.disconnect()}>{t.treadmill.disconnect}</button>
      </>
    );
  }
  return (
    <>
      <p class="hint">{t.treadmill.safety}</p>
      <button type="button" class="primary" disabled={status === 'connecting'} onClick={() => void treadmill.connect()}>
        {status === 'connecting' ? t.treadmill.connecting : t.treadmill.connect}
      </button>
      {treadmill.hasFailure.value && <p class="warning" role="alert">{t.treadmill.connectionFailure}</p>}
    </>
  );
}

function BluetoothUnavailable() {
  const copyAddress = async () => {
    const isCopied = await copyText(location.href.split('#')[0] ?? location.href);
    notify(isCopied ? t.treadmill.addressCopied : t.settings.clipboardFailure);
  };
  return (
    <>
      <p>{t.treadmill.unsupported}</p>
      <button type="button" class="secondary" onClick={() => void copyAddress()}>{t.treadmill.copyAddress}</button>
      <a class="quiet" href={BLUEFY_URL} target="_blank" rel="noreferrer">{t.treadmill.openBluefy}</a>
    </>
  );
}
