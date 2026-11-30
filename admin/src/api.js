import axios from 'axios';

const TOKEN_KEY = 'portfolio_admin_token';

export const auth = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  set(token) { localStorage.setItem(TOKEN_KEY, token); },
  clear() { localStorage.removeItem(TOKEN_KEY); },
};

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 20000 });

api.interceptors.request.use((config) => {
  if (auth.token) config.headers.Authorization = `Bearer ${auth.token}`;
  return config;
});

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      auth.clear();
      onUnauthorized();
    }
    return Promise.reject(err);
  },
);

export function errorText(err) {
  return err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'Server javob bermadi' : "Server bilan aloqa yo'q");
}
