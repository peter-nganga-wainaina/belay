import { useEffect } from 'react';

import { usePartnership } from '@/partnership/usePartnership';
import { useServices } from '@/services/ServicesContext';

import { registerThisPhone } from './thisPhone';

/** While signed in, registers this phone for pushes once the user has a partner to get them from. */
export function usePushRegistration(): void {
  const { reminders, pushToken, pushTokens } = useServices();
  const partnership = usePartnership().data;
  const isPartnered = partnership?.status === 'partnered';

  useEffect(() => {
    if (!isPartnered) return;
    registerThisPhone({ notifications: reminders, pushToken, pushTokens }, { isPartnered }).catch(
      (error: unknown) => console.error('Could not register this phone for pushes', error),
    );
  }, [isPartnered, reminders, pushToken, pushTokens]);
}
