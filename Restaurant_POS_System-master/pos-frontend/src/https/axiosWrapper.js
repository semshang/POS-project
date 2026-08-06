import axios from "axios";
import store from "../redux/store";
import { removeUser } from "../redux/slices/userSlice";

const defaultHeader = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

export const axiosWrapper = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  withCredentials: true,
  timeout: 10000,
  headers: { ...defaultHeader, "Bypass-Tunnel-Reminder": "true" },
});

axiosWrapper.interceptors.request.use((config) => {
  const token = localStorage.getItem("paradise_inn_token");
  if (token) {
    if (config.headers.set) {
      config.headers.set("Authorization", `Bearer ${token}`);
    } else {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

axiosWrapper.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.error("Axios Interceptor Caught 401 Unauthorized from URL:", error.config?.url);
      localStorage.removeItem("paradise_inn_token");
      store.dispatch(removeUser());
      // window.location.href redirects cause infinite loops in Capacitor apps
      // Let React Router handle the redirect instead (e.g. via useLoadData hook)
    }
    return Promise.reject(error);
  }
);
