import axiosLib from 'axios';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';

import { Platform } from 'react-native';

const DEFAULT_API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL;

export const apiClient = axiosLib.create({
  // Use local IP for testing. In production, this would be the actual server URL.
  // 10.0.2.2 is the Android emulator's alias to localhost.
  baseURL: `${API_BASE_URL}/api`,
  timeout: 10000,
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
    console.log('[RAW NETWORK ERROR]', 'URL:', error.config?.url, 'Code:', error.code, 'Message:', error.message);
    const config = error.config;
    
    // Check if network is disconnected
    const netState = await NetInfo.fetch();
    const isNetworkError = !error.response && (netState.isConnected === false || error.message === 'Network Error' || error.code === 'ECONNABORTED');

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
