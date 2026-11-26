import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** True when the user has asked their device for less motion. */
export function useReducedMotion(): boolean {
  const [isReduced, setIsReduced] = useState(false);
  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (isMounted) setIsReduced(value);
      })
      // If the setting can't be read, keep the default rather than fail the screen.
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setIsReduced);
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);
  return isReduced;
}

/** The native driver isn't available on web, where Animated falls back to JavaScript. */
export const USE_NATIVE_DRIVER = Platform.OS !== 'web';
