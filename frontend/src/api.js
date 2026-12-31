import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export const api = axios.create({
  baseURL: API_BASE,
});

// Attach the JWT access token (if any) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Try to refresh the access token once on 401.
let refreshing = null;
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status !== 401 || original._retry) {
      return Promise.reject(err);
    }
    const refresh = localStorage.getItem("refresh_token");
    if (!refresh) return Promise.reject(err);

    original._retry = true;
    try {
      if (!refreshing) {
        refreshing = axios.post(`${API_BASE}/auth/token/refresh/`, {
          refresh,
        });
      }
      const { data } = await refreshing;
      refreshing = null;
      localStorage.setItem("access_token", data.access);
      original.headers.Authorization = `Bearer ${data.access}`;
      return api(original);
    } catch (e) {
      refreshing = null;
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      return Promise.reject(err);
    }
  }
);
