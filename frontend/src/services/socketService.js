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
  socket = io('http://localhost:5001', {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
    
    // Re-authenticate on reconnection if we have a stored userId and sessionId
    const storedUserId = localStorage.getItem('userId');
    const storedSessionId = localStorage.getItem('currentSessionId');
    
    if (storedUserId && storedSessionId) {
      console.log('Re-authenticating after reconnection with:', storedUserId, storedSessionId);
      authenticateSocket(storedUserId, storedSessionId);
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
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
  const socket = getSocket();
  socket.emit('call-user', { sessionId, callType });
};

// Answer a call
export const answerCall = (callId, accepted, sessionId) => {
  const socket = getSocket();
  socket.emit('call-response', { callId, accepted, sessionId });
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
    console.log('Received incoming call:', callData);
    store.dispatch(setIncomingCall(callData));
  });

  socket.on('call-answered', ({ accepted, signalData, userId }) => {
    console.log('Call answered:', accepted, 'by user:', userId);
    // The call component will handle the signal data
    store.dispatch(setOngoingCall({ accepted, signalData, answeredBy: userId }));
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
