const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const { sequelize } = require('./models');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const messageRoutes = require('./routes/message.routes');
const sessionRoutes = require('./routes/session.routes');
const reactionRoutes = require('./routes/reaction.routes');

// Initialize app
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/reactions', reactionRoutes);

// Socket.io connection
require('./socket')(io);

// Default route
app.get('/', (req, res) => {
  res.send('Welcome to the Chat API');
});

const PORT = process.env.PORT || 5000;

// Start server regardless of database connection
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Server running on port ${PORT}`);
  
  // Try to sync database
  sequelize.sync({ alter: true })
    .then(() => {
      console.log('Database connected and synced successfully');
    })
    .catch(err => {
      console.error('Database connection error:', err);
      console.log('Server running in limited mode without database');
    });
});

module.exports = { app, server };
