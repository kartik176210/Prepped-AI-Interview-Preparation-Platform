import axios from 'axios';

// Set VITE_API_URL in your frontend .env (see .env.example) when deploying.
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('prepped_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Small helper to surface a friendly error message from any axios error
export function apiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error || 'Something went wrong. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
