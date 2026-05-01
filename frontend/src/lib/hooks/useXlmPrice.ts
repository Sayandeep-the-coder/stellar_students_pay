import { useQuery } from '@tanstack/react-query';
import { walletApi } from '../api/wallet.api';

export const useXlmPrice = () => {
  return useQuery({
    queryKey: ['xlm-price'],
    queryFn: async () => {
      const res = await walletApi.getPrice();
      return res.data;
    },
    refetchInterval: 60000, // Refresh every minute
    staleTime: 30000,
  });
};
