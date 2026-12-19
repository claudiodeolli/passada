import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeInclineRange, decodeSpeed, encodeIncline, encodeSpeed } from '../src/infrastructure/ftmsCodec';
import { FtmsTreadmillLink } from '../src/infrastructure/ftmsTreadmillLink';

const viewOf = (...bytes: number[]) => new DataView(Uint8Array.from(bytes).buffer);

class FakeCharacteristic extends EventTarget {
  value?: DataView;
  readonly written: number[][] = [];

  constructor(private readonly readable: DataView = viewOf(0), private readonly answers = false) { super(); }

  async readValue() { return this.readable; }
  async startNotifications() { return this; }
  async writeValue(value: Uint8Array) {
    this.written.push([...value]);
    if (this.answers) this.notify(0x80, value[0] ?? 0, 0x01);
  }
  notify(...bytes: number[]) {
    this.value = viewOf(...bytes);
    this.dispatchEvent(new Event('characteristicvaluechanged'));
  }
}

function createTreadmill() {
  const characteristics = new Map([
    [0x2ad9, new FakeCharacteristic(undefined, true)],
    [0x2ad4, new FakeCharacteristic(viewOf(100, 0, 0x40, 0x06, 10, 0))],
    [0x2ad5, new FakeCharacteristic(viewOf(0, 0, 150, 0, 5, 0))],
    [0x2acd, new FakeCharacteristic()],
    [0x2ada, new FakeCharacteristic()],
  ]);
  const server = {
    connect: async () => server, disconnect: vi.fn(),
    getPrimaryService: async () => ({ getCharacteristic: async (uuid: number) => characteristics.get(uuid) }),
  };
  const device = Object.assign(new EventTarget(), { name: 'Gym', gatt: server });
  vi.stubGlobal('navigator', { bluetooth: { requestDevice: async () => device } });
  const events = { onSpeed: vi.fn(), onBeltStopped: vi.fn(), onDisconnected: vi.fn() };
  return { link: new FtmsTreadmillLink(), events, at: (uuid: number) => characteristics.get(uuid)! };
}

describe('ftmsCodec', () => {
  it('encodeSpeed_WithDecimalSpeed_UsesHundredthsLittleEndian', () => {
    expect([...encodeSpeed(8.5)]).toEqual([0x02, 0x52, 0x03]);
  });

  it('encodeIncline_WithDecline_UsesSignedTenths', () => {
    expect([...encodeIncline(-3)]).toEqual([0x03, 0xe2, 0xff]);
    expect(decodeInclineRange(viewOf(0xe2, 0xff, 150, 0)).min).toBe(-3);
  });

  it('decodeSpeed_WhenMoreDataFlagIsSet_ReturnsNull', () => {
    expect(decodeSpeed(viewOf(0, 0, 0x52, 0x03))).toBe(8.5);
    expect(decodeSpeed(viewOf(1, 0, 0x52, 0x03))).toBeNull();
  });
});

describe('FtmsTreadmillLink', () => {
  let treadmill: ReturnType<typeof createTreadmill>;
  beforeEach(() => { treadmill = createTreadmill(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('connect_WithFtmsTreadmill_RequestsControlAndReadsLimits', async () => {
    const connected = await treadmill.link.connect(treadmill.events);

    expect(connected).toEqual({ name: 'Gym', speedKmh: { min: 1, max: 16 }, inclinePercent: { min: 0, max: 15 } });
    expect(treadmill.at(0x2ad9).written).toEqual([[0x00]]);
  });

  it('start_AboveDeviceMaximum_ClampsAndRepeatsOnceBeltMoves', async () => {
    await treadmill.link.connect(treadmill.events);
    const speedAtMaximum = [0x02, 0x40, 0x06];
    const levelIncline = [0x03, 0, 0];

    await treadmill.link.start({ speedKmh: 25, inclinePercent: 0 });
    treadmill.at(0x2acd).notify(0, 0, 100, 0);
    await vi.waitFor(() => expect(treadmill.at(0x2ad9).written).toHaveLength(6));

    expect(treadmill.at(0x2ad9).written.slice(1)).toEqual(
      [[0x07], speedAtMaximum, levelIncline, speedAtMaximum, levelIncline]);
  });

  it('safetyKey_WhenPulled_ReportsBeltStop', async () => {
    await treadmill.link.connect(treadmill.events);

    treadmill.at(0x2ada).notify(0x03);

    expect(treadmill.events.onBeltStopped).toHaveBeenCalledOnce();
  });
});
