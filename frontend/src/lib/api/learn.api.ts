import api from './axios';

export const learnApi = {
  getModules: () => api.get('/learn/modules'),
  completeModule: (moduleId: string) => api.post('/learn/complete', { moduleId }),
};
