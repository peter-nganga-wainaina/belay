import {
  DEFAULT_OTHER_MINUTES,
  lengthChoiceFor,
  OTHER_LENGTH,
  stepTimesPerWeek,
  timesPerWeekLabel,
} from '../habitChoices';

describe('lengthChoiceFor', () => {
  test('a habit with no length picks Any length', () => {
    expect(lengthChoiceFor(null)).toEqual({ choice: null, otherMinutes: DEFAULT_OTHER_MINUTES });
  });

  test('a length that has its own chip picks that chip', () => {
    expect(lengthChoiceFor(60)).toEqual({ choice: 60, otherMinutes: 60 });
  });

  test('any other length picks Other, set to that length', () => {
    expect(lengthChoiceFor(45)).toEqual({ choice: OTHER_LENGTH, otherMinutes: 45 });
  });
});

describe('stepTimesPerWeek', () => {
  test('goes up and down by one', () => {
    expect(stepTimesPerWeek(3, 1)).toBe(4);
    expect(stepTimesPerWeek(3, -1)).toBe(2);
  });

  test('stops at once a week and at six times a week', () => {
    expect(stepTimesPerWeek(1, -1)).toBe(1);
    expect(stepTimesPerWeek(6, 1)).toBe(6);
  });
});

describe('timesPerWeekLabel', () => {
  test.each([
    [1, '1 time a week'],
    [4, '4 times a week'],
  ])('%i reads "%s"', (times, label) => {
    expect(timesPerWeekLabel(times)).toBe(label);
  });
});
