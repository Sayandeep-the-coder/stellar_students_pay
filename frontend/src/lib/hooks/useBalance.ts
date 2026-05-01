import { useQuery } from '@tanstack/react-query';
import { walletApi } from '../api/wallet.api';

import { useAuthStore } from '../stores/auth.store';

export const useBalance = () => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ['balance', user?.stellarId],
    queryFn: async () => {
      const res = await walletApi.getBalance();
      return res.data;
    },
    enabled: !!user?.stellarId,
    refetchInterval: 30000, 
    staleTime: 10000,
  });
};
