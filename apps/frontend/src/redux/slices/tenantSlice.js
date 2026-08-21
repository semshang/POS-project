import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../https/api"; // Assuming there is an api instance

export const fetchTenantSettings = createAsyncThunk(
  "tenant/fetchSettings",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/outlet/settings");
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to fetch settings");
    }
  }
);

const initialState = {
  settings: null,
  loading: false,
  error: null,
};

const tenantSlice = createSlice({
  name: "tenant",
  initialState,
  reducers: {
    clearTenantSettings: (state) => {
      state.settings = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTenantSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTenantSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.settings = action.payload;
        
        // Apply CSS variables to root for dynamic theme colors
        if (action.payload?.theme) {
          const root = document.documentElement;
          if (action.payload.theme.primaryColor) {
            root.style.setProperty('--primary-color', action.payload.theme.primaryColor);
          }
          if (action.payload.theme.secondaryColor) {
            root.style.setProperty('--secondary-color', action.payload.theme.secondaryColor);
          }
        }
      })
      .addCase(fetchTenantSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { clearTenantSettings } = tenantSlice.actions;
export default tenantSlice.reducer;
