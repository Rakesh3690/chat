# One-to-One Chat Application

A real-time chat application with QR code session creation, media sharing, message reactions, and audio calling features.

## Features

- **QR Code Session Creation**: Create a unique chat session and share it via QR code
- **Real-time Messaging**: Instant message delivery and typing indicators
- **Audio Calls**: WebRTC-based one-to-one audio calls with call status messages
- **Rich Media Support**: Send and receive emojis, images, videos, and file attachments
- **Voice Messages**: Record and send voice messages directly in chat
- **Message Reactions**: React to messages with emojis
- **User Authentication**: Secure login and registration
- **Profile Management**: Update profile information and avatar
- **Online/Offline Status**: See when users are active
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Backend
- Node.js with Express
- Socket.IO for real-time communication
- MySQL with Sequelize ORM
- JWT for authentication
- QR Code generation
- WebRTC signaling for audio calls

### Frontend
- React.js
- Redux with Redux Toolkit for state management
- Socket.IO client for real-time communication
- WebRTC for peer-to-peer audio calls
- Styled Components for styling
- React Router for navigation
- React Toastify for notifications

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## Getting Started

### Database Setup

1. Create a new MySQL database:
   ```sql
   CREATE DATABASE chat_app;
   ```

2. Update the database configuration in `/backend/.env` (create this file if it doesn't exist):
   ```
   DB_HOST=localhost
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=chat_app
   JWT_SECRET=your_jwt_secret_key
   CLIENT_URL=http://localhost:3000
   ```

### Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/chat-app.git
   cd chat-app
   ```

2. Install backend dependencies:
   ```
   cd backend
   npm install
   ```

3. Install frontend dependencies:
   ```
   cd ../frontend
   npm install
   ```

### Running the Application

#### Development Mode

1. Start both servers using the provided script:
   ```
   ./start-dev.sh
   ```

   This will start the backend server on port 5001 and the frontend server on port 3000.

2. Or start them separately:
   
   Backend:
   ```
   cd backend
   npm run dev
   ```
   
   Frontend:
   ```
   cd frontend
   npm start
   ```

3. Open your browser and navigate to `http://localhost:3000`

### Key Features Usage

#### Audio Calls
1. Join a chat session with another user
2. Click the phone icon in the header
3. The other user will receive a call notification
4. Both users can talk once the call is accepted
5. Call status (started, ended, missed) appears in the chat history

#### File Sharing
1. Click the paperclip icon in the message input
2. Select a file from your device
3. Preview the file and click "Send"

#### Voice Messages
1. Click the microphone icon in the message input
2. Record your message
3. Click stop when finished
4. Click send to share the voice message

## Project Structure

```
chat/
├── backend/
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Request handlers
│   │   │   ├── auth.controller.js
│   │   │   ├── message.controller.js
│   │   │   ├── reaction.controller.js
│   │   │   ├── session.controller.js
│   │   │   └── user.controller.js
│   │   ├── models/         # Database models
│   │   │   ├── index.js
│   │   │   ├── messageReaction.js
│   │   │   └── ...
│   │   ├── routes/         # API routes
│   │   │   ├── auth.routes.js
│   │   │   ├── message.routes.js
│   │   │   ├── reaction.routes.js
│   │   │   ├── session.routes.js
│   │   │   └── user.routes.js
│   │   ├── middlewares/    # Custom middlewares
│   │   │   └── auth.middleware.js
│   │   ├── socket.js       # Socket.IO configuration for real-time features
│   │   └── server.js       # Main server file
│   ├── .env                # Environment variables (create this file)
│   └── package.json
│
├── frontend/
│   ├── public/             # Static files
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   │   ├── CallHandler.js          # WebRTC call handling
│   │   │   ├── IncomingCallUI.js       # Call notification UI
│   │   │   ├── MessageComponent.js     # Message rendering
│   │   │   └── PrivateRoute.js         # Authentication routes
│   │   ├── pages/          # Application pages
│   │   │   ├── Chat.js                 # Main chat interface
│   │   │   ├── Home.js                 # Dashboard/home page
│   │   │   ├── Login.js                # Authentication
│   │   │   ├── Profile.js              # User profile
│   │   │   ├── QrScanner.js            # QR code scanner
│   │   │   └── Register.js             # User registration
│   │   ├── services/       # API and socket services
│   │   │   ├── apiService.js           # REST API client
│   │   │   └── socketService.js        # Socket.IO client
│   │   ├── store/          # Redux store and slices
│   │   │   ├── index.js                # Store configuration
│   │   │   └── slices/                 # Redux slices
│   │   │       ├── authSlice.js
│   │   │       ├── callSlice.js
│   │   │       ├── messageSlice.js
│   │   │       ├── sessionSlice.js
│   │   │       └── userSlice.js
│   │   ├── App.js          # Main component
│   │   └── index.js        # Entry point
│   └── package.json
│
├── start-dev.sh            # Development startup script
└── README.md               # This file
```

## Deployment

To deploy this application:

1. Set up a production MySQL database
2. Configure environment variables for production
3. Build the frontend:
   ```
   cd frontend
   npm run build
   ```
4. Deploy the backend to a Node.js hosting service
5. Serve the frontend build directory from a static file server

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the LICENSE file for details.

- Emoji and GIF support powered by GIPHY API
- QR code generation using qrcode library
- WebRTC implementation using simple-peer
