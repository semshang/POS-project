import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, ClipboardList, BedDouble, Menu as MenuIcon, MoreHorizontal } from 'lucide-react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { colors } from '../styles/colors';

import { DashboardScreen } from '../screens/main/DashboardScreen';
import { RoomsScreen } from '../screens/main/RoomsScreen';
import { OrdersScreen } from '../screens/main/OrdersScreen';
import { MenuScreen } from '../screens/main/MenuScreen';
import { MoreScreen } from '../screens/main/MoreScreen';
import { View, Text } from 'react-native';
import { hasPermission, hasAnyPermission } from '../utils/permissions';

const Tab = createBottomTabNavigator();

export const MainNavigator = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const role = user?.role || 'Staff';

  const hasAccess = (rolesAllowed: string[]) => rolesAllowed.includes(role);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.activeIcon,
        tabBarInactiveTintColor: colors.inactiveIcon,
        tabBarStyle: {
          backgroundColor: colors.bottomNav,
          borderTopColor: colors.border,
        },
        tabBarIcon: ({ color, size }) => {
          let Icon;
          switch (route.name) {
            case 'Home': Icon = Home; break;
            case 'Orders': Icon = ClipboardList; break;
            case 'Rooms': Icon = BedDouble; break;
            case 'Menu': Icon = MenuIcon; break;
            case 'More': Icon = MoreHorizontal; break;
            default: Icon = Home;
          }
          return <Icon color={color} size={size} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      {hasAnyPermission(user, 'Orders') && <Tab.Screen name="Orders" component={OrdersScreen} />}
      {hasAnyPermission(user, 'RoomManagement') && <Tab.Screen name="Rooms" component={RoomsScreen} />}
      {hasAnyPermission(user, 'FoodManagement') && <Tab.Screen name="Menu" component={MenuScreen} />}
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
};
