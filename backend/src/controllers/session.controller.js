const QRCode = require('qrcode');
const crypto = require('crypto');
const { Session, User } = require('../models');
const { Op } = require('sequelize');

// Helper function to generate UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Create a new chat session with QR code
exports.createSession = async (req, res) => {
  try {
    const { userId } = req;
    
    // Generate unique session ID
    const sessionId = generateUUID();
    
    // Get base URL from environment or use default
    const baseUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const joinUrl = `${baseUrl}/join/${sessionId}`;
    
    // Create session data for QR code
    const sessionData = {
      sessionId,
      initiatorId: userId,
      joinUrl,
      timestamp: Date.now()
    };
    
    // Generate QR code for the join URL directly
    const qrCodeData = await QRCode.toDataURL(joinUrl);
    
    // Create session in database
    const session = await Session.create({
      id: sessionId,
      initiatorId: userId,
      qrCodeData,
      status: 'active',
      lastActivity: new Date()
    });
    
    // Set expiry timer for session (15 minutes)
    setTimeout(async () => {
      const currentSession = await Session.findByPk(sessionId);
      if (currentSession && !currentSession.receiverId) {
        await currentSession.update({ status: 'expired' });
      }
    }, 15 * 60 * 1000);
    
    res.status(201).json({
      message: 'Session created successfully',
      sessionId,
      qrCodeData,
    });
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Join a session via QR code or session ID
exports.joinSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId } = req;
    
    console.log(`joinSession called for sessionId: ${sessionId}, userId: ${userId}`);
    
    // Find session
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      console.log(`Session not found for sessionId: ${sessionId}`);
      return res.status(404).json({ message: 'Session not found' });
    }
    
    console.log('Found session:', JSON.stringify(session, null, 2));
    
    // Auto-fix: If session is expired but we're trying to join, reactivate it
    if (session.status !== 'active') {
      console.log(`Auto-fixing session ${sessionId} - changing status from ${session.status} to active`);
      await session.update({ status: 'active', lastActivity: new Date() });
      console.log(`Session ${sessionId} reactivated`);
    }
    
    // Convert IDs to strings for reliable comparison
    const userIdStr = String(userId);
    const initiatorIdStr = String(session.initiatorId);
    
    console.log(`Join Session Check - userIdStr: ${userIdStr}, initiatorIdStr: ${initiatorIdStr}`);
    
    if (userIdStr === initiatorIdStr) {
      console.log(`User ${userId} tried to join their own session`);
      return res.status(400).json({ message: 'Cannot join your own session' });
    }
    
    const receiverIdStr = session.receiverId ? String(session.receiverId) : null;
    
    if (receiverIdStr && receiverIdStr !== userIdStr) {
      console.log(`Session ${sessionId} already has a participant: ${session.receiverId}`);
      return res.status(400).json({ message: 'Session already has a participant' });
    }
    
    // If receiver is already this user, return success (allows rejoining)
    if (receiverIdStr === userIdStr) {
      console.log(`User ${userId} is rejoining session ${sessionId}`);
      
      // Get initiator details
      const initiator = await User.findByPk(session.initiatorId, {
        attributes: ['id', 'username', 'profilePicture', 'isOnline']
      });
      
      return res.status(200).json({
        message: 'Rejoined session successfully',
        session,
        otherUser: initiator
      });
    }
    
    console.log(`Adding user ${userId} as receiver to session ${sessionId}`);
    
    // Update session with receiver
    await session.update({
      receiverId: userId,
      lastActivity: new Date()
    });
    
    console.log(`Updated session ${sessionId} with receiverId: ${userId}`);
    
    // Get initiator details
    const initiator = await User.findByPk(session.initiatorId, {
      attributes: ['id', 'username', 'profilePicture', 'isOnline']
    });
    
    // Get updated session with user details
    const updatedSession = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ]
    });
    
    console.log('Updated session details:', JSON.stringify(updatedSession, null, 2));
    
    res.status(200).json({
      message: 'Successfully joined session',
      session: updatedSession
    });
  } catch (error) {
    console.error('Join session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get session details
exports.getSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId } = req;
    
    // Find session with user details
    const session = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ]
    });
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Check if user is part of this session
    const userIdStr = String(userId);
    const initiatorIdStr = String(session.initiatorId);
    const receiverIdStr = session.receiverId ? String(session.receiverId) : null;
    
    console.log('Get Session Auth Check - userID:', userIdStr, 'initiatorID:', initiatorIdStr, 'receiverID:', receiverIdStr);
    
    if (userIdStr !== initiatorIdStr && userIdStr !== receiverIdStr) {
      return res.status(403).json({ message: 'Not authorized to access this session' });
    }
    
    res.status(200).json({ session });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// End a session
