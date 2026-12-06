import { useQuery } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

/** The partner's shared habits and to-dos for their day, or null without a partner. */
export function usePartnerDay() {
  const { partnerDay } = useServices();
  const { id } = useSignedInUser();
  return useQuery({
    queryKey: ['partner-day', id],
    queryFn: () => partnerDay.load(new Date()),
  });
}
