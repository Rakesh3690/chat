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
