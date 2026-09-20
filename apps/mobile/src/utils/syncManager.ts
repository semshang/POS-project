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

export interface OfflineRoom {
  _offlineId?: string;
  savedAt?: string;
  roomNo: string;
  [key: string]: any;
}

const OFFLINE_ROOMS_KEY = '@offline_new_rooms';

export interface OfflineReservationAction {
  reservationId: string;
  actionType: string;
  _offlineId?: string;
  savedAt?: string;
  [key: string]: any;
}

export const saveRoomOffline = async (roomData: any): Promise<void> => {
  try {
    const existingRoomsStr = await AsyncStorage.getItem(OFFLINE_ROOMS_KEY);
    const existingRooms: OfflineRoom[] = existingRoomsStr ? JSON.parse(existingRoomsStr) : [];
    const newRoom: OfflineRoom = {
      ...roomData,
      _offlineId: Date.now().toString(),
      savedAt: new Date().toISOString()
    };
    existingRooms.push(newRoom);
    await AsyncStorage.setItem(OFFLINE_ROOMS_KEY, JSON.stringify(existingRooms));
  } catch (error) {
    console.error('Failed to save offline room:', error);
  }
};

export const getOfflineRooms = async (): Promise<OfflineRoom[]> => {
  try {
    const existingRoomsStr = await AsyncStorage.getItem(OFFLINE_ROOMS_KEY);
    return existingRoomsStr ? JSON.parse(existingRoomsStr) : [];
  } catch (error) {
    return [];
  }
};

export const discardOfflineRoom = async (offlineId: string): Promise<void> => {
  try {
    const existingRoomsStr = await AsyncStorage.getItem(OFFLINE_ROOMS_KEY);
    if (!existingRoomsStr) return;
    let existingRooms: OfflineRoom[] = JSON.parse(existingRoomsStr);
    existingRooms = existingRooms.filter(r => r._offlineId !== offlineId);
    await AsyncStorage.setItem(OFFLINE_ROOMS_KEY, JSON.stringify(existingRooms));
  } catch (error) {
    console.error('Failed to discard offline room:', error);
  }
};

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

import { DeviceEventEmitter } from 'react-native';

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
    const pendingOrders = existingOrders.filter(o => !o.syncError); // Only automatically sync if it hasn't hard-failed before
    if (pendingOrders.length === 0) return;

    console.log(`Starting sync for ${pendingOrders.length} offline orders...`);
    let finalOrders: OfflineOrder[] = [...existingOrders];
    let didSync = false;

    for (const order of pendingOrders) {
      try {
        const { _offlineId, savedAt, syncError, ...orderPayload } = order;

        await apiClient.post('/order', orderPayload);
        console.log(`Successfully synced offline order: ${_offlineId}`);
        // Remove from final array
        finalOrders = finalOrders.filter(o => o._offlineId !== _offlineId);
        didSync = true;
      } catch (err: any) {
        const backendErrorMsg = err.response?.data?.message || err.response?.data?.error || err.message || 'Unknown error';
        console.error(`Failed to sync order ${order._offlineId}:`, backendErrorMsg);
        
        // Update the order in final array with the error message so the user can see it
        finalOrders = finalOrders.map(o => 
          o._offlineId === order._offlineId ? { ...o, syncError: backendErrorMsg } : o
        );
        didSync = true;
      }
    }

    await AsyncStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(finalOrders));
    
    if (didSync) {
      DeviceEventEmitter.emit('offlineSyncComplete');
    }
    
  } catch (error) {
    console.error('Error during offline sync:', error);
  }
};

export const syncOfflineRooms = async (): Promise<void> => {
  try {
    const state = await NetInfo.fetch();
    if (!state.isConnected) return;

    const existingRoomsStr = await AsyncStorage.getItem(OFFLINE_ROOMS_KEY);
    if (!existingRoomsStr) return;

    let existingRooms: OfflineRoom[] = JSON.parse(existingRoomsStr);
    const pendingRooms = existingRooms.filter(r => !r.syncError);

    if (pendingRooms.length === 0) return;

    console.log(`Starting sync for ${pendingRooms.length} offline rooms...`);
    let finalRooms: OfflineRoom[] = [...existingRooms];
    let didSync = false;

    for (const room of pendingRooms) {
      try {
        const { _offlineId, savedAt, syncError, ...roomPayload } = room;

        await apiClient.post('/room', roomPayload);
        console.log(`Successfully synced offline room: ${_offlineId}`);
        finalRooms = finalRooms.filter(r => r._offlineId !== _offlineId);
        didSync = true;
      } catch (err: any) {
        const backendErrorMsg = err.response?.data?.message || err.response?.data?.error || err.message || 'Unknown error';
        console.error(`Failed to sync room ${room._offlineId}:`, backendErrorMsg);
        
        finalRooms = finalRooms.map(r => 
          r._offlineId === room._offlineId ? { ...r, syncError: backendErrorMsg } : r
        );
        didSync = true;
      }
    }

    await AsyncStorage.setItem(OFFLINE_ROOMS_KEY, JSON.stringify(finalRooms));
    
    if (didSync) {
      DeviceEventEmitter.emit('offlineSyncComplete');
    }
    
  } catch (error) {
    console.error('Error during offline room sync:', error);
  }
};

// Add a helper to fetch pending orders for the UI
export const getOfflineOrders = async (): Promise<OfflineOrder[]> => {
  try {
    const str = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    return str ? JSON.parse(str) : [];
  } catch {
    return [];
  }
};

export const discardOfflineOrder = async (offlineId: string): Promise<void> => {
  try {
    const str = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    if (!str) return;
    const orders: OfflineOrder[] = JSON.parse(str);
    const filtered = orders.filter(o => o._offlineId !== offlineId);
    await AsyncStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to discard offline order', e);
  }
};

export const updateOfflineOrder = async (offlineId: string, updates: Partial<OfflineOrder>): Promise<void> => {
  try {
    const str = await AsyncStorage.getItem(OFFLINE_ORDERS_KEY);
    if (!str) return;
    const orders: OfflineOrder[] = JSON.parse(str);
    const updated = orders.map(o => o._offlineId === offlineId ? { ...o, ...updates, syncError: undefined } : o);
    await AsyncStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to update offline order', e);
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
