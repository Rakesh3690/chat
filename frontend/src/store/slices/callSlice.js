import { createSlice } from '@reduxjs/toolkit';

const callSlice = createSlice({
  name: 'call',
  initialState: {
    incomingCall: null,
    ongoingCall: null,
    localStream: null,
    remoteStream: null,
    callError: null,
  },
  reducers: {
    setIncomingCall: (state, action) => {
      state.incomingCall = action.payload;
    },
    setOngoingCall: (state, action) => {
      state.ongoingCall = {
        ...action.payload,
        // Add initiator information - if this is triggered from a dispatch in our component
        // rather than from a socket event, we're the initiator
        isInitiator: !action.payload.answeredBy
      };
      // Clear incoming call when accepting
      if (state.incomingCall && action.payload.accepted) {
        state.incomingCall = null;
      }
    },
    setLocalStream: (state, action) => {
      state.localStream = action.payload;
    },
    setRemoteStream: (state, action) => {
      state.remoteStream = action.payload;
    },
    endCall: (state, action) => {
      // Keep streams for cleanup by the component
      state.incomingCall = null;
      state.ongoingCall = null;
      state.callError = null;
    },
    cleanupStreams: (state) => {
      // This will be called after streams are properly closed by the component
      state.localStream = null;
      state.remoteStream = null;
    },
    setCallError: (state, action) => {
      state.callError = action.payload;
    },
    clearCallState: (state) => {
      state.incomingCall = null;
      state.ongoingCall = null;
      state.localStream = null;
      state.remoteStream = null;
      state.callError = null;
    },
  },
});

export const {
  setIncomingCall,
  setOngoingCall,
  setLocalStream,
  setRemoteStream,
  endCall,
  cleanupStreams,
  setCallError,
  clearCallState,
} = callSlice.actions;

export default callSlice.reducer;
