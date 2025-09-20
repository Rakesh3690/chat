#!/bin/bash

# Start the backend with enhanced debug logging for calls
cd backend

# Set NODE_ENV to development to enable verbose logging
export NODE_ENV=development

# Set DEBUG env var to enable socket.io debugging
export DEBUG=socket.io:*

# Start the server with extra logging for call-related events
node -e "
const originalConsoleLog = console.log;
console.log = function() {
  const args = Array.from(arguments);
  const stack = new Error().stack.split('\n')[2];
  
  // Add call-related keywords to highlight in logs
  const callKeywords = ['call', 'Call', 'socket', 'Socket', 'incomingCall', 'ongoingCall'];
  
  // Check if any of the arguments contain our keywords
  const hasCallKeyword = args.some(arg => {
    if (typeof arg === 'string') {
      return callKeywords.some(keyword => arg.includes(keyword));
    }
    return false;
  });
  
  // If it's call-related, add some emphasis
  if (hasCallKeyword) {
    originalConsoleLog('\x1b[33m[CALL_DEBUG]\x1b[0m', ...args, '\x1b[90m' + stack + '\x1b[0m');
  } else {
    originalConsoleLog(...args);
  }
};

// Now load and run the actual server
require('./src/server.js');
"
