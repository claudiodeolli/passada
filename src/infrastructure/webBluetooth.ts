/** Minimal Web Bluetooth surface; TypeScript's DOM library does not include it. */
export interface GattCharacteristic extends EventTarget {
  readonly value?: DataView;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
  startNotifications(): Promise<unknown>;
}

export interface GattService {
  getCharacteristic(uuid: number): Promise<GattCharacteristic>;
}

export interface GattServer {
  connect(): Promise<GattServer>;
  disconnect(): void;
  getPrimaryService(uuid: number): Promise<GattService>;
}

export interface GattDevice extends EventTarget {
  readonly name?: string;
  readonly gatt: GattServer;
}

export interface WebBluetooth {
  requestDevice(options: { filters: { services: number[] }[] }): Promise<GattDevice>;
}
