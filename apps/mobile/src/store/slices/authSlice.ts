import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiClient } from '../../api/client';
import * as SecureStore from 'expo-secure-store';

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

      return { user, token, tenantSettings };
    } catch (error: any) {
      console.log("Login Error:", error);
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
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const token = await SecureStore.getItemAsync('userToken');
      if (!token) return rejectWithValue('No token found');

      // Validate token by fetching user data
      const response = await apiClient.get('/user');
      const user = response.data.data;
      
      const settingsRes = await apiClient.get('/outlet/settings');
      const tenantSettings = settingsRes.data.data;

      return { user, token, tenantSettings };
    } catch (error: any) {
      await SecureStore.deleteItemAsync('userToken');
      return rejectWithValue(error.message || 'Session expired');
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData: any, { rejectWithValue }) => {
    try {
      const response = await apiClient.post('/user/register', userData);
      // Registration successful, return something if needed.
      // Often, you might log them in directly or just return success
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Registration failed');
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
      SecureStore.deleteItemAsync('userToken').catch(() => {});
    },
    clearError: (state) => {
      state.error = null;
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

    // Register
    builder.addCase(registerUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(registerUser.fulfilled, (state) => {
      state.loading = false;
    });
    builder.addCase(registerUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
  },
});

export const { setCredentials, logout, clearError } = authSlice.actions;
export default authSlice.reducer;
