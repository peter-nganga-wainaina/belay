import { useQuery } from '@tanstack/react-query';

import { useSignedInUser } from '@/auth/useSignedInUser';
import { useServices } from '@/services/ServicesContext';

export function useProfile() {
  const { profile } = useServices();
  const { id } = useSignedInUser();
  return useQuery({ queryKey: ['profile', id], queryFn: () => profile.getMine() });
}
