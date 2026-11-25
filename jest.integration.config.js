// Integration tests run in Node against the local Supabase stack (`npx supabase start`).
// They live apart from the unit tests so `npm test` stays fast and needs no Docker.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/integration/**/*.integration.ts'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
  globalSetup: '<rootDir>/integration/globalSetup.ts',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  // Real network calls and emails are slower than unit tests.
  testTimeout: 20000,
};
