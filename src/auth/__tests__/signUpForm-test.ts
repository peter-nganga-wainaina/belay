import { validateSignUp } from '../signUpForm';

const valid = { name: 'Alex', email: 'alex@example.com', password: 'correct-horse-battery' };

describe('validateSignUp', () => {
  test('a complete form has no problems', () => {
    expect(validateSignUp(valid)).toEqual({});
  });

  test('a blank name is a problem', () => {
    expect(validateSignUp({ ...valid, name: '   ' })).toHaveProperty('name');
  });

  test('a name over 50 characters is a problem', () => {
    expect(validateSignUp({ ...valid, name: 'a'.repeat(51) })).toHaveProperty('name');
  });

  test('an email without an @ and a domain is a problem', () => {
    expect(validateSignUp({ ...valid, email: 'alex' })).toHaveProperty('email');
    expect(validateSignUp({ ...valid, email: 'alex@' })).toHaveProperty('email');
  });

  test('a password under 10 characters is a problem', () => {
    expect(validateSignUp({ ...valid, password: '123456789' })).toHaveProperty('password');
  });

  test('every problem is reported at once', () => {
    expect(Object.keys(validateSignUp({ name: '', email: '', password: '' })).sort()).toEqual([
      'email',
      'name',
      'password',
    ]);
  });
});
