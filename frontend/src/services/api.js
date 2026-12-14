import axios from 'axios';
import frontendLogger from '../utils/logger';

const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

let toastRef = null;

export function setToastRef(ref) {
  toastRef = ref;
}

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    const msg = error.response?.data?.error || error.message || 'Error del servidor';
    const status = error.response?.status || 0;
    const url = error.config?.url || 'desconocida';
    const method = error.config?.method?.toUpperCase() || 'GET';

    // Registrar en el sistema de logs del frontend
    frontendLogger.error(`HTTP ${status}: ${msg}`, {
      type: 'Error HTTP (Axios)',
      component: 'API Interceptor',
      statusCode: status,
      stack: error.stack,
      response: error.response?.data ? JSON.stringify(error.response.data).substring(0, 500) : null,
      requestPayload: error.config?.data ? JSON.stringify(error.config.data).substring(0, 500) : null,
      endpoint: `${method} ${url}`,
    });

    if (status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    } else if (status === 403) {
      if (toastRef) toastRef.error('No autorizado para esta acción');
    } else if (status >= 400 && status < 500) {
      if (toastRef) toastRef.error(msg);
    } else if (status >= 500) {
      if (toastRef) toastRef.error('Error interno del servidor');
    }
    return Promise.reject(error);
  }
);

export default api;
