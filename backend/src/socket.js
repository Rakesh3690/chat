const { User, Session, Message, MessageReaction } = require('./models');

module.exports = (io) => {
  const connectedUsers = new Map();
  
  io.on('connection', (socket) => {
    console.log('New client connected', socket.id);
    
    // Handle user authentication
    socket.on('authenticate', async ({ userId, sessionId }) => {
      try {
        console.log(`Socket authentication: userId=${userId}, sessionId=${sessionId}, socketId=${socket.id}`);
        
        if (!userId) {
          throw new Error('User ID is required for socket authentication');
        }
        
        // Store user connection
        connectedUsers.set(userId.toString(), socket.id);
        socket.userId = userId;
        
        // Join session room if provided
        if (sessionId) {
          socket.sessionId = sessionId;
          
          console.log(`User ${userId} joining session room ${sessionId}`);
          socket.join(sessionId);
          
          // Notify other user in session
          const session = await Session.findByPk(sessionId, {
            include: [
              { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture'] },
              { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture'] }
            ]
          });
          
          if (session) {
            console.log('Session found for socket authentication:', JSON.stringify({
              id: session.id,
              initiatorId: session.initiatorId,
              receiverId: session.receiverId,
              status: session.status
            }, null, 2));
            
            // Convert to string for comparison to ensure type consistency
            const userIdStr = String(userId);
            const initiatorIdStr = String(session.initiatorId);
            const receiverIdStr = session.receiverId ? String(session.receiverId) : null;
            
            // Determine the other user ID based on who is connecting
            let otherUserId = null;
            
            if (userIdStr === initiatorIdStr && receiverIdStr) {
              otherUserId = session.receiverId;
            } else if (userIdStr === receiverIdStr && initiatorIdStr) {
              otherUserId = session.initiatorId;
            }
            
            console.log(`Socket notification: userIdStr=${userIdStr}, initiatorIdStr=${initiatorIdStr}, receiverIdStr=${receiverIdStr}, otherUserId=${otherUserId}`);
              
            // Only notify the other user if they exist and are connected
            if (otherUserId) {
              const otherSocketId = connectedUsers.get(otherUserId.toString());
              
              if (otherSocketId) {
                console.log(`Notifying user ${otherUserId} that user ${userId} is online`);
                io.to(otherSocketId).emit('user-online', { userId });
              }
            }
          } else {
            console.error(`Session ${sessionId} not found for socket authentication`);
          }
        } else {
          console.warn(`No sessionId provided for user ${userId} authentication`);
        }
        
        // Update user status to online
        await User.update({ isOnline: true, lastSeen: new Date() }, { where: { id: userId } });
        
        socket.emit('authenticated');
        console.log(`User ${userId} authenticated on socket ${socket.id}`);
      } catch (error) {
        console.error('Authentication error:', error);
        socket.emit('error', { message: 'Authentication failed' });
      }
    });
    
    // Handle new message
    socket.on('send-message', async (messageData) => {
      try {
        const { sessionId, content, type, replyToId, fileData, fileName, fileType, fileSize } = messageData;
        console.log(`Socket send-message: userId=${socket.userId}, sessionId=${sessionId}, content=${content.substring(0, 20)}...`);
        
        if (!socket.userId) {
          console.error('User not authenticated for socket message');
          socket.emit('error', { message: 'You must be authenticated to send messages' });
          return;
        }
        
        // Validate session exists
        const session = await Session.findByPk(sessionId);
        if (!session) {
          console.error(`Session ${sessionId} not found for message sending`);
          socket.emit('error', { message: 'Session not found' });
          return;
        }
        
        // Save message to database
        const newMessage = await Message.create({
          sessionId,
          senderId: socket.userId,
          content,
          type,
          replyToId: replyToId || null
        });
        
        console.log(`Created new message with ID: ${newMessage.id} in session ${sessionId}`);
        
        // Retrieve full message with sender details
        const message = await Message.findByPk(newMessage.id, {
          include: { model: User, as: 'sender', attributes: ['id', 'username', 'profilePicture'] }
        });
        
        // Add file data back to the message object before broadcasting
        if (fileData && (type === 'image' || type === 'video' || type === 'audio' || type === 'pdf' || type === 'file')) {
          message.dataValues.fileData = fileData;
          message.dataValues.fileName = fileName;
          message.dataValues.fileType = fileType;
          message.dataValues.fileSize = fileSize;
        }
        
        // Make sure socket is in the session room
        if (!socket.rooms.has(sessionId)) {
          console.log(`Socket ${socket.id} joining session room ${sessionId} before broadcast`);
          socket.join(sessionId);
        }
        
        console.log(`Broadcasting message ${newMessage.id} to session room ${sessionId}`);
        
        // Broadcast to everyone in the session room, including the sender
        io.to(sessionId).emit('new-message', message);
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });
    
    // Handle typing indicator
    socket.on('typing', ({ sessionId, isTyping }) => {
      socket.to(sessionId).emit('user-typing', { userId: socket.userId, isTyping });
    });
    
    // Handle message reactions
    socket.on('react-message', async ({ messageId, emoji }) => {
      try {
        const message = await Message.findByPk(messageId, {
          include: [
            { model: MessageReaction, as: 'messageReactions', include: [{ model: User, as: 'user' }] }
          ]
        });
        
        if (!message) {
          console.error(`Message ${messageId} not found for reaction`);
          socket.emit('error', { message: 'Message not found' });
          return;
        }
        
        // Check if the reaction already exists
        const existingReaction = await MessageReaction.findOne({
          where: {
            messageId,
            userId: socket.userId,
            emoji
          }
        });
        
        let reaction;
        let action = 'add';
        
        if (existingReaction) {
          // Remove the reaction if it already exists (toggle behavior)
          await existingReaction.destroy();
          action = 'remove';
          console.log(`User ${socket.userId} removed reaction ${emoji} from message ${messageId}`);
        } else {
          // Add the new reaction
          reaction = await MessageReaction.create({
            messageId,
            userId: socket.userId,
            emoji
          });
          
          // Get user details
          const user = await User.findByPk(socket.userId, {
            attributes: ['id', 'username', 'profilePicture']
          });
          
          reaction = {
            ...reaction.toJSON(),
            user
          };
          
          console.log(`User ${socket.userId} added reaction ${emoji} to message ${messageId}`);
        }
        
        // Broadcast to session room
        io.to(socket.sessionId).emit('message-reaction', {
          messageId,
          reaction,
          userId: socket.userId,
          emoji,
          action
        });
      } catch (error) {
        console.error('Message reaction error:', error);
        socket.emit('error', { message: 'Failed to react to message' });
      }
    });
    
    // Handle reaction removal explicitly
    socket.on('remove-reaction', async ({ messageId, emoji }) => {
      try {
        // Find the existing reaction
        const existingReaction = await MessageReaction.findOne({
          where: {
            messageId,
            userId: socket.userId,
            emoji
          }
        });
        
        if (existingReaction) {
          // Remove the reaction
          await existingReaction.destroy();
          console.log(`User ${socket.userId} explicitly removed reaction ${emoji} from message ${messageId}`);
          
          // Broadcast to session room
          io.to(socket.sessionId).emit('message-reaction', {
            messageId,
            reaction: null,
            userId: socket.userId,
            emoji,
            action: 'remove'
          });
        } else {
          console.log(`No reaction found to remove for user ${socket.userId}, message ${messageId}, emoji ${emoji}`);
        }
      } catch (error) {
        console.error('Remove reaction error:', error);
        socket.emit('error', { message: 'Failed to remove reaction' });
      }
    });
    
    // Handle read receipt
    socket.on('mark-read', async ({ messageIds }) => {
      try {
        await Message.update(
          { isRead: true },
          { where: { id: messageIds } }
        );
        
        socket.to(socket.sessionId).emit('messages-read', { messageIds, userId: socket.userId });
      } catch (error) {
        console.error('Mark read error:', error);
      }
    });
    
    // Handle call signaling
    socket.on('call-user', async ({ sessionId, callType }) => {
      try {
        const session = await Session.findByPk(sessionId, {
          include: [
            { model: User, as: 'initiator' },
            { model: User, as: 'receiver' }
          ]
        });
        
        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }
        
        const callerId = socket.userId;
        const receiverId = session.initiatorId === parseInt(callerId) 
          ? session.receiverId 
          : session.initiatorId;
          
        const receiverSocketId = connectedUsers.get(receiverId.toString());
        
        if (!receiverSocketId) {
          socket.emit('error', { message: 'User is offline' });
          return;
        }
        
        // Get caller details
        const caller = await User.findByPk(callerId, {
          attributes: ['id', 'username', 'profilePicture']
        });
        
        // Emit call to receiver
        io.to(receiverSocketId).emit('incoming-call', {
          callId: socket.id,
          caller,
          callType,
          sessionId
        });
      } catch (error) {
        console.error('Call user error:', error);
        socket.emit('error', { message: 'Failed to initiate call' });
      }
    });
    
    // Handle call response
    socket.on('call-response', ({ callId, accepted, sessionId }) => {
      console.log(`Call response: callId=${callId}, accepted=${accepted}, sessionId=${sessionId}`);
      io.to(callId).emit('call-answered', { accepted, userId: socket.userId, sessionId });
    });
    
    // Handle call signaling (ICE candidates, offers, answers)
    socket.on('call-signal', ({ userId, signalData }) => {
      console.log(`Call signal from ${socket.userId} to ${userId}, type: ${signalData.type}`);
      const receiverSocketId = connectedUsers.get(userId.toString());
      
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('call-signal', { 
          signalData,
          userId: socket.userId
        });
      } else {
        console.error(`User ${userId} not connected to receive call signal`);
        socket.emit('error', { message: 'User not available' });
      }
    });
    
    // Handle end call
    socket.on('end-call', ({ callId, sessionId }) => {
      console.log(`End call: callId=${callId}, sessionId=${sessionId}`);
      if (sessionId) {
        io.to(sessionId).emit('call-ended', { userId: socket.userId });
      } else {
        io.to(callId).emit('call-ended', { userId: socket.userId });
      }
    });
    
    // Handle disconnect
    socket.on('disconnect', async () => {
      if (socket.userId) {
        // Update user status
        await User.update(
          { isOnline: false, lastSeen: new Date() },
          { where: { id: socket.userId } }
        );
        
        // Notify session participants
        if (socket.sessionId) {
          socket.to(socket.sessionId).emit('user-offline', { userId: socket.userId });
        }
        
        // Remove from connected users
        connectedUsers.delete(socket.userId);
      }
      
      console.log('Client disconnected', socket.id);
    });
  });
};
