import { FakeAuthService } from '../FakeAuthService';
import { describeAuthContract } from '../testing/authContract';

const EMAIL_COOLDOWN_MS = 60_000;

let latest: FakeAuthService;
// A hand-moved clock, so the cooldown test is instant and never flaky.
let clockMs = 0;

describeAuthContract('FakeAuthService', {
  createService: () =>
    (latest = new FakeAuthService({ emailCooldownMs: EMAIL_COOLDOWN_MS, now: () => clockMs })),
  readLatestCode: async (email) => latest.latestCodeSentTo(email),
  waitForEmailCooldown: async () => {
    clockMs += EMAIL_COOLDOWN_MS;
  },
});
