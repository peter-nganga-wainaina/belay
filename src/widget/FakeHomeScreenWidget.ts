import { type HomeScreenWidget } from './HomeScreenWidget';

/** Counts refreshes, for tests. Available unless told otherwise, so Settings shows its page. */
export class FakeHomeScreenWidget implements HomeScreenWidget {
  refreshCount = 0;
  constructor(readonly isAvailable = true) {}
  async refresh(): Promise<void> {
    this.refreshCount += 1;
  }
}
