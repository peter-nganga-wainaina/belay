import { FakeLiveUpdates } from '../FakeLiveUpdates';
import { refreshOnChange } from '../refreshOnChange';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function setUp() {
  const live = new FakeLiveUpdates();
  const refresh = jest.fn();
  const stop = refreshOnChange(live, refresh, 300);
  return { live, refresh, stop };
}

test('a burst of changes refreshes once, after a short pause', () => {
  const { live, refresh } = setUp();

  live.emit();
  live.emit();
  live.emit();

  expect(refresh).not.toHaveBeenCalled();
  jest.advanceTimersByTime(300);
  expect(refresh).toHaveBeenCalledTimes(1);
});

test('changes far apart each refresh', () => {
  const { live, refresh } = setUp();

  live.emit();
  jest.advanceTimersByTime(300);
  live.emit();
  jest.advanceTimersByTime(300);

  expect(refresh).toHaveBeenCalledTimes(2);
});

test('after stopping, nothing refreshes, not even a change already waiting', () => {
  const { live, refresh, stop } = setUp();
  live.emit();

  stop();
  live.emit();
  jest.advanceTimersByTime(1_000);

  expect(refresh).not.toHaveBeenCalled();
});
