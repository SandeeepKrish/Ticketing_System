import api from './api';

const eesbService = {
  list: async (search = '') => {
    const { data } = await api.get('/eesb', { params: search ? { search } : undefined });
    return { entries: data.entries || [], nextNo: data.nextNo || 1 };
  },

  create: async (payload) => {
    const { data } = await api.post('/eesb', payload);
    return data.entry;
  },

  update: async (id, payload) => {
    const { data } = await api.put(`/eesb/${id}`, payload);
    return data.entry;
  },

  remove: async (id) => {
    const { data } = await api.delete(`/eesb/${id}`);
    return data;
  },
};

export default eesbService;
