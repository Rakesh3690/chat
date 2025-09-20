import { io } from 'socket.io-client';
import store from '../store';
import {
  addMessage,
  updateMessageReaction,
  setUserTyping,
} from '../store/slices/messageSlice';
import {
  setIncomingCall,
  setOngoingCall,
  endCall,
} from '../store/slices/callSlice';
import { updateUserStatus } from '../store/slices/sessionSlice';
import { updateContactStatus } from '../store/slices/userSlice';

let socket;

// Initialize socket connection
export const initSocket = () => {
  if (socket && socket.connected) {
    console.log('Socket already connected, reusing:', socket.id);
    return socket;
  }
  
  socket = io('http://localhost:5001', {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    timeout: 20000 // Increase timeout
  });

  socket.on('connect', () => {
    console.log('Socket connected with ID:', socket.id);
    
    // Re-authenticate on reconnection if we have a stored userId and sessionId
    const storedUserId = localStorage.getItem('userId');
    const storedSessionId = localStorage.getItem('currentSessionId');
    
    if (storedUserId && storedSessionId) {
      console.log('Re-authenticating after reconnection with:', storedUserId, storedSessionId);
      authenticateSocket(storedUserId, storedSessionId);
    }
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  socket.on('connect_timeout', () => {
    console.error('Socket connection timeout');
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected, reason:', reason);
    
    // Attempt to reconnect if not an intentional disconnect
    if (reason === 'io server disconnect') {
      // Server has forcefully disconnected, reconnect manually
      socket.connect();
    }
  });

  // Set up event listeners
  setupSocketListeners();

  return socket;
};

// Get socket instance
export const getSocket = () => {
  if (!socket) {
    return initSocket();
  }
  return socket;
};

// Authenticate socket with user ID and session ID
export const authenticateSocket = (userId, sessionId) => {
  const socket = getSocket();
  console.log('Authenticating socket with userId:', userId, 'sessionId:', sessionId);
  
  // Store the values for reconnection
  if (userId) localStorage.setItem('userId', userId);
  if (sessionId) localStorage.setItem('currentSessionId', sessionId);
  
  socket.emit('authenticate', { userId, sessionId });
};

// Send a message via socket
export const sendSocketMessage = (messageData) => {
  const socket = getSocket();
  const { user } = store.getState().auth;
  
  // Make sure senderId is included
  const enhancedMessageData = {
    ...messageData,
    senderId: messageData.senderId || (user ? user.id : null),
    timestamp: messageData.timestamp || new Date().toISOString()
  };
  
  console.log('Sending socket message:', enhancedMessageData);
  
  // Ensure socket is connected before sending
  if (socket.connected) {
    socket.emit('send-message', enhancedMessageData);
  } else {
    console.error('Socket not connected, trying to reconnect...');
    socket.connect();
    
    // Retry after a short delay
    setTimeout(() => {
      if (socket.connected) {
        console.log('Socket reconnected, sending message now');
        socket.emit('send-message', enhancedMessageData);
      } else {
        console.error('Socket reconnection failed, message not sent');
      }
    }, 1000);
  }
};

// Send typing indicator
export const sendTypingIndicator = (sessionId, isTyping) => {
  const socket = getSocket();
  socket.emit('typing', { sessionId, isTyping });
};

// Send a message
export const sendMessage = (messageData) => {
  const socket = getSocket();
  socket.emit('send-message', messageData);
};

// Send a message reaction
export const sendMessageReaction = (messageId, emoji) => {
  const socket = getSocket();
  socket.emit('react-message', { messageId, emoji });
};

// Remove a message reaction
export const removeMessageReaction = (messageId, emoji) => {
  const socket = getSocket();
  socket.emit('remove-reaction', { messageId, emoji });
};

// Mark messages as read
export const markMessagesAsRead = (messageIds) => {
  const socket = getSocket();
  socket.emit('mark-read', { messageIds });
};

// Initiate a call
export const initiateCall = (sessionId, callType) => {
  if (!socket || !socket.connected) {
    console.error('Cannot initiate call: Socket not connected');
    return false;
  }
  
  if (!sessionId) {
    console.error('Cannot initiate call: No session ID provided');
    return false;
  }
  
  console.log(`Emitting call-user event with sessionId=${sessionId}, callType=${callType}`);
  
  // Get the current userId for logging
  const userId = localStorage.getItem('userId');
  console.log(`Call being initiated by user ${userId}`);
  
  // Emit the call-user event
  socket.emit('call-user', { sessionId, callType });
  
  // Return true to indicate successful emission
  return true;
};

// Answer a call
export const answerCall = (callId, accepted, sessionId) => {
  const socket = getSocket();
  console.log(`[CALL_DEBUG] Answering call: callId=${callId}, accepted=${accepted}, sessionId=${sessionId}`);
  socket.emit('answer-call', { callId, accepted, sessionId });
};

// Send a call signal
export const sendCallSignal = (userId, signalData) => {
  const socket = getSocket();
  socket.emit('call-signal', { userId, signalData });
};

// End a call
export const endCallSocket = (callId, sessionId) => {
  const socket = getSocket();
  socket.emit('end-call', { callId, sessionId });
};

// Disconnect socket
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
  }
};

// Track recently received messages to prevent duplicates
const recentlyReceivedMessages = new Set();

