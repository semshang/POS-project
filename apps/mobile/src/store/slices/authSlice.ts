import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiClient } from '../../api/client';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cached copy of the last known profile, so the session can be restored
// offline on a cold start (e.g. to keep queuing orders when the server is
// unreachable). Non-sensitive; the auth token itself stays in SecureStore.
const AUTH_USER_KEY = '@auth_user';
const AUTH_SETTINGS_KEY = '@auth_settings';

const cacheProfile = async (user: any, tenantSettings: any) => {
  try {
    await AsyncStorage.multiSet([
      [AUTH_USER_KEY, JSON.stringify(user ?? null)],
      [AUTH_SETTINGS_KEY, JSON.stringify(tenantSettings ?? null)],
    ]);
  } catch {
    // caching is best-effort; ignore storage failures
  }
};

interface User {
  _id: string;
  name: string;
  email: string;
  role: any;
  roleName?: string;
  permissions?: any;
  outlet?: any;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  isInitialized: boolean;
  tenantSettings: any | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  isInitialized: false,
  tenantSettings: null,
};

export const login = createAsyncThunk(
  'auth/login',
  async (credentials: any, { rejectWithValue }) => {
    try {
      console.log('[LOGIN REQUEST] Full URL:', `${apiClient.defaults.baseURL}/user/login`);
      const response = await apiClient.post('/user/login', credentials);
      // The backend returns user in response.data.data and sets token in a cookie
      const user = response.data.data;
      const token = response.data.token || 'cookie-session-active';
      await SecureStore.setItemAsync('userToken', String(token));

      // Fetch tenant settings
      const settingsRes = await apiClient.get('/outlet/settings');
      const tenantSettings = settingsRes.data.data;

      // Cache the profile so the session survives an offline cold start.
      await cacheProfile(user, tenantSettings);

      return { user, token, tenantSettings };
    } catch (error: any) {
      // Do not log the raw error: it serializes error.config.data, which is the
      // login request body containing the email and plaintext password.
      let message = error.response?.data?.message || error.message || 'Login failed';
      if (error.response?.status === 429) {
        message = 'Too many login attempts. Please wait and try again.';
      }
      return rejectWithValue(message);
    }
  }
);

export const restoreToken = createAsyncThunk(
  'auth/restoreToken',
  async (_, { rejectWithValue }) => {
    const token = await SecureStore.getItemAsync('userToken');
    if (!token) return rejectWithValue('No token found');

    try {
      // Validate token by fetching fresh user data + tenant settings
      const response = await apiClient.get('/user');
      const user = response.data.data;

      const settingsRes = await apiClient.get('/outlet/settings');
      const tenantSettings = settingsRes.data.data;

      // Refresh the offline cache with the latest profile.
      await cacheProfile(user, tenantSettings);

      return { user, token, tenantSettings };
    } catch (error: any) {
      const status = error?.response?.status;

      // The server actively rejected the token -> it is genuinely invalid.
      // Only in this case should we clear it and force a re-login.
      if (status === 401 || status === 403) {
        await SecureStore.deleteItemAsync('userToken');
        return rejectWithValue('Session expired');
      }

      // Otherwise the server was simply unreachable (offline / DNS / timeout).
      // Keep the token and restore the last known profile from cache so the
      // app stays usable offline (e.g. to keep queuing orders) after a restart.
      try {
        const [cachedUser, cachedSettings] = await Promise.all([
          AsyncStorage.getItem(AUTH_USER_KEY),
          AsyncStorage.getItem(AUTH_SETTINGS_KEY),
        ]);
        if (cachedUser) {
          const parsedUser = JSON.parse(cachedUser);
          if (parsedUser) {
            return {
              user: parsedUser,
              token,
              tenantSettings: cachedSettings ? JSON.parse(cachedSettings) : null,
            };
          }
        }
      } catch {
        // fall through to the rejection below
      }

      // No cached profile to fall back on. Keep the token (do NOT delete it)
      // but leave the session unauthenticated until connectivity returns.
      return rejectWithValue('offline');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: User; token: string }>
    ) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
      state.tenantSettings = null;
      SecureStore.deleteItemAsync('userToken').catch(() => {});
      AsyncStorage.multiRemove([AUTH_USER_KEY, AUTH_SETTINGS_KEY]).catch(() => {});
    },
    clearError: (state) => {
      state.error = null;
    },
    setTenantSettings: (state, action: PayloadAction<any>) => {
      state.tenantSettings = action.payload;
      cacheProfile(state.user, action.payload);
    }
  },
  extraReducers: (builder) => {
    // Login
    builder.addCase(login.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(login.fulfilled, (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.tenantSettings = action.payload.tenantSettings;
    });
    builder.addCase(login.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
    
    // Restore Token
    builder.addCase(restoreToken.pending, (state) => {
      state.loading = true;
    });
    builder.addCase(restoreToken.fulfilled, (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.tenantSettings = action.payload.tenantSettings;
      state.isInitialized = true;
    });
    builder.addCase(restoreToken.rejected, (state) => {
      state.loading = false;
      state.isInitialized = true;
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
    });
  },
});

export const { setCredentials, logout, clearError, setTenantSettings } = authSlice.actions;
export default authSlice.reducer;
