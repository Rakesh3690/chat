const { Message, User, MessageAttachment, Session, MessageReaction } = require('../models');
const { Op } = require('sequelize');

// Send a new message
exports.sendMessage = async (req, res) => {
  try {
    const { sessionId, content, type = 'text', replyToId, attachments } = req.body;
    const { userId } = req;

    // Check if session exists and user is part of it
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Convert IDs to strings for safe comparison
    const userIdStr = String(userId);
    const initiatorIdStr = String(session.initiatorId);
    const receiverIdStr = session.receiverId ? String(session.receiverId) : null;
    
    console.log('Message Auth Check - userID:', userIdStr, 'initiatorID:', initiatorIdStr, 'receiverID:', receiverIdStr);
    
    if (userIdStr !== initiatorIdStr && userIdStr !== receiverIdStr) {
      // If this user isn't the current receiver, but there's no receiver yet,
      // update the session to add this user as the receiver
      if (!receiverIdStr) {
        console.log(`No receiver yet for session ${sessionId}, adding user ${userId} as receiver`);
        await session.update({ receiverId: userId, lastActivity: new Date() });
        console.log(`Added user ${userId} as receiver to session ${sessionId}`);
      } else {
        console.log(`User ${userId} not authorized to send messages in session ${sessionId}`);
        return res.status(403).json({ message: 'Not authorized to send messages in this session' });
      }
    }
    
    if (session.status !== 'active') {
      return res.status(400).json({ message: 'Cannot send messages in an inactive session' });
    }

    // Create message
    const message = await Message.create({
      sessionId,
      senderId: userId,
      content,
      type,
      replyToId: replyToId || null
    });

    console.log(`Created message with ID ${message.id} in session ${sessionId} from user ${userId}`);

    // Process attachments if any
    if (attachments && attachments.length > 0) {
      const messageAttachments = await Promise.all(
        attachments.map(attachment => 
          MessageAttachment.create({
            messageId: message.id,
            url: attachment.url,
            type: attachment.type,
            name: attachment.name,
            size: attachment.size
          })
        )
      );
      
      message.dataValues.attachments = messageAttachments;
    }

    // Update session last activity
    await session.update({ lastActivity: new Date() });

    // Get sender details
    const messageSender = await User.findByPk(userId, {
      attributes: ['id', 'username', 'profilePicture']
    });
    
    message.dataValues.sender = messageSender;

    // If there's a reply, get the original message
    if (replyToId) {
      const replyTo = await Message.findByPk(replyToId, {
        include: {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'profilePicture']
        }
      });
      
      if (replyTo) {
        message.dataValues.replyTo = replyTo;
      }
    }

    res.status(201).json({
      message: 'Message sent successfully',
      data: message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get messages for a session
exports.getMessages = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId } = req;
    
    console.log(`getMessages called for sessionId: ${sessionId}, userId: ${userId}`);
    
    // Find session
    const session = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ]
    });
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Convert to strings for comparison to ensure type consistency
    const userIdStr = String(userId);
    const initiatorIdStr = String(session.initiatorId);
    const receiverIdStr = session.receiverId ? String(session.receiverId) : null;
    
    console.log('Get Messages Auth Check - userID:', userIdStr, 'initiatorID:', initiatorIdStr, 'receiverID:', receiverIdStr);
    
    // Check if user is part of the session
    if (userIdStr !== initiatorIdStr && userIdStr !== receiverIdStr) {
      // If this user isn't the current receiver, but there's no receiver yet, 
      // update the session to add this user as the receiver
      if (!receiverIdStr) {
        console.log(`No receiver yet for session ${sessionId}, adding user ${userId} as receiver`);
        await session.update({ receiverId: userId, lastActivity: new Date() });
        console.log(`Added user ${userId} as receiver to session ${sessionId}`);
      } else {
        console.log(`User ${userId} not authorized to access messages in session ${sessionId}`);
        return res.status(403).json({ message: 'Not authorized to access this session' });
      }
    }
    
    // Find all messages for the session
    const messages = await Message.findAll({
      where: { sessionId },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username', 'profilePicture'] },
        { 
          model: MessageReaction, 
          as: 'messageReactions',
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'profilePicture'] }]
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    
    console.log(`Found ${messages.length} messages for session ${sessionId}`);
    
    res.status(200).json({ messages });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a message
exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req;

    // Find message
    const message = await Message.findByPk(messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Check if user is the sender
    if (message.senderId !== userId) {
      return res.status(403).json({ message: 'Not authorized to delete this message' });
    }

    // Delete message attachments
    await MessageAttachment.destroy({
      where: { messageId }
    });

    // Delete message
    await message.destroy();

    res.status(200).json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// React to a message
exports.reactToMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { reaction } = req.body;
    const { userId } = req;

    // Find message
    const message = await Message.findByPk(messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // Check if user is part of the session
    const session = await Session.findByPk(message.sessionId);
    
    if (session.initiatorId !== userId && session.receiverId !== userId) {
      return res.status(403).json({ message: 'Not authorized to react to this message' });
    }

    // Update message reactions
    let reactions = message.reactions || {};
    
    if (!reaction) {
      // Remove reaction
      if (reactions[userId]) {
        delete reactions[userId];
      }
    } else {
      // Add or update reaction
      reactions[userId] = reaction;
    }

    await message.update({ reactions });

    res.status(200).json({
      message: 'Reaction updated successfully',
      messageId,
      reactions
    });
  } catch (error) {
    console.error('React to message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
