#!/bin/bash

# Terminal colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Call Repair Tool${NC}"
echo "This script will help fix call issues by repairing the session"
echo

# Session ID from first argument or prompt
SESSION_ID=$1
if [ -z "$SESSION_ID" ]; then
  echo -e "${YELLOW}Enter the session ID:${NC}"
  read SESSION_ID
fi

if [ -z "$SESSION_ID" ]; then
  echo -e "${RED}Error: Session ID is required${NC}"
  exit 1
fi

# Get user IDs
echo -e "${YELLOW}Enter the initiator user ID:${NC}"
read INITIATOR_ID

echo -e "${YELLOW}Enter the receiver user ID:${NC}"
read RECEIVER_ID

if [ -z "$INITIATOR_ID" ] || [ -z "$RECEIVER_ID" ]; then
  echo -e "${RED}Error: Both initiator and receiver IDs are required${NC}"
  exit 1
fi

echo
echo -e "${BLUE}Repairing session...${NC}"
echo "Session ID: $SESSION_ID"
echo "Initiator ID: $INITIATOR_ID"
echo "Receiver ID: $RECEIVER_ID"
echo

# Change to backend directory
cd backend

# Run the fix-session script
echo -e "${YELLOW}Step 1: Fixing session in database${NC}"
node src/scripts/fix-session.js "$SESSION_ID" "$RECEIVER_ID"

if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to repair session in database${NC}"
  exit 1
fi

echo -e "${GREEN}Session repaired in database${NC}"
echo

# Restart backend server
echo -e "${YELLOW}Step 2: Restarting backend server${NC}"
echo "This will terminate any existing connections. Continue? (y/n)"
read CONFIRM

if [[ $CONFIRM != "y" && $CONFIRM != "Y" ]]; then
  echo "Cancelled server restart"
else
  echo "Stopping server..."
  # Find and kill the Node.js process running the server
  SERVER_PID=$(ps -ef | grep "node src/server.js" | grep -v grep | awk '{print $2}')
  
  if [ -n "$SERVER_PID" ]; then
    kill $SERVER_PID
    echo "Server stopped (PID: $SERVER_PID)"
  else
    echo "No running server found"
  fi
  
  echo "Starting server..."
  npm start &
  echo -e "${GREEN}Server restarted${NC}"
fi

echo
echo -e "${BLUE}Repair process completed${NC}"
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Both users should go to: http://localhost:3000/session-debug"
echo "2. Select the session: $SESSION_ID"
echo "3. Click 'Go to Session' to start testing"
echo "4. For call debugging: http://localhost:3000/call-debug"
echo
