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
      console.log('Redux: setIncomingCall action received with payload:', action.payload);
      state.incomingCall = action.payload;
      console.log('Redux: state.incomingCall set to:', state.incomingCall);
    },
    setOngoingCall: (state, action) => {
      console.log('[CALL_DEBUG] Redux: setOngoingCall action received with payload:', action.payload);
      
      state.ongoingCall = {
        ...state.ongoingCall, // Keep existing properties
        ...action.payload,    // Override with new properties
        // Add initiator information - if this is triggered from a dispatch in our component
        // rather than from a socket event, we're the initiator
        isInitiator: !action.payload.answeredBy && !state.ongoingCall?.isInitiator 
          ? true 
          : (action.payload.isInitiator !== undefined ? action.payload.isInitiator : state.ongoingCall?.isInitiator)
      };
      
      console.log('[CALL_DEBUG] Redux: state.ongoingCall updated to:', state.ongoingCall);
      
      // Clear incoming call when accepting
      if (state.incomingCall && action.payload.accepted) {
        state.incomingCall = null;
        console.log('[CALL_DEBUG] Redux: Cleared incomingCall after accepting');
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
