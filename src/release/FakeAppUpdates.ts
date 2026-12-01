import { type ApkUpdate, type AppUpdates } from './AppUpdates';

/** Offers whatever update a test sets. */
export class FakeAppUpdates implements AppUpdates {
  available: ApkUpdate | null = null;

  async check(): Promise<ApkUpdate | null> {
    return this.available;
  }
}