exports.endSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId } = req;
    
    // Find session
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Check if user is part of this session
    const userIdStr = String(userId);
    const initiatorIdStr = String(session.initiatorId);
    const receiverIdStr = session.receiverId ? String(session.receiverId) : null;
    
    console.log('End Session Auth Check - userID:', userIdStr, 'initiatorID:', initiatorIdStr, 'receiverID:', receiverIdStr);
    
    if (userIdStr !== initiatorIdStr && userIdStr !== receiverIdStr) {
      return res.status(403).json({ message: 'Not authorized to end this session' });
    }
    
    // Update session status
    await session.update({ status: 'terminated' });
    
    res.status(200).json({ message: 'Session terminated successfully' });
  } catch (error) {
    console.error('End session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get user's active sessions
exports.getUserSessions = async (req, res) => {
  try {
    const { userId } = req;
    console.log('Getting sessions for user ID:', userId);
    
    // Find all active sessions where user is initiator or receiver
    const sessions = await Session.findAll({
      where: {
        [Op.or]: [
          { initiatorId: userId },
          { receiverId: userId }
        ]
      },
      // Let's exclude associations for now to troubleshoot
      /*
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ],
      */
      order: [['createdAt', 'DESC']]
    });
    
    console.log('Found sessions:', sessions.length);
    
    // Map sessions to a simpler format without relying on associations
    const simplifiedSessions = sessions.map(session => ({
      id: session.id,
      initiatorId: session.initiatorId,
      receiverId: session.receiverId,
      status: session.status || 'active',
      createdAt: session.createdAt
    }));
    
    res.status(200).json({ sessions: simplifiedSessions });
  } catch (error) {
    console.error('Get user sessions error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
// Debug endpoint to update a session (for testing/debugging purposes)
exports.debugUpdateSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { receiverId, status } = req.body;
    const { userId } = req;
    
    console.log(`Debug update session: sessionId=${sessionId}, receiverId=${receiverId}, status=${status}, userId=${userId}`);
    
    // Find session
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Only allow initiator to update for security
    if (String(session.initiatorId) !== String(userId)) {
      return res.status(403).json({ message: 'Only the session initiator can update the session' });
    }
    
    // Prepare update object
    const updates = {};
    
    if (receiverId) {
      // Verify the receiver user exists
      const receiver = await User.findByPk(receiverId);
      if (!receiver) {
        return res.status(404).json({ message: 'Receiver user not found' });
      }
      updates.receiverId = receiverId;
    }
    
    if (status) {
      if (!['active', 'expired', 'terminated'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status value' });
      }
      updates.status = status;
    }
    
    // Always update last activity
    updates.lastActivity = new Date();
    
    // Update session
    await session.update(updates);
    
    // Get updated session with user details
    const updatedSession = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ]
    });
    
    console.log(`Session updated successfully: ${JSON.stringify(updates)}`);
    
    res.status(200).json({
      message: 'Session updated successfully for debugging',
      session: updatedSession
    });
  } catch (error) {
    console.error('Debug update session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
// Update session status
exports.updateSessionStatus = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { status } = req.body;
    const { userId } = req;
    
    console.log(`Updating session ${sessionId} status to ${status}`);
    
    // Find session
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Only allow initiator to update status
    if (session.initiatorId !== userId) {
      return res.status(403).json({ message: 'Only the initiator can update session status' });
    }
    
    // Validate status
    if (!['active', 'expired', 'terminated'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }
    
    // Update session
    await session.update({ 
      status,
      lastActivity: new Date()
    });
    
    // Get updated session with user details
    const updatedSession = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ]
    });
    
    res.status(200).json({
      message: 'Session status updated successfully',
      session: updatedSession
    });
  } catch (error) {
    console.error('Update session status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update session receiverId
exports.updateReceiverId = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { receiverId } = req.body;
    const { userId } = req;
    
    console.log(`Updating session ${sessionId} receiverId to ${receiverId}`);
    
    // Find session
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    
    // Verify receiver user exists
    const receiver = await User.findByPk(receiverId);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver user not found' });
    }
    
    // Cannot set initiator as receiver
    if (session.initiatorId === parseInt(receiverId)) {
      return res.status(400).json({ message: 'Initiator cannot be set as receiver' });
    }
    
    // Update session with receiver
    await session.update({
      receiverId: parseInt(receiverId),
      status: 'active',  // Ensure session is active
      lastActivity: new Date()
    });
    
    // Get updated session with user details
    const updatedSession = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username', 'profilePicture', 'isOnline'] },
        { model: User, as: 'receiver', attributes: ['id', 'username', 'profilePicture', 'isOnline'] }
      ]
    });
    
    res.status(200).json({
      message: 'Session receiver updated successfully',
      session: updatedSession
    });
  } catch (error) {
    console.error('Update session receiver error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
