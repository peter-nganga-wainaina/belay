import { activitySentence, timeAgo } from '../activityText';
import { type ActivityEntry } from '../Together';

const entry = (overrides: Partial<ActivityEntry>): ActivityEntry => ({
  id: 'a',
  by: 'partner',
  kind: 'habit_done',
  text: 'Read',
  at: new Date(),
  hearted: false,
  ...overrides,
});

describe('activitySentence', () => {
  test.each([
    ['habit_done', 'Read', 'did “Read”'],
    ['all_habits_done', null, 'did every habit for the day'],
    ['step_done', 'Pick dates', 'reached camp “Pick dates”'],
    ['goal_done', 'Plan a trip', 'reached the summit of “Plan a trip”'],
    ['task_done', 'Book dentist', 'ticked off “Book dentist”'],
  ] as const)('%s reads as "%s"', (kind, text, sentence) => {
    expect(activitySentence(entry({ kind, text }), 'Sam')).toEqual({ who: 'Sam', what: sentence });
  });

  test('the user’s own entries say You', () => {
    expect(activitySentence(entry({ by: 'me' }), 'Sam').who).toBe('You');
  });

  test('a nudge or cheer names the other person from each side', () => {
    expect(activitySentence(entry({ by: 'me', kind: 'nudge', text: null }), 'Sam')).toEqual({
      who: 'You',
      what: 'nudged Sam',
    });
    expect(activitySentence(entry({ by: 'partner', kind: 'nudge', text: null }), 'Sam')).toEqual({
      who: 'Sam',
      what: 'nudged you',
    });
    expect(activitySentence(entry({ by: 'partner', kind: 'cheer', text: null }), 'Sam')).toEqual({
      who: 'Sam',
      what: 'sent you a cheer',
    });
    expect(activitySentence(entry({ by: 'me', kind: 'cheer', text: null }), 'Sam').what).toBe(
      'sent Sam a cheer',
    );
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-03-10T12:00:00Z');
  const before = (ms: number) => new Date(now.getTime() - ms);
  const MINUTE = 60_000;

  test.each([
    [0, 'Just now'],
    [59_000, 'Just now'],
    [MINUTE, '1 min ago'],
    [45 * MINUTE, '45 min ago'],
    [60 * MINUTE, '1 h ago'],
    [23 * 60 * MINUTE, '23 h ago'],
    [24 * 60 * MINUTE, '1 day ago'],
    [3 * 24 * 60 * MINUTE, '3 days ago'],
  ])('%p ms before now reads as %p', (ms, label) => {
    expect(timeAgo(before(ms), now)).toBe(label);
  });

  test('a time slightly ahead (another device’s clock) reads as just now', () => {
    expect(timeAgo(new Date(now.getTime() + 5000), now)).toBe('Just now');
  });
});
