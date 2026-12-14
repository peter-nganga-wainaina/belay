export type UpdateReach = 'reaches-installed-apps' | 'needs-new-release';

type Fingerprints = {
  update: string;
  releasedApp: string;
  /** The released version's fingerprint, worked out again in the place the update is made. Slow. */
  recomputeReleased: () => string;
};

/**
 * Whether phones with the released app will take an update. They silently ignore one with a
 * different fingerprint, which is right after a native change and a fault in our setup otherwise.
 * Throws for the fault: the released code itself no longer gives the released app's fingerprint.
 */
export function updateReach({ update, releasedApp, recomputeReleased }: Fingerprints): UpdateReach {
  if (!update || !releasedApp) throw new Error('No fingerprint to compare.');
  if (update === releasedApp) return 'reaches-installed-apps';

  const recomputed = recomputeReleased();
  if (recomputed === releasedApp) return 'needs-new-release';
  throw new Error(
    `The released app has fingerprint ${releasedApp}, but its code gives ${recomputed} here. ` +
      'Updates are made with different settings from the release (files or variables), so ' +
      'installed apps would ignore them.',
  );
}
