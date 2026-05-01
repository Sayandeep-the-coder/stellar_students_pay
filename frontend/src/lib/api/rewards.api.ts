import api from './axios';

export const rewardsApi = {
  getHistory: () => api.get('/rewards'),
  getSummary: () => api.get('/rewards/summary'),
  getLeaderboard: (college?: string) => api.get(`/rewards/leaderboard${college ? `?college=${college}` : ''}`),
};
