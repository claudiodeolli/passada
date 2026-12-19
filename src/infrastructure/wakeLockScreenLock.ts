import type { ScreenLock } from '../application/ports';

export class WakeLockScreenLock implements ScreenLock {
  private isWanted = false;
  private sentinel: WakeLockSentinel | null = null;

  constructor() {
    document.addEventListener('visibilitychange', () => void this.request());
  }

  acquire(): void {
    this.isWanted = true;
    void this.request();
  }

  release(): void {
    this.isWanted = false;
    void this.sentinel?.release();
    this.sentinel = null;
  }

  /** The system drops the lock whenever the app is hidden, so it is requested again on return. */
  private async request(): Promise<void> {
    const isHeld = this.sentinel !== null && !this.sentinel.released;
    if (!this.isWanted || isHeld || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (this.isWanted) this.sentinel = sentinel;
      else await sentinel.release();
    } catch (error) {
      console.warn('Screen wake lock refused', error);
    }
  }
}
