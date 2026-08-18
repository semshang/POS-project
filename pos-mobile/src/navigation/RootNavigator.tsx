import React from 'react';
import { View, Text } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { useSelector } from 'react-redux';
import { RootState } from '../store';

import { AuthNavigator } from './AuthNavigator';

import { MainNavigator } from './MainNavigator';

import { RoomsScreen } from '../screens/main/RoomsScreen';
import { InventoryScreen } from '../screens/main/InventoryScreen';
import { AddInventoryScreen } from '../screens/main/AddInventoryScreen';
import { InventoryDetailScreen } from '../screens/main/InventoryDetailScreen';
import { ReportsScreen } from '../screens/main/ReportsScreen';

import { FoodManagementScreen } from '../screens/main/FoodManagementScreen';
import { PaymentManagementScreen } from '../screens/main/PaymentManagementScreen';
import { RoleManagementScreen } from '../screens/main/RoleManagementScreen';
import { ReservationManagementScreen } from '../screens/main/ReservationManagementScreen';
import { ActivityLogScreen } from '../screens/main/ActivityLogScreen';
import { RoleDetailsScreen } from '../screens/main/RoleDetailsScreen';

const Stack = createStackNavigator();

export const RootNavigator = () => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);



  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name="AuthStack" component={AuthNavigator} />
      ) : (
        <Stack.Group>
          <Stack.Screen name="Main" component={MainNavigator} />
          <Stack.Screen name="Rooms" component={RoomsScreen} />
          <Stack.Screen name="Inventory" component={InventoryScreen} />
          <Stack.Screen name="AddInventory" component={AddInventoryScreen} />
          <Stack.Screen name="InventoryDetail" component={InventoryDetailScreen} />
          <Stack.Screen name="Reports" component={ReportsScreen} />

          <Stack.Screen name="FoodManagement" component={FoodManagementScreen} />
          <Stack.Screen name="PaymentManagement" component={PaymentManagementScreen} />
          <Stack.Screen name="RoleManagement" component={RoleManagementScreen} />
          <Stack.Screen name="ReservationManagement" component={ReservationManagementScreen} />
          <Stack.Screen name="ActivityLog" component={ActivityLogScreen} />
          <Stack.Screen name="RoleDetails" component={RoleDetailsScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
};
