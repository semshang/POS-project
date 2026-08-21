import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';

import { store } from '../store';

const OFFLINE_ORDERS_KEY = '@offline_orders';
const OFFLINE_RESERVATIONS_KEY = '@offline_reservations';

export const saveOrderOffline = async (orderData) => {
  try {
    const existingOrdersStr = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    const existingOrders = existingOrdersStr ? JSON.parse(existingOrdersStr) : [];
    
    // Inject the current tenant's ID for tenant isolation hygiene
    const state = store.getState();
    const currentTenantId = state.auth.user?.outlet;

    existingOrders.push({
      ...orderData,
      resort_id: currentTenantId,
      _offlineId: Date.now().toString(),
      savedAt: new Date().toISOString()
    });

    await AsyncStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(existingOrders));
    console.log('Order saved offline successfully. Offline ID:', existingOrders[existingOrders.length - 1]._offlineId);
  } catch (error) {
    console.error('Failed to save order offline:', error);
  }
};

export const syncOfflineOrders = async () => {
  try {
    const state = await NetInfo.fetch();
    if (!state.isConnected) {
      console.log('No internet connection, skipping sync.');
      return;
    }

    const existingOrdersStr = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    if (!existingOrdersStr) return;
    
    const existingOrders = JSON.parse(existingOrdersStr);
    if (existingOrders.length === 0) return;

    console.log(`Starting sync for ${existingOrders.length} offline orders...`);
    const failedOrders = [];

    const token = await AsyncStorage.getItem('accessToken');
    
    // For local development, assuming the API URL is defined via env variables.
    // Replace with your actual backend URL or use the global axios/api instance if available.
    const API_URL = 'http://192.168.1.70:8000/api';

    for (const order of existingOrders) {
      try {
        const orderPayload = { ...order };
        delete orderPayload._offlineId;
        delete orderPayload.savedAt;

        const response = await fetch(`${API_URL}/order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(orderPayload)
        });

        if (!response.ok) {
          throw new Error(`Sync failed with status: ${response.status}`);
        }
        console.log(`Successfully synced offline order: ${order._offlineId}`);
      } catch (err) {
        console.error(`Failed to sync order ${order._offlineId}:`, err);
        failedOrders.push(order);
      }
    }

    if (failedOrders.length !== existingOrders.length) {
       await AsyncStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(failedOrders));
       console.log(`Sync complete. ${existingOrders.length - failedOrders.length} orders synced, ${failedOrders.length} orders pending.`);
    } else {
       console.log('Sync failed for all orders.');
    }
    
  } catch (error) {
    console.error('Error during offline sync:', error);
  }
};

export const saveReservationActionOffline = async (actionData) => {
  try {
    const existingActionsStr = await AsyncStorage.getItem(OFFLINE_RESERVATIONS_KEY);
    const existingActions = existingActionsStr ? JSON.parse(existingActionsStr) : [];
    
    existingActions.push({
      ...actionData,
      _offlineId: Date.now().toString(),
      savedAt: new Date().toISOString()
    });

    await AsyncStorage.setItem(OFFLINE_RESERVATIONS_KEY, JSON.stringify(existingActions));
    console.log('Reservation action saved offline successfully.');
  } catch (error) {
    console.error('Failed to save reservation action offline:', error);
  }
};

export const syncOfflineReservations = async () => {
  try {
    const state = await NetInfo.fetch();
    if (!state.isConnected) return;

    const existingActionsStr = await AsyncStorage.getItem(OFFLINE_RESERVATIONS_KEY);
    if (!existingActionsStr) return;
    
    const existingActions = JSON.parse(existingActionsStr);
    if (existingActions.length === 0) return;

    console.log(`Starting sync for ${existingActions.length} offline reservation actions...`);
    const failedActions = [];
    const token = await AsyncStorage.getItem('accessToken');
    const API_URL = 'http://192.168.1.70:8000/api';

    for (const action of existingActions) {
      try {
        const { reservationId, actionType, _offlineId, savedAt, ...payload } = action;

        const response = await fetch(`${API_URL}/reservation/${reservationId}/${actionType}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload || {})
        });

        if (!response.ok) {
          throw new Error(`Sync failed with status: ${response.status}`);
        }
        console.log(`Successfully synced offline reservation action: ${action._offlineId}`);
      } catch (err) {
        console.error(`Failed to sync reservation action ${action._offlineId}:`, err);
        failedActions.push(action);
      }
    }

    if (failedActions.length !== existingActions.length) {
       await AsyncStorage.setItem(OFFLINE_RESERVATIONS_KEY, JSON.stringify(failedActions));
    }
  } catch (error) {
    console.error('Error during offline sync:', error);
  }
};
