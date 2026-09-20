import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { store, RootState, AppDispatch } from './src/store';
import { RootNavigator } from './src/navigation/RootNavigator';
import { NotificationManager } from './src/components/NotificationManager';
import { StatusModalManager } from './src/components/StatusModalManager';
import { OfflineBanner } from './src/components/OfflineBanner';
import { StatusBar } from 'expo-status-bar';
import { LogBox, View, ActivityIndicator } from 'react-native';
import { ThemeProvider, useTheme } from './src/theme/theme';
import { restoreToken } from './src/store/slices/authSlice';
import NetInfo from '@react-native-community/netinfo';
import { syncOfflineOrders, syncOfflineReservations, syncOfflineRooms } from './src/utils/syncManager';

const originalWarn = console.warn;
console.warn = (...args) => {
  if (args.length > 0 && typeof args[0] === 'string' && (
      args[0].includes('InteractionManager has been deprecated') ||
      args[0].includes('Cannot connect to Expo CLI')
  )) {
    return;
  }
  originalWarn(...args);
};

LogBox.ignoreLogs([
  'InteractionManager has been deprecated',
  'Cannot connect to Expo CLI'
]);

const queryClient = new QueryClient();

const AppContent = () => {
  const { colors, isDark } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const { isInitialized } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    dispatch(restoreToken());
  }, [dispatch]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        syncOfflineOrders();
        syncOfflineReservations();
        syncOfflineRooms();
      }
    });
    return () => unsubscribe();
  }, []);

  if (!isInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: isDark ? '#000' : '#fff' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={{
      ...DefaultTheme,
      dark: isDark,
      colors: {
        ...DefaultTheme.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.navBar,
        text: colors.text,
        border: colors.border,
        notification: colors.accent,
      },
    }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NotificationManager />
      <StatusModalManager />
      <OfflineBanner />
      <RootNavigator />
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </QueryClientProvider>
    </Provider>
  );
}
