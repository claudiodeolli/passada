import type { ConnectedTreadmill, TreadmillEvents, TreadmillLink, TreadmillTarget } from '../application/ports';
import type { NumberRange } from '../domain/paceType';
import { clamp } from '../domain/treadmill';
import {
  decodeInclineRange, decodeSpeed, decodeSpeedRange, encodeIncline, encodePause, encodeRequestControl, encodeSpeed,
  encodeStart, encodeStop, FTMS_UUID, isStopStatus, type Command,
} from './ftmsCodec';
import { FtmsControlPoint } from './ftmsControlPoint';
import type { GattDevice, GattService, WebBluetooth } from './webBluetooth';

type SupportedRanges = Omit<ConnectedTreadmill, 'name'>;

export class FtmsTreadmillLink implements TreadmillLink {
  private device: GattDevice | null = null;
  private controlPoint: FtmsControlPoint | null = null;
  private ranges: SupportedRanges = { speedKmh: null, inclinePercent: null };
  private pendingTarget: TreadmillTarget | null = null;
  private isBeltMoving = false;

  isSupported(): boolean {
    return this.bluetooth !== undefined;
  }

  async connect(events: TreadmillEvents): Promise<ConnectedTreadmill> {
    if (!this.bluetooth) throw new Error('Web Bluetooth is not available in this browser');
    const device = await this.bluetooth.requestDevice({ filters: [{ services: [FTMS_UUID.service] }] });
    this.device = device;
    device.addEventListener('gattserverdisconnected', () => this.handleDisconnection(events), { once: true });
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(FTMS_UUID.service);
    this.controlPoint = new FtmsControlPoint(await service.getCharacteristic(FTMS_UUID.controlPoint));
    await this.controlPoint.open();
    await this.send(encodeRequestControl());
    this.ranges = await this.readRanges(service);
    await this.subscribe(service, events);
    return { name: device.name ?? '', ...this.ranges };
  }

  async start(target: TreadmillTarget): Promise<void> {
    this.pendingTarget = target;
    await this.send(encodeStart());
    await this.sendTarget(target);
  }

  async setTarget(target: TreadmillTarget): Promise<void> {
    if (!this.isBeltMoving) this.pendingTarget = target;
    await this.sendTarget(target);
  }

  async pause(): Promise<void> {
    this.pendingTarget = null;
    await this.send(encodePause());
  }

  async stop(): Promise<void> {
    this.pendingTarget = null;
    await this.send(encodeStop());
  }

  disconnect(): void {
    this.device?.gatt.disconnect();
    this.device = null;
  }

  private get bluetooth(): WebBluetooth | undefined {
    return (navigator as Navigator & { bluetooth?: WebBluetooth }).bluetooth;
  }

  private async send(command: Command): Promise<void> {
    if (!this.controlPoint) throw new Error('Treadmill is not connected');
    await this.controlPoint.send(command);
  }

  private async sendTarget({ speedKmh, inclinePercent }: TreadmillTarget): Promise<void> {
    const { speedKmh: speedRange, inclinePercent: inclineRange } = this.ranges;
    await this.send(encodeSpeed(speedRange ? clamp(speedKmh, speedRange) : speedKmh));
    if (inclineRange) await this.send(encodeIncline(clamp(inclinePercent, inclineRange)));
  }

  private handleDisconnection(events: TreadmillEvents): void {
    this.controlPoint = null;
    this.pendingTarget = null;
    this.isBeltMoving = false;
    events.onDisconnected();
  }

  private async readRanges(service: GattService): Promise<SupportedRanges> {
    return {
      speedKmh: await this.readRange(service, FTMS_UUID.speedRange, decodeSpeedRange),
      inclinePercent: await this.readRange(service, FTMS_UUID.inclineRange, decodeInclineRange),
    };
  }

  private async readRange(
    service: GattService, uuid: number, decode: (data: DataView) => NumberRange,
  ): Promise<NumberRange | null> {
    try {
      const characteristic = await service.getCharacteristic(uuid);
      return decode(await characteristic.readValue());
    } catch (error) {
      console.warn(`Treadmill does not report characteristic 0x${uuid.toString(16)}`, error);
      return null;
    }
  }

  private async subscribe(service: GattService, events: TreadmillEvents): Promise<void> {
    await this.listen(service, FTMS_UUID.treadmillData, (data) => this.handleTelemetry(data, events));
    await this.listen(service, FTMS_UUID.machineStatus, (data) => {
      if (isStopStatus(data)) this.handleBeltStop(events);
    });
  }

  private async listen(service: GattService, uuid: number, handle: (data: DataView) => void): Promise<void> {
    try {
      const characteristic = await service.getCharacteristic(uuid);
      characteristic.addEventListener('characteristicvaluechanged', () => {
        if (characteristic.value) handle(characteristic.value);
      });
      await characteristic.startNotifications();
    } catch (error) {
      console.warn(`Treadmill does not notify characteristic 0x${uuid.toString(16)}`, error);
    }
  }

  private handleTelemetry(data: DataView, events: TreadmillEvents): void {
    const speedKmh = decodeSpeed(data);
    if (speedKmh === null) return;
    events.onSpeed(speedKmh);
    if (speedKmh > 0) this.handleBeltMovement();
    else if (this.isBeltMoving) this.handleBeltStop(events);
  }

  /** Many treadmills ignore a target sent during their own start-up countdown, so it is repeated once the belt moves. */
  private handleBeltMovement(): void {
    if (this.isBeltMoving) return;
    this.isBeltMoving = true;
    const target = this.pendingTarget;
    this.pendingTarget = null;
    if (target) this.sendTarget(target).catch((error: unknown) => console.error('Could not repeat target', error));
  }

  private handleBeltStop(events: TreadmillEvents): void {
    this.isBeltMoving = false;
    this.pendingTarget = null;
    events.onBeltStopped();
  }
}
