import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  timeout: 15000,
});

// Interceptor para adicionar o Token em cada requisição
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para lidar com erro 401 (sessão expirada / token inválido)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isLoginRequest = url.includes('/usuario/login');
    const isAuthPage =
      window.location.pathname === '/login' ||
      window.location.pathname === '/demonstracao';

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem('token');
      sessionStorage.clear();
      if (!isAuthPage) {
        window.location.href = '/login?expired=1';
      }
    }

    return Promise.reject(error);
  }
);

export default api;