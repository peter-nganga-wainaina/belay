import { type Haptics } from './Haptics';

export class FakeHaptics implements Haptics {
  successes = 0;

  success(): void {
    this.successes += 1;
  }
}
