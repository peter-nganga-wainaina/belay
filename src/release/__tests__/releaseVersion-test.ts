import { isNewerVersion, releaseFromTag } from '../releaseVersion';

describe('releaseFromTag', () => {
  test('a tag of v plus the app version is a full release', () => {
    expect(releaseFromTag('v1.1.0', '1.1.0')).toEqual({ version: '1.1.0', isPrerelease: false });
  });

  test('a suffix after the version marks a pre-release', () => {
    expect(releaseFromTag('v1.1.0-rc.1', '1.1.0')).toEqual({
      version: '1.1.0',
      isPrerelease: true,
    });
  });

  test("a tag that doesn't match the app version is refused", () => {
    expect(() => releaseFromTag('v1.2.0', '1.1.0')).toThrow(/1\.2\.0.*1\.1\.0/);
  });

  test('a tag that is not v and a version is refused', () => {
    expect(() => releaseFromTag('release-1', '1.1.0')).toThrow();
    expect(() => releaseFromTag('v1.1.0.4', '1.1.0')).toThrow();
  });
});

describe('isNewerVersion', () => {
  test('a higher version is newer', () => {
    expect(isNewerVersion('1.2.0', '1.1.9')).toBe(true);
    expect(isNewerVersion('2.0.0', '1.9.9')).toBe(true);
    expect(isNewerVersion('1.1.1', '1.1.0')).toBe(true);
  });

  test('versions compare as numbers, not text', () => {
    expect(isNewerVersion('1.10.0', '1.9.0')).toBe(true);
  });

  test('a higher major version wins over any minor version', () => {
    expect(isNewerVersion('2.0.0', '1.10.0')).toBe(true);
    expect(isNewerVersion('1.10.0', '2.0.0')).toBe(false);
  });

  test('the same or a lower version is not newer', () => {
    expect(isNewerVersion('1.1.0', '1.1.0')).toBe(false);
    expect(isNewerVersion('1.0.9', '1.1.0')).toBe(false);
  });

  test('a leading v, as on a release tag, is allowed', () => {
    expect(isNewerVersion('v1.2.0', '1.1.0')).toBe(true);
  });

  test('something that is not a version is refused', () => {
    expect(() => isNewerVersion('latest', '1.1.0')).toThrow();
  });
});
