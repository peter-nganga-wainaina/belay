import { updateReach } from '../updateReach';

const neverAsked = () => {
  throw new Error('The released version should not need rebuilding');
};

describe('updateReach', () => {
  it('reaches installed apps when the update matches the released app', () => {
    expect(
      updateReach({ update: 'same', releasedApp: 'same', recomputeReleased: neverAsked }),
    ).toBe('reaches-installed-apps');
  });

  it('needs a new release when the native code has changed since the released app', () => {
    expect(updateReach({ update: 'new', releasedApp: 'old', recomputeReleased: () => 'old' })).toBe(
      'needs-new-release',
    );
  });

  it('fails when even the released code would not match the released app', () => {
    expect(() =>
      updateReach({
        update: 'without-firebase',
        releasedApp: 'with-firebase',
        recomputeReleased: () => 'without-firebase',
      }),
    ).toThrow(/with-firebase.*without-firebase/s);
  });

  it.each([
    ['update', { update: '', releasedApp: 'a' }],
    ['released app', { update: 'a', releasedApp: '' }],
  ])('fails when the %s has no fingerprint', (_, fingerprints) => {
    expect(() => updateReach({ ...fingerprints, recomputeReleased: neverAsked })).toThrow(
      /no fingerprint/i,
    );
  });
});
