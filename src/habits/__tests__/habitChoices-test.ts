import { DEFAULT_OTHER_MINUTES, lengthChoiceFor, OTHER_LENGTH } from '../habitChoices';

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
