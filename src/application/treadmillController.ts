import { signal } from '@preact/signals';
import type { ConnectedTreadmill, TreadmillLink, TreadmillTarget } from './ports';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

const PICKER_DISMISSED = 'NotFoundError';

export class TreadmillController {
  readonly status = signal<ConnectionStatus>('disconnected');
  readonly device = signal<ConnectedTreadmill | null>(null);
  readonly reportedSpeedKmh = signal<number | null>(null);
  readonly hasFailure = signal(false);
  private notifyBeltStopped: () => void = () => undefined;

  constructor(private readonly link: TreadmillLink) {}

  get isSupported(): boolean {
    return this.link.isSupported();
  }

  onBeltStopped(listener: () => void): void {
    this.notifyBeltStopped = listener;
  }

  async connect(): Promise<void> {
    this.status.value = 'connecting';
    this.hasFailure.value = false;
    try {
      this.device.value = await this.link.connect({
        onSpeed: (speedKmh) => { this.reportedSpeedKmh.value = speedKmh; },
        onBeltStopped: () => this.notifyBeltStopped(),
        onDisconnected: () => this.markDisconnected(),
      });
      this.status.value = 'connected';
    } catch (error) {
      console.error('Treadmill connection failed', error);
      this.disconnect();
      this.hasFailure.value = !(error instanceof Error && error.name === PICKER_DISMISSED);
    }
  }

  disconnect(): void {
    this.link.disconnect();
    this.markDisconnected();
  }

  start(target: TreadmillTarget): void {
    this.send(() => this.link.start(target));
  }

  setTarget(target: TreadmillTarget): void {
    this.send(() => this.link.setTarget(target));
  }

  pause(): void {
    this.send(() => this.link.pause());
  }

  stop(): void {
    this.send(() => this.link.stop());
  }

  private send(command: () => Promise<void>): void {
    if (this.status.value !== 'connected') return;
    command()
      .then(() => { this.hasFailure.value = false; })
      .catch((error: unknown) => {
        console.error('Treadmill command failed', error);
        this.hasFailure.value = true;
      });
  }

  private markDisconnected(): void {
    this.status.value = 'disconnected';
    this.device.value = null;
    this.reportedSpeedKmh.value = null;
  }
}
