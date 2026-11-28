import { type LiveUpdates } from './LiveUpdates';

/** LiveUpdates for tests: nothing happens until a test calls emit(). */
export class FakeLiveUpdates implements LiveUpdates {
  private readonly listeners = new Set<() => void>();

  subscribe(onChange: () => void): () => void {
    this.listeners.add(onChange);
    return () => this.listeners.delete(onChange);
  }

  /** Plays a change arriving from the server. */
  emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}
