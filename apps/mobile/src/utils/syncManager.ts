import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { store } from '../store';
import { apiClient } from '../api/client';
import { generateUUID } from './uuid';

const OFFLINE_ORDERS_KEY = '@offline_orders';
const OFFLINE_RESERVATIONS_KEY = '@offline_reservations';

export interface OfflineOrder {
  _offlineId?: string;
  savedAt?: string;
  clientRequestId: string;
  outlet: string;
  [key: string]: any;
}

export interface OfflineReservationAction {
  reservationId: string;
  actionType: string;
  _offlineId?: string;
  savedAt?: string;
  [key: string]: any;
}

export const saveOrderOffline = async (orderData: any): Promise<void> => {
  try {
    const existingOrdersStr = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    const existingOrders: OfflineOrder[] = existingOrdersStr ? JSON.parse(existingOrdersStr) : [];

    const state = store.getState();
    // The cached profile carries `outlet` as a populated object after a token
    // restore (GET /user populates it), but as a string right after login.
    // Normalize to the id string so the queued order passes the server's
    // objectId validation instead of 400-ing on sync.
    const currentOutletId = (state.auth.user?.outlet as any)?._id ?? state.auth.user?.outlet;

    if (!currentOutletId) {
      console.warn('Attempted to save order offline without an outlet ID.');
    }

    const newOrder: OfflineOrder = {
      ...orderData,
      clientRequestId: orderData.clientRequestId || generateUUID(),
      outlet: currentOutletId,
      _offlineId: Date.now().toString(),
      savedAt: new Date().toISOString()
    };

    existingOrders.push(newOrder);
    await AsyncStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(existingOrders));
    console.log('Order saved offline successfully. Offline ID:', newOrder._offlineId);
  } catch (error) {
    console.error('Failed to save order offline:', error);
  }
};

export const syncOfflineOrders = async (): Promise<void> => {
  try {
    const state = await NetInfo.fetch();
    if (!state.isConnected) {
      console.log('No internet connection, skipping order sync.');
      return;
    }

    const existingOrdersStr = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    if (!existingOrdersStr) return;

    const existingOrders: OfflineOrder[] = JSON.parse(existingOrdersStr);
    if (existingOrders.length === 0) return;

    console.log(`Starting sync for ${existingOrders.length} offline orders...`);
    const failedOrders: OfflineOrder[] = [];

    for (const order of existingOrders) {
      try {
        const { _offlineId, savedAt, ...orderPayload } = order;

        // apiClient uses the current EXPO_PUBLIC_API_URL and retrieves the
        // fresh token from SecureStore via its request interceptor.
        await apiClient.post('/order', orderPayload);
        console.log(`Successfully synced offline order: ${_offlineId}`);
      } catch (err: any) {
        console.error(`Failed to sync order ${order._offlineId}:`, err?.message || err);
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

export const saveReservationActionOffline = async (actionData: any): Promise<void> => {
  try {
    const existingActionsStr = await AsyncStorage.getItem(OFFLINE_RESERVATIONS_KEY);
    const existingActions: OfflineReservationAction[] = existingActionsStr ? JSON.parse(existingActionsStr) : [];

    const newAction: OfflineReservationAction = {
      ...actionData,
      _offlineId: Date.now().toString(),
      savedAt: new Date().toISOString()
    };

    existingActions.push(newAction);
    await AsyncStorage.setItem(OFFLINE_RESERVATIONS_KEY, JSON.stringify(existingActions));
    console.log('Reservation action saved offline successfully.');
  } catch (error) {
    console.error('Failed to save reservation action offline:', error);
  }
};

export const syncOfflineReservations = async (): Promise<void> => {
  try {
    const state = await NetInfo.fetch();
    if (!state.isConnected) return;

    const existingActionsStr = await AsyncStorage.getItem(OFFLINE_RESERVATIONS_KEY);
    if (!existingActionsStr) return;

    const existingActions: OfflineReservationAction[] = JSON.parse(existingActionsStr);
    if (existingActions.length === 0) return;

    console.log(`Starting sync for ${existingActions.length} offline reservation actions...`);
    const failedActions: OfflineReservationAction[] = [];

    for (const action of existingActions) {
      try {
        const { reservationId, actionType, _offlineId, savedAt, ...payload } = action;

        await apiClient.put(`/reservation/${reservationId}/${actionType}`, payload || {});
        console.log(`Successfully synced offline reservation action: ${_offlineId}`);
      } catch (err: any) {
        console.error(`Failed to sync offline reservation action ${action._offlineId}:`, err?.message || err);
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
