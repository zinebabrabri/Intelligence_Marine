import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error?.message ??
      error.response?.data?.detail?.[0]?.msg ??
      error.message ??
      "Une erreur est survenue";
    const code = error.response?.data?.error?.code ?? "UNKNOWN_ERROR";
    const status = error.response?.status ?? 500;
    return Promise.reject({ message, code, status, original: error });
  },
);

export default api;
export { API_URL };
