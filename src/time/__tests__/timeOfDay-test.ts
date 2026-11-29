import { isTimeOfDay, lengthLabel, stepLength, stepTime } from '../timeOfDay';

describe('stepTime', () => {
  test('moves the hour by one, wrapping around midnight', () => {
    expect(stepTime('19:30', 'hour', 1)).toBe('20:30');
    expect(stepTime('23:30', 'hour', 1)).toBe('00:30');
    expect(stepTime('00:30', 'hour', -1)).toBe('23:30');
  });

  test('moves the minutes by five without touching the hour', () => {
    expect(stepTime('19:30', 'minute', 1)).toBe('19:35');
    expect(stepTime('19:55', 'minute', 1)).toBe('19:00');
    expect(stepTime('19:00', 'minute', -1)).toBe('19:55');
  });

  test('snaps minutes that are off the five-minute grid onto it', () => {
    expect(stepTime('07:32', 'minute', 1)).toBe('07:35');
    expect(stepTime('07:32', 'minute', -1)).toBe('07:30');
  });
});

describe('lengthLabel', () => {
  test.each([
    [5, '5 min'],
    [45, '45 min'],
    [60, '1 hr'],
    [90, '1 hr 30'],
    [125, '2 hr 5'],
  ])('%i minutes reads "%s"', (minutes, label) => {
    expect(lengthLabel(minutes)).toBe(label);
  });
});

describe('stepLength', () => {
  test('moves by an hour or by five minutes', () => {
    expect(stepLength(90, 'hour', 1)).toBe(150);
    expect(stepLength(90, 'minute', -1)).toBe(85);
  });

  test('wraps the minutes within the hour', () => {
    expect(stepLength(115, 'minute', 1)).toBe(60);
  });

  test('never drops below five minutes', () => {
    expect(stepLength(30, 'hour', -1)).toBe(30);
    expect(stepLength(5, 'minute', -1)).toBe(55);
    expect(stepLength(55, 'minute', 1)).toBe(5);
  });

  test('never goes past eight hours', () => {
    expect(stepLength(450, 'hour', 1)).toBe(450);
    expect(stepLength(480, 'minute', 1)).toBe(480);
  });
});

describe('isTimeOfDay', () => {
  test.each(['00:00', '07:05', '23:59'])('%s is a time', (text) =>
    expect(isTimeOfDay(text)).toBe(true),
  );

  test.each(['24:00', '7:05', '12:60', '12:00:00', ''])('"%s" is not', (text) =>
    expect(isTimeOfDay(text)).toBe(false),
  );
});
