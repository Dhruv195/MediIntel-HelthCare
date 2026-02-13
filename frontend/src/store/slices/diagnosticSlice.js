import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import diagnosticService from '../../services/diagnosticService';

const initialState = {
  reports: [],
  currentReport: null,
  isLoading: false,
  error: null
};

export const fetchReports = createAsyncThunk(
  'diagnostics/fetchReports',
  async (params, { rejectWithValue }) => {
    try {
      const response = await diagnosticService.getReports(params);
      return response.reports;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

const diagnosticSlice = createSlice({
  name: 'diagnostics',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentReport: (state, action) => {
      state.currentReport = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReports.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchReports.fulfilled, (state, action) => {
        state.isLoading = false;
        state.reports = action.payload;
      })
      .addCase(fetchReports.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  }
});

export const { clearError, setCurrentReport } = diagnosticSlice.actions;
export default diagnosticSlice.reducer;