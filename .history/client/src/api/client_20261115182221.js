import axios from "axios";

const TOKEN_KEY = "anoora_admin_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
});

// Before every request: attach the token if we have one
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// After every response: if the token was rejected, log out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === "/auth/login";
    const hadToken = Boolean(getToken());

    if (error.response?.status === 401 && hadToken && !isLoginRequest) {
      clearToken();
      if (window.location.pathname !== "/admin/login") {
        window.location.assign("/admin/login");
      }
    }
    return Promise.reject(error);
  },
);

export default api;
