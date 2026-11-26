import { chooseTimeZone } from '../timeZone';

describe('chooseTimeZone', () => {
  test('uses the first valid IANA zone', () => {
    expect(chooseTimeZone(['America/New_York', 'Europe/London'])).toBe('America/New_York');
  });

  test('skips missing and unrecognised zones', () => {
    expect(chooseTimeZone([null, undefined, 'Not/A_Zone', 'Asia/Tokyo'])).toBe('Asia/Tokyo');
  });

  test('falls back to UTC when the device offers nothing usable', () => {
    expect(chooseTimeZone([null, 'GMT+3:30?'])).toBe('UTC');
  });
});
