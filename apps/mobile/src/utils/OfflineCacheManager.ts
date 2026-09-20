import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import NetInfo from '@react-native-community/netinfo';
import { getApiBaseUrl } from '../api/client';

export const CACHE_KEYS = {
  MENU: '@offline_menu',
  CATEGORIES: '@offline_categories',
  ROOMS: '@offline_rooms',
  RESERVATIONS: '@offline_reservations',
  ORDERS: '@offline_orders',
};

export const checkIsOffline = async (): Promise<boolean> => {
  const state = await NetInfo.fetch();
  return !state.isConnected;
};

export const cacheData = async (key: string, data: any) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error(`Failed to cache data for ${key}:`, error);
  }
};

export const getCachedData = async (key: string) => {
  try {
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error(`Failed to get cached data for ${key}:`, error);
    return null;
  }
};

export const cacheImage = async (imageUrl: string): Promise<string> => {
  if (!imageUrl || imageUrl.startsWith('file://')) return imageUrl;
  
  try {
    const fullUrl = imageUrl.startsWith('http') ? imageUrl : `${getApiBaseUrl()}${imageUrl}`;
    // Simple hash/filename to avoid invalid chars
    const filename = encodeURIComponent(imageUrl.split('/').pop()?.split('?')[0] || 'img');
    const fileUri = `${FileSystem.documentDirectory}${filename}`;
    
    const fileInfo = await FileSystem.getInfoAsync(fileUri);
    if (fileInfo.exists) {
      return fileUri;
    }
    
    const downloadResult = await FileSystem.downloadAsync(fullUrl, fileUri);
    return downloadResult.uri;
  } catch (error) {
    console.error(`Failed to cache image ${imageUrl}:`, error);
    return imageUrl;
  }
};

export const getLocalImageUri = async (imageUrl: string): Promise<string> => {
  if (!imageUrl) return '';
  const filename = encodeURIComponent(imageUrl.split('/').pop()?.split('?')[0] || 'img');
  const fileUri = `${FileSystem.documentDirectory}${filename}`;
  
  try {
    const fileInfo = await FileSystem.getInfoAsync(fileUri);
    if (fileInfo.exists) {
      return fileUri;
    }
  } catch (e) {
    // ignore
  }
  return imageUrl.startsWith('http') ? imageUrl : `${getApiBaseUrl()}${imageUrl}`;
};
