import api from './axios';

export const federationApi = {
  resolve: (stellarId: string) => api.get(`/federation?q=${stellarId}&type=name`),
};
