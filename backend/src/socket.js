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
            
            // Auto-fix: If this user is not the initiator and receiverId is null, set it
            if (userIdStr !== initiatorIdStr && !receiverIdStr && session.status === 'active') {
              console.log(`Auto-fixing session ${sessionId}: Setting receiverId to ${userId}`);
              await session.update({ 
                receiverId: userId,
                lastActivity: new Date()
              });
              console.log(`Session ${sessionId} updated with receiverId=${userId}`);
            }
            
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
          console.log(`User ${socket.userId} added reaction ${emoji} to message ${messageId}`);
        }
        
        // Get updated reactions for this message
        const updatedMessage = await Message.findByPk(messageId, {
          include: [
            { 
              model: MessageReaction, 
              as: 'messageReactions', 
              include: [{ model: User, as: 'user', attributes: ['id', 'username', 'profilePicture'] }] 
            }
          ]
        });
        
        // Emit to everyone in the session
        const sessionId = message.sessionId;
        io.to(sessionId).emit('message-reaction', { 
          messageId, 
          reactions: updatedMessage.messageReactions,
          reaction: reaction ? {
            id: reaction.id,
            userId: socket.userId,
            emoji,
            action: 'add'
          } : {
            reaction: null,
            userId: socket.userId,
            emoji,
            action: 'remove'
          }
        });
      } catch (error) {
        console.error('React message error:', error);
        socket.emit('error', { message: 'Failed to react to message' });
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
        console.log(`[CALL_DEBUG] call-user event received: sessionId=${sessionId}, callType=${callType}, callerId=${socket.userId}`);
        
        const session = await Session.findByPk(sessionId, {
          include: [
            { model: User, as: 'initiator' },
            { model: User, as: 'receiver' }
          ]
        });
        
        if (!session) {
          console.error(`[CALL_DEBUG] Session ${sessionId} not found for call-user`);
          socket.emit('error', { message: 'Session not found' });
          return;
        }
        
        const callerId = socket.userId;
        
        // Log session details
        console.log(`[CALL_DEBUG] Session details: initiatorId=${session.initiatorId}, receiverId=${session.receiverId}, callerId=${callerId}`);
        
        // Check if session is active
        if (session.status !== 'active') {
          console.error(`[CALL_DEBUG] Session ${sessionId} is not active (status: ${session.status})`);
          
          // Auto-fix the session if it's expired but we have both users
          if (session.status === 'expired' && session.initiatorId && session.receiverId) {
            console.log(`[CALL_DEBUG] Auto-fixing expired session ${sessionId}`);
            await session.update({ status: 'active', lastActivity: new Date() });
            console.log(`[CALL_DEBUG] Session ${sessionId} reactivated`);
          } else {
            socket.emit('error', { message: 'Session is not active' });
            return;
          }
        }
        
        // Determine receiver ID - this part is modified to handle missing receiverId
        let receiverId;
        
        if (session.initiatorId === parseInt(callerId)) {
          // Caller is the initiator, so the receiver should be the receiver
          receiverId = session.receiverId;
          
          // If receiverId is null, check if we can find a member of this session
          if (!receiverId) {
            console.log(`[CALL_DEBUG] Session ${sessionId} has null receiverId, broadcasting to the room`);
            
            // Get caller details first
            const caller = await User.findByPk(callerId, {
              attributes: ['id', 'username', 'profilePicture']
            });
            
            if (!caller) {
              console.error(`[CALL_DEBUG] Caller ${callerId} not found in database`);
              socket.emit('error', { message: 'Caller information not found' });
              return;
            }
            
            // Create call data with both callId and id for compatibility
            const callId = `call-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
            const callData = {
              id: callId,
              callId: callId,
              caller,
              callType,
              sessionId,
              timestamp: new Date().toISOString()
            };
            
            // Broadcast to all users in the session room
            socket.to(sessionId).emit('incoming-call', callData);
            
            // Send confirmation back to caller
            socket.emit('call-initiated', { 
              success: true, 
              callId: callId,
              message: 'Call initiated via room broadcast (no specific receiver)'
            });
            
            console.log(`[CALL_DEBUG] Call broadcast to room ${sessionId}`);
            return;
          }
        } else {
          // Caller is the receiver, so the receiver should be the initiator
          receiverId = session.initiatorId;
        }
          
        if (!receiverId) {
          console.error(`[CALL_DEBUG] Receiver not found for session ${sessionId}`);
          socket.emit('error', { message: 'Receiver not found for this session' });
          return;
        }
        
        // Log connected users for debugging
        console.log(`[CALL_DEBUG] Connected users: ${Array.from(connectedUsers.entries()).map(([id, socketId]) => `${id}:${socketId}`).join(', ')}`);
        
        const receiverSocketId = connectedUsers.get(receiverId.toString());
        
        if (!receiverSocketId) {
          console.error(`[CALL_DEBUG] Receiver ${receiverId} is not connected (no socket ID found)`);
          socket.emit('error', { message: 'User is offline' });
          return;
        }
        
        // Get caller details
        const caller = await User.findByPk(callerId, {
          attributes: ['id', 'username', 'profilePicture']
        });
        
        if (!caller) {
          console.error(`[CALL_DEBUG] Caller ${callerId} not found in database`);
          socket.emit('error', { message: 'Caller information not found' });
          return;
        }
        
        // Create call data with both callId and id for compatibility
        const callId = `call-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const callData = {
          id: callId,
          callId: callId,
          caller,
          callType,
          sessionId,
          timestamp: new Date().toISOString()
        };
        
        console.log(`[CALL_DEBUG] Emitting incoming-call to receiver: ${receiverId} with socketId: ${receiverSocketId}`);
        console.log(`[CALL_DEBUG] Call data:`, JSON.stringify(callData, null, 2));
        
        // Send directly to the receiver's socket
        io.to(receiverSocketId).emit('incoming-call', callData);
        
        // Send confirmation back to caller
        socket.emit('call-initiated', { 
          success: true, 
          callId: callId,
          receiverId
        });
        
        console.log(`[CALL_DEBUG] Call successfully initiated: ${callId}`);
      } catch (error) {
        console.error('[CALL_DEBUG] Call initiation error:', error);
        socket.emit('error', { message: 'Failed to initiate call' });
      }
    });
    
    // Handle call answer
    socket.on('answer-call', async ({ callId, accepted, sessionId }) => {
      try {
        console.log(`[CALL_DEBUG] answer-call event: callId=${callId}, accepted=${accepted}, userId=${socket.userId}, sessionId=${sessionId}`);
        
        if (!sessionId) {
          console.error('[CALL_DEBUG] No sessionId provided in answer-call event');
          return;
        }
        
        const session = await Session.findByPk(sessionId, {
          include: [
            { model: User, as: 'initiator' },
            { model: User, as: 'receiver' }
          ]
        });
        
        if (!session) {
          console.error(`[CALL_DEBUG] Session ${sessionId} not found for answer-call`);
          return;
        }
        
        // Determine who is the call initiator
        let initiatorId;
        
        if (session.receiverId === parseInt(socket.userId)) {
          initiatorId = session.initiatorId;
        } else {
          initiatorId = session.receiverId;
        }
        
        const initiatorSocketId = connectedUsers.get(initiatorId?.toString());
        
        if (!initiatorSocketId) {
          console.error(`[CALL_DEBUG] Call initiator ${initiatorId} not connected for answer-call`);
          return;
        }
        
        console.log(`[CALL_DEBUG] Sending call-answered to socket ${initiatorSocketId}`);
        
        // Send call answer to initiator
        io.to(initiatorSocketId).emit('call-answered', {
          callId,
          accepted,
          userId: socket.userId
        });
        
        // If call was accepted, create a call-accepted message in the session
        if (accepted) {
          console.log(`[CALL_DEBUG] Call ${callId} was accepted, adding call-accepted message`);
          
          await Message.create({
            sessionId,
            senderId: socket.userId,
            content: "Call accepted",
            type: "call-accepted"
          });
        } else {
          console.log(`[CALL_DEBUG] Call ${callId} was rejected, adding call-missed message`);
          
          await Message.create({
            sessionId,
            senderId: socket.userId,
            content: "Missed call",
            type: "call-missed"
          });
        }
      } catch (error) {
        console.error('[CALL_DEBUG] Error handling call answer:', error);
      }
    });
    
    // Handle call signal (ICE candidates, SDP offers/answers)
    socket.on('call-signal', async ({ callId, signal, targetId, type }) => {
      try {
        console.log(`[CALL_DEBUG] call-signal event: callId=${callId}, type=${type}, targetId=${targetId}`);
        
        const targetSocketId = connectedUsers.get(targetId.toString());
        
        if (!targetSocketId) {
          console.error(`[CALL_DEBUG] Target user ${targetId} not connected for call signal`);
          return;
        }
        
        // Forward the signal to the target
        io.to(targetSocketId).emit('call-signal', {
          callId,
          signal,
          userId: socket.userId,
          type
        });
        
        console.log(`[CALL_DEBUG] Signal forwarded to ${targetId}`);
      } catch (error) {
        console.error('[CALL_DEBUG] Error handling call signal:', error);
      }
    });
    
    // Handle end call
    socket.on('end-call', async ({ callId, sessionId, reason }) => {
      try {
        console.log(`[CALL_DEBUG] end-call event: callId=${callId}, sessionId=${sessionId}, reason=${reason}, userId=${socket.userId}`);
        
        if (!sessionId) {
          console.error('[CALL_DEBUG] No sessionId provided in end-call event');
          return;
        }
        
        // Broadcast to all users in the session
        socket.to(sessionId).emit('call-ended', {
          callId,
          userId: socket.userId,
          reason: reason || 'ended'
        });
        
        // Add a call-ended message
        await Message.create({
          sessionId,
          senderId: socket.userId,
          content: reason === 'missed' ? "Missed call" : "Call ended",
          type: reason === 'missed' ? "call-missed" : "call-ended"
        });
        
        console.log(`[CALL_DEBUG] Call ${callId} ended and message added`);
      } catch (error) {
        console.error('[CALL_DEBUG] Error handling end call:', error);
      }
    });
    
    // Handle disconnection
    socket.on('disconnect', async () => {
      try {
        console.log(`Client disconnected: ${socket.id}, userId: ${socket.userId}`);
        
        if (socket.userId) {
          // Remove from connected users map
          connectedUsers.delete(socket.userId.toString());
          
          // Update user status to offline
          await User.update(
            { isOnline: false, lastSeen: new Date() },
            { where: { id: socket.userId } }
          );
          
          // Notify other users that this user is offline
          io.emit('user-offline', { userId: socket.userId });
        }
      } catch (error) {
        console.error('Disconnect error:', error);
      }
    });
  });
};
