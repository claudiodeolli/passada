import { decodeResponse, type Command } from './ftmsCodec';
import type { GattCharacteristic } from './webBluetooth';

const RESPONSE_TIMEOUT_MILLISECONDS = 4000;

const toHex = (opCode: number) => `0x${opCode.toString(16).padStart(2, '0')}`;

/** FTMS accepts one procedure at a time, so each command waits for the previous response. */
export class FtmsControlPoint {
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly characteristic: GattCharacteristic) {}

  async open(): Promise<void> {
    await this.characteristic.startNotifications();
  }

  send(command: Command): Promise<void> {
    const result = this.queue.then(() => this.writeAndConfirm(command));
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async writeAndConfirm(command: Command): Promise<void> {
    const confirmation = this.waitForResponse(command[0] ?? 0);
    await Promise.all([this.characteristic.writeValue(command), confirmation]);
  }

  private waitForResponse(opCode: number): Promise<void> {
    const { characteristic } = this;
    return new Promise((resolve, reject) => {
      const stopWaiting = () => {
        clearTimeout(timeout);
        characteristic.removeEventListener('characteristicvaluechanged', handleResponse);
      };
      const handleResponse = () => {
        const response = characteristic.value && decodeResponse(characteristic.value);
        if (!response || response.opCode !== opCode) return;
        stopWaiting();
        if (response.isSuccess) resolve();
        else reject(new Error(`Treadmill refused command ${toHex(opCode)}`));
      };
      const timeout = setTimeout(() => {
        stopWaiting();
        reject(new Error(`Treadmill did not answer command ${toHex(opCode)}`));
      }, RESPONSE_TIMEOUT_MILLISECONDS);
      characteristic.addEventListener('characteristicvaluechanged', handleResponse);
    });
  }
}
