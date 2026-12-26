import axios from 'axios';
import { API_URL, IS_DEMO } from './mode';
import { siteStorage } from './siteStorage';

const answerInTheBrowser = async (config) => (await import('../demo')).demoAdapter(config);

const api = axios.create(IS_DEMO ? { adapter: answerInTheBrowser } : { baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = siteStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      siteStorage.removeItem('token');
      siteStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export default api;
