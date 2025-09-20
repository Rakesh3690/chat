#!/bin/bash

# Socket Connection Verification Script
# Enhanced version with automated testing

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}====== Socket Connection Verification ======${NC}"
echo -e "${CYAN}This script helps diagnose socket connection issues${NC}"
echo ""

# Check if the backend server is running
echo -e "${BLUE}Checking if backend server is running...${NC}"
if nc -z localhost 5001 2>/dev/null; then
  echo -e "${GREEN}✓ Backend server is running on port 5001${NC}"
else
  echo -e "${RED}✗ Backend server is NOT running on port 5001${NC}"
  echo -e "${YELLOW}Please start the backend server first${NC}"
  exit 1
fi

# Temporary directory for test files
TEMP_DIR="/tmp/socket-verify"
mkdir -p "$TEMP_DIR"

# Create a temporary test script for Node.js socket testing
TEST_SCRIPT="$TEMP_DIR/socket-test.js"

cat > "$TEST_SCRIPT" << 'EOF'
const { io } = require('socket.io-client');

const url = 'http://localhost:5001';
const userId = process.argv[2];
const sessionId = process.argv[3];

console.log(`Testing socket connection to ${url}`);
console.log(`User ID: ${userId || 'Not provided'}`);
console.log(`Session ID: ${sessionId || 'Not provided'}`);

const socket = io(url, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 3,
  reconnectionDelay: 1000,
  timeout: 10000
});

socket.on('connect', () => {
  console.log(`Connected! Socket ID: ${socket.id}`);
  
  if (userId) {
    console.log(`Authenticating with userId: ${userId}, sessionId: ${sessionId || 'none'}`);
    socket.emit('authenticate', { userId, sessionId });
  }
  
  // Set a timeout to disconnect after testing
  setTimeout(() => {
    console.log('Test complete, disconnecting...');
    socket.disconnect();
    process.exit(0);
  }, 5000);
});

socket.on('authenticated', () => {
  console.log('Successfully authenticated!');
});

socket.on('error', (error) => {
  console.error('Socket error:', error);
});

socket.on('connect_error', (error) => {
  console.error('Connection error:', error.message);
});

socket.on('disconnect', (reason) => {
  console.log(`Disconnected: ${reason}`);
});

// Listen for common events
['new-message', 'incoming-call', 'call-answered', 'call-ended'].forEach(event => {
  socket.on(event, (data) => {
    console.log(`Received ${event} event:`, data);
  });
});

// Set a timeout for connection failure
setTimeout(() => {
  if (!socket.connected) {
    console.error('Failed to connect within timeout period');
    process.exit(1);
  }
}, 5000);
EOF

echo ""
echo -e "${BLUE}====== Automated Connection Test ======${NC}"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}Node.js is not installed. Skipping automated test.${NC}"
else
  # Check if Socket.IO client is installed
  if ! npm list -g socket.io-client &> /dev/null; then
    echo -e "${YELLOW}Installing socket.io-client temporarily...${NC}"
    npm install --prefix "$TEMP_DIR" socket.io-client
    NODE_PATH="$TEMP_DIR/node_modules"
  else
    NODE_PATH=$(npm root -g)
  fi

  # Ask for user credentials
  echo -e "${CYAN}Enter user ID to test with (or press Enter to skip):${NC}"
  read TEST_USER_ID
  
  echo -e "${CYAN}Enter session ID to test with (or press Enter to skip):${NC}"
  read TEST_SESSION_ID
  
  # Run the test
  echo -e "${BLUE}Running automated socket connection test...${NC}"
  NODE_PATH=$NODE_PATH node "$TEST_SCRIPT" "$TEST_USER_ID" "$TEST_SESSION_ID"
  
  TEST_RESULT=$?
  if [ $TEST_RESULT -eq 0 ]; then
    echo -e "${GREEN}Automated test completed successfully${NC}"
  else
    echo -e "${RED}Automated test failed${NC}"
  fi
fi

echo ""
echo -e "${BLUE}====== Manual Testing Instructions ======${NC}"
echo -e "${CYAN}Open the browser console in both user browsers and run the following:${NC}"
echo ""
echo "console.log('Socket ID:', socket.id);"
echo "console.log('Socket connected:', socket.connected);"
echo "console.log('User ID:', localStorage.getItem('userId'));"
echo "console.log('Session ID:', localStorage.getItem('currentSessionId'));"
echo ""

echo -e "${BLUE}====== Debugging Steps ======${NC}"
echo "1. Verify both users have different socket IDs"
echo "2. Verify both users have socket.connected = true"
echo "3. Verify both users have the correct userId stored"
echo "4. Verify both users have the same sessionId stored"
echo ""

echo -e "${BLUE}====== Socket Event Testing ======${NC}"
echo -e "${CYAN}To test if socket events are working, run the following in the console:${NC}"
echo ""
echo "// Send a test message"
echo "socket.emit('send-message', {"
echo "  sessionId: localStorage.getItem('currentSessionId'),"
echo "  content: 'Test message from ' + localStorage.getItem('userId'),"
echo "  type: 'text'"
echo "});"
echo ""

echo -e "${CYAN}To test call functionality specifically:${NC}"
echo ""
echo "// Initiate a test call"
echo "socket.emit('call-user', {"
echo "  sessionId: localStorage.getItem('currentSessionId'),"
echo "  callType: 'audio'"
echo "});"
echo ""
echo "// Set up a listener for incoming calls"
echo "socket.on('incoming-call', (callData) => {"
echo "  console.log('INCOMING CALL:', callData);"
echo "});"
echo ""

echo -e "${BLUE}====== Debugging Call Issues ======${NC}"
echo "If calls aren't working:"
echo ""
echo "1. Verify Redux state for incoming calls:"
echo "   console.log('Call state:', store.getState().call);"
echo ""
echo "2. Test audio playback directly:"
echo "   try {"
echo "     const audio = new Audio('/sounds/ringtone.mp3');"
echo "     audio.play();"
echo "     console.log('Audio playback started');"
echo "   } catch (e) { console.error('Audio error:', e); }"
echo ""
echo "3. Visit the new debug page at: http://localhost:3000/call-debug"
echo ""

echo -e "${BLUE}====== Next Steps ======${NC}"
echo "If the connections look good but calls aren't working:"
echo "1. Check if both users are authenticated with the socket"
echo "2. Check if they're both in the same session room"
echo "3. Check browser console for any socket errors"
echo "4. Try restarting the browser"
echo ""

echo -e "${CYAN}For more detailed debugging, restart the server with debug mode:${NC}"
echo "DEBUG=socket.io* npm start --prefix backend"
echo ""
