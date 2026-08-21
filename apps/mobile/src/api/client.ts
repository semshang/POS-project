import axiosLib from 'axios';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';

// Hardcoding the local IP because EAS cloud builds often drop .env variables
const BASE_URL = 'http://192.168.1.70:8000';

export const getApiBaseUrl = () => BASE_URL;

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
    console.log('[NETWORK ERROR]', 'URL:', error.config?.url, 'Message:', error.message);
    
    // Handle 401s centrally
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('userToken');
      console.log('[AUTH ERROR] 401 Unauthorized - Token cleared');
    }

    return Promise.reject(error);
  }
);
