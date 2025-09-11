import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../../services/apiService';

// Create a new session with QR code
export const createSession = createAsyncThunk(
  'session/createSession',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/sessions`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to create session'
      );
    }
  }
);

// Join a session via QR code
export const joinSession = createAsyncThunk(
  'session/joinSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/sessions/${sessionId}/join`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to join session'
      );
    }
  }
);

// Get session details
export const getSession = createAsyncThunk(
  'session/getSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/sessions/${sessionId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to get session'
      );
    }
  }
);

// End a session
export const endSession = createAsyncThunk(
  'session/endSession',
  async (sessionId, { rejectWithValue }) => {
    try {
      const response = await apiClient.put(`/sessions/${sessionId}/end`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to end session'
      );
    }
  }
);

// Get user's active sessions
export const getUserSessions = createAsyncThunk(
  'session/getUserSessions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/sessions`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Failed to get sessions'
      );
    }
  }
);

const sessionSlice = createSlice({
  name: 'session',
  initialState: {
    currentSession: null,
    qrCodeData: null,
    sessionId: null,
    sessions: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearSessionError: (state) => {
      state.error = null;
    },
    setCurrentSession: (state, action) => {
      state.currentSession = action.payload;
    },
    updateUserStatus: (state, action) => {
      const { userId, isOnline } = action.payload;
      
      if (state.currentSession) {
        if (state.currentSession.initiator && state.currentSession.initiator.id === userId) {
          state.currentSession.initiator.isOnline = isOnline;
        }
        
        if (state.currentSession.receiver && state.currentSession.receiver.id === userId) {
          state.currentSession.receiver.isOnline = isOnline;
        }
      }
      
      state.sessions = state.sessions.map(session => {
        if (session.initiator && session.initiator.id === userId) {
          return {
            ...session,
            initiator: {
              ...session.initiator,
              isOnline
            }
          };
        }
        
        if (session.receiver && session.receiver.id === userId) {
          return {
            ...session,
            receiver: {
              ...session.receiver,
              isOnline
            }
          };
        }
        
        return session;
      });
    },
  },
  extraReducers: (builder) => {
    builder
      // Create Session
      .addCase(createSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createSession.fulfilled, (state, action) => {
        state.loading = false;
        console.log('Create session response (in slice):', action.payload);
        state.qrCodeData = action.payload.qrCodeData;
        state.sessionId = action.payload.sessionId;
      })
      .addCase(createSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Join Session
      .addCase(joinSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(joinSession.fulfilled, (state, action) => {
        state.loading = false;
        console.log('Join session response:', action.payload);
        state.currentSession = action.payload.session;
      })
      .addCase(joinSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Join session rejected:', action.payload);
      })
      
      // Get Session
      .addCase(getSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getSession.fulfilled, (state, action) => {
        state.loading = false;
        console.log('Get session response:', action.payload);
        state.currentSession = action.payload.session;
      })
      .addCase(getSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('Get session rejected:', action.payload);
      })
      
      // End Session
      .addCase(endSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(endSession.fulfilled, (state) => {
        state.loading = false;
        state.currentSession = null;
        
        if (state.currentSession) {
          state.sessions = state.sessions.filter(
            session => session.id !== state.currentSession.id
          );
        }
      })
      .addCase(endSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Get User Sessions
      .addCase(getUserSessions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getUserSessions.fulfilled, (state, action) => {
        state.loading = false;
        state.sessions = action.payload.sessions;
      })
      .addCase(getUserSessions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearSessionError, setCurrentSession, updateUserStatus } = sessionSlice.actions;

export default sessionSlice.reducer;
