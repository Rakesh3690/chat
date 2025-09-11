# One-to-One Chat Application

A real-time chat application with QR code session creation, emojis, GIFs, stickers, message reactions, and video/audio calling features.

## Features

- **QR Code Session Creation**: Create a unique chat session and share it via QR code
- **Real-time Messaging**: Instant message delivery and typing indicators
- **Rich Media Support**: Send and receive emojis, GIFs, stickers, and file attachments
- **Message Reactions**: React to messages with emojis
- **Video & Audio Calls**: Make video and voice calls directly from the chat
- **User Authentication**: Secure login and registration
- **Profile Management**: Update profile information and avatar
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Backend
- Node.js with Express
- Socket.IO for real-time communication
- MySQL with Sequelize ORM
- JWT for authentication
- QR Code generation

### Frontend
- React.js
- Redux with Redux Toolkit for state management
- Socket.IO client
- Styled Components for styling
- React Router for navigation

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

2. Update the database configuration in `/backend/.env`:
   ```
   DB_HOST=localhost
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=chat_app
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

   This will start the backend server on port 5000 and the frontend server on port 3000.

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

## Project Structure

```
chat/
├── backend/
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Request handlers
│   │   ├── models/         # Database models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utility functions
│   │   ├── middlewares/    # Custom middlewares
│   │   ├── socket.js       # Socket.IO configuration
│   │   └── server.js       # Main server file
│   ├── .env                # Environment variables
│   └── package.json
│
├── frontend/
│   ├── public/             # Static files
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Application pages
│   │   ├── services/       # API and socket services
│   │   ├── store/          # Redux store and slices
│   │   ├── App.js          # Main component
│   │   └── index.js        # Entry point
│   └── package.json
│
└── start-dev.sh            # Development startup script
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Emoji and GIF support powered by GIPHY API
- QR code generation using qrcode library
- WebRTC implementation using simple-peer
