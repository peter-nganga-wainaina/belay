import { normaliseInviteCode } from '../inviteCode';

describe('normaliseInviteCode', () => {
  test.each([
    ['K7QM-2XPA', 'K7QM-2XPA'],
    ['k7qm-2xpa', 'K7QM-2XPA'],
    ['K7QM 2XPA', 'K7QM-2XPA'],
    ['K7QM2XPA', 'K7QM-2XPA'],
    ['  k7qm - 2xpa ', 'K7QM-2XPA'],
  ])('reads %p as %p', (typed, expected) => {
    expect(normaliseInviteCode(typed)).toBe(expected);
  });

  test('leaves a code of the wrong length as typed, cleaned, so it simply matches nothing', () => {
    expect(normaliseInviteCode('k7q-m')).toBe('K7QM');
  });
});
