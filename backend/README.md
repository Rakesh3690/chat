# Chat Application Backend

This is the backend API and WebSocket server for the chat application built with Node.js, Express, Socket.io, and Sequelize ORM.

## Features

- RESTful API for chat sessions, messages, and users
- Real-time communication using Socket.IO
- WebRTC signaling for audio calls
- File upload and management
- JWT authentication
- QR code generation

## Tech Stack

- Node.js with Express
- Socket.IO for real-time features
- MySQL with Sequelize ORM
- JWT for authentication
- QR Code generation
- Multer for file uploads

## Project Structure

```
src/
├── config/             # Configuration files
├── controllers/        # Request handlers
│   ├── auth.controller.js     # Authentication
│   ├── message.controller.js  # Messages
│   ├── reaction.controller.js # Message reactions
│   ├── session.controller.js  # Chat sessions
│   └── user.controller.js     # User management
├── models/             # Database models
│   ├── index.js               # Sequelize initialization
│   ├── messageReaction.js     # Message reactions model
│   └── ...                    # Other models
├── routes/             # API routes
│   ├── auth.routes.js         # Authentication routes
│   ├── message.routes.js      # Message routes
│   ├── reaction.routes.js     # Reaction routes
│   ├── session.routes.js      # Session routes
│   └── user.routes.js         # User routes
├── middlewares/        # Custom middlewares
│   └── auth.middleware.js     # JWT verification
├── socket.js           # Socket.IO configuration
└── server.js           # Main server file
```

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## Available Scripts

- `npm run start` - Starts the server in production mode
- `npm run dev` - Starts the server with nodemon for development

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Sessions
- `POST /api/sessions` - Create a new chat session
- `GET /api/sessions` - Get user's sessions
- `GET /api/sessions/:id` - Get a specific session
- `POST /api/sessions/:id/join` - Join a session via ID
- `PUT /api/sessions/:id/end` - End a session

### Messages
- `GET /api/messages/:sessionId` - Get messages for a session
- `POST /api/messages` - Send a new message
- `PUT /api/messages/:id/read` - Mark message as read

### Message Reactions
- `POST /api/reactions` - Add a reaction to a message
- `DELETE /api/reactions/:messageId/:emoji` - Remove a reaction

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get a specific user
- `PUT /api/users/:id` - Update user profile

## Socket Events

### Connection
- `authenticate` - Authenticate socket connection
- `disconnect` - Handle disconnection

### Messages
- `send-message` - Send a new message
- `typing` - Send typing indicator
- `react-message` - React to a message
- `remove-reaction` - Remove a reaction

### Calls
- `call-user` - Initiate a call
- `call-response` - Respond to a call
- `call-signal` - Send WebRTC signaling data
- `end-call` - End a call

## Environment Variables

Create a `.env` file in the backend directory with:

```
PORT=5001
DB_HOST=localhost
DB_USER=your_db_username
DB_PASSWORD=your_db_password
DB_NAME=chat_app
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:3000
```

## Database Models

The application uses the following main models:

- `User` - User accounts
- `Session` - Chat sessions between users
- `Message` - Individual messages
- `MessageReaction` - Emoji reactions to messages

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
