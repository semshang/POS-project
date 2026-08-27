import axiosLib from 'axios';
import * as SecureStore from 'expo-secure-store';

// Single source of truth for the API origin. Configure via EXPO_PUBLIC_API_URL
// in apps/mobile/.env (inlined at bundle time by Expo). There is deliberately
// no hardcoded host in app code — dev LAN IPs belong in .env, never in source.
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

export const getApiBaseUrl = () => BASE_URL;

// Builds a full URL for server-hosted assets (e.g. uploaded images stored as
// relative paths like "/uploads/menu/x.jpeg").
export const assetUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const apiClient = axiosLib.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 15000, // Increased timeout slightly for slower networks
});

apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    if (__DEV__) {
      console.log('[NETWORK ERROR]', 'URL:', error.config?.url, 'Message:', error.message);
    }

    // Handle 401s centrally
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('userToken');
      if (__DEV__) console.log('[AUTH ERROR] 401 Unauthorized - Token cleared');
    }

    return Promise.reject(error);
  }
);