// Setup socket event listeners
const setupSocketListeners = () => {
  const socket = getSocket();

  // New message received
  socket.on('new-message', (message) => {
    console.log('Received new message from socket:', message);
    
    if (!message || !message.content) {
      console.error('Received invalid message from socket:', message);
      return;
    }
    
    // Generate a unique message fingerprint for deduplication
    const msgFingerprint = `${message.id || ''}-${message.senderId}-${message.content.substring(0, 20)}-${message.createdAt || Date.now()}`;
    
    // Skip if we've seen this message recently
    if (recentlyReceivedMessages.has(msgFingerprint)) {
      console.log('Skipping duplicate message with fingerprint:', msgFingerprint);
      return;
    }
    
    // Add to recently received messages
    recentlyReceivedMessages.add(msgFingerprint);
    
    // Clean up old messages from the Set after 10 seconds
    setTimeout(() => {
      recentlyReceivedMessages.delete(msgFingerprint);
    }, 10000);
    
    // Add proper timestamp if not present
    const processedMessage = {
      ...message,
      timestamp: message.timestamp || message.createdAt || new Date().toISOString()
    };
    
    // Ensure the message has an ID for React keys
    if (!processedMessage.id) {
      processedMessage.id = `temp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
    
    console.log('Dispatching processed message to Redux store:', processedMessage);
    store.dispatch(addMessage(processedMessage));
  });

  // Message reaction update
  socket.on('message-reaction', ({ messageId, reaction, userId, emoji, action }) => {
    console.log('Received message reaction:', { messageId, reaction, userId, emoji, action });
    if (!messageId || !emoji) {
      console.error('Received invalid message reaction data');
      return;
    }
    store.dispatch(updateMessageReaction({ messageId, reaction, userId, emoji, action }));
  });

  // Typing indicator
  socket.on('user-typing', ({ userId, isTyping }) => {
    console.log('User typing:', userId, isTyping);
    store.dispatch(setUserTyping(isTyping ? userId : null));
  });

  // User status changes
  socket.on('user-online', ({ userId }) => {
    console.log('User online:', userId);
    store.dispatch(updateUserStatus({ userId, isOnline: true }));
    store.dispatch(updateContactStatus({ userId, isOnline: true }));
  });

  socket.on('user-offline', ({ userId }) => {
    store.dispatch(updateUserStatus({ userId, isOnline: false }));
    store.dispatch(updateContactStatus({ userId, isOnline: false }));
  });

  // Call events
  socket.on('incoming-call', (callData) => {
    console.log('[CALL_DEBUG] Received incoming call:', callData);
    
    // Validate call data
    if (!callData || (!callData.callId && !callData.id) || !callData.caller) {
      console.error('[CALL_DEBUG] Received invalid call data:', callData);
      return;
    }
    
    // Make sure the callId exists in a consistent location
    if (!callData.callId && callData.id) {
      callData.callId = callData.id;
    }
    
    // Check if we're already handling this call (prevent duplicates)
    const existingCall = store.getState().call.incomingCall;
    if (existingCall && (existingCall.callId === callData.callId || existingCall.id === callData.id)) {
      console.log('[CALL_DEBUG] Ignoring duplicate incoming call');
      return;
    }
    
    // Play notification sound or vibrate device if possible
    try {
      // Create a quick notification sound if available
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Incoming Call', {
          body: `Call from ${callData.caller.username || 'Unknown'}`,
          icon: callData.caller.profilePicture || '/favicon.ico'
        });
      }
    } catch (error) {
      console.error('[CALL_DEBUG] Notification error:', error);
    }
    
    // Dispatch the incoming call to Redux
    store.dispatch(setIncomingCall(callData));
    console.log('[CALL_DEBUG] Incoming call set in Redux store');
  });

  socket.on('call-initiated', (response) => {
    console.log('[CALL_DEBUG] Call initiated response:', response);
  });

  socket.on('call-answered', ({ accepted, signalData, userId, callId }) => {
    console.log('[CALL_DEBUG] Call answered:', accepted, 'by user:', userId, 'callId:', callId);
    
    // Get the current ongoing call from the store
    const currentOngoingCall = store.getState().call.ongoingCall;
    
    // Log detailed call state for debugging
    console.log('[CALL_DEBUG] Current ongoingCall state:', {
      hasOngoingCall: !!currentOngoingCall,
      callId: currentOngoingCall?.id,
      isInitiator: currentOngoingCall?.isInitiator,
      currentStatus: currentOngoingCall?.status,
      accepted: currentOngoingCall?.accepted
    });
    
    if (accepted) {
      // Update the call with accepted status and include all the existing call data
      store.dispatch(setOngoingCall({ 
        ...currentOngoingCall,
        accepted: true, 
        status: 'connected', // Explicitly set status to connected
        signalData, 
        answeredBy: userId 
      }));
      console.log('[CALL_DEBUG] Call status set to connected in Redux store');
      
      // This helps debug if this update is correctly processed for outgoing calls
      console.log('[CALL_DEBUG] Updated call state after acceptance:', store.getState().call.ongoingCall);
    } else {
      // Handle rejected call
      store.dispatch(endCall({ endedBy: userId, reason: 'rejected' }));
    }
  });

  // For backward compatibility with systems still using call-response
  socket.on('call-response', ({ callId, accepted, userId }) => {
    console.log('[CALL_DEBUG] LEGACY call-response received:', accepted, 'by user:', userId, 'callId:', callId);
    console.log('[CALL_DEBUG] Forwarding to call-answered handler for compatibility');
    
    // Forward to the call-answered handler
    const callAnsweredEvent = { accepted, signalData: null, userId, callId };
    socket._callbacks.$['call-answered'].forEach(callback => callback(callAnsweredEvent));
  });

  socket.on('call-ended', ({ userId }) => {
    console.log('Call ended by user:', userId);
    store.dispatch(endCall({ endedBy: userId }));
  });

  // Connection events
  socket.on('authenticated', () => {
    console.log('Socket authenticated');
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
};
