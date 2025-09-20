// Socket Test Script
// Purpose: Test socket connection and call events

const socket = require('socket.io-client')('http://localhost:3001');

// Test user IDs
const testCallerId = 1;   // Replace with an actual user ID from your database
const testReceiverId = 2; // Replace with an actual user ID from your database
const testSessionId = 1;  // Replace with an actual session ID from your database

// When connected
socket.on('connect', () => {
  console.log('Connected to socket server with ID:', socket.id);
  
  // Authenticate as the caller
  socket.emit('authenticate', { userId: testCallerId, sessionId: testSessionId });
  
  // Once authenticated, initiate a test call
  socket.on('authenticated', () => {
    console.log('Authenticated, initiating test call');
    
    // Wait 2 seconds before initiating the call
    setTimeout(() => {
      socket.emit('call-user', {
        sessionId: testSessionId,
        callType: 'audio'
      });
      
      console.log('Call initiated to session:', testSessionId);
    }, 2000);
  });
  
  // Listen for any errors
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

// Connection error
socket.on('connect_error', (error) => {
  console.error('Connection error:', error);
});

// Disconnection
socket.on('disconnect', (reason) => {
  console.log('Disconnected:', reason);
});

console.log('Socket test script running...');
