import axiosLib from 'axios';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';

// Maintain a list of fallback URLs to try
const FALLBACK_URLS = [
  'http://192.168.1.158:8000', // Primary / Old IP
  'http://192.168.1.67:8000'   // Secondary / New IP
];

let currentUrlIndex = 0;

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || FALLBACK_URLS[0];

export const apiClient = axiosLib.create({
  baseURL: `${FALLBACK_URLS[currentUrlIndex]}/api`,
  timeout: 10000,
});

apiClient.interceptors.request.use(async (config) => {
  // Always ensure the request uses the current working base URL
  config.baseURL = `${FALLBACK_URLS[currentUrlIndex]}/api`;
  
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
    console.log('[RAW NETWORK ERROR]', 'URL:', error.config?.url, 'Code:', error.code, 'Message:', error.message);
    const config = error.config;
    
    // Check if network is disconnected
    const netState = await NetInfo.fetch();
    const isNetworkError = !error.response && (netState.isConnected === false || error.message === 'Network Error' || error.code === 'ECONNABORTED');

    // If it's a network error, try the next URL in the fallback list
    if (isNetworkError && config && !config._retryAttempted) {
      config._retryAttempted = true;
      
      // Move to the next fallback URL
      currentUrlIndex = (currentUrlIndex + 1) % FALLBACK_URLS.length;
      console.log(`[NETWORK RETRY] Switching to fallback URL: ${FALLBACK_URLS[currentUrlIndex]}`);
      
      // Update default baseURL for future requests
      apiClient.defaults.baseURL = `${FALLBACK_URLS[currentUrlIndex]}/api`;
      
      // Retry the current request with the new baseURL
      config.baseURL = `${FALLBACK_URLS[currentUrlIndex]}/api`;
      return apiClient(config);
    }

    if (isNetworkError) {
      // Don't silently succeed. Throw a clear error.
      return Promise.reject(new Error('Connection lost - not saved, please retry'));
    }

    // Handle 401s centrally if needed
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('userToken');
      // Dispatch logout or navigate to auth
    }
    return Promise.reject(error);
  }
);
