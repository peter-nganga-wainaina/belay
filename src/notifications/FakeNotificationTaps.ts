import { type NotificationTaps } from './NotificationTaps';

/** Taps in memory: `tap()` stands in for the user tapping a notification. */
export class FakeNotificationTaps implements NotificationTaps {
  private readonly listeners = new Set<(data: unknown) => void>();

  subscribe(onTap: (data: unknown) => void): () => void {
    this.listeners.add(onTap);
    return () => this.listeners.delete(onTap);
  }

  tap(data: unknown): void {
    this.listeners.forEach((listener) => listener(data));
  }
}
