#!/bin/bash

# Start both frontend and backend in development mode
echo "Starting Chat Application..."

# Start backend
echo "Starting Backend Server..."
cd backend && npm start &
BACKEND_PID=$!

# Start frontend
echo "Starting Frontend Server..."
cd frontend && npm start &
FRONTEND_PID=$!

# Handle cleanup when script is terminated
cleanup() {
  echo "Shutting down servers..."
  kill $BACKEND_PID
  kill $FRONTEND_PID
  exit 0
}

trap cleanup INT TERM

# Wait for both processes
wait

# cd chat && ./start-dev.sh
