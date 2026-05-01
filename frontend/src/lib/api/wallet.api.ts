import api from './axios';

export const walletApi = {
  getBalance: () => api.get('/wallet/balance'),
  getTransactions: (page = 1, limit = 20) => api.get(`/transactions?page=${page}&limit=${limit}`),
  getAddress: () => api.get('/wallet/address'),
  getPrice: () => api.get('/wallet/price'),
  activate: () => api.post('/wallet/activate'),
};
