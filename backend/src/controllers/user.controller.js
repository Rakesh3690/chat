const { User, Session } = require('../models');
const { Op } = require('sequelize');

// Get user profile
exports.getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'email', 'profilePicture', 'isOnline', 'lastSeen']
    });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.status(200).json({ user });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { userId } = req;
    const { username, profilePicture } = req.body;
    
    // Check if username is already taken
    if (username) {
      const existingUser = await User.findOne({
        where: {
          username,
          id: { [Op.ne]: userId }
        }
      });
      
      if (existingUser) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
    }
    
    // Update user
    const updatedUser = await User.update(
      { 
        username: username || undefined,
        profilePicture: profilePicture || undefined
      },
      { 
        where: { id: userId },
        returning: true
      }
    );
    
    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'email', 'profilePicture', 'isOnline']
    });
    
    res.status(200).json({
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Search users
exports.searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    const { userId } = req;
    
    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }
    
    const users = await User.findAll({
      where: {
        id: { [Op.ne]: userId },
        [Op.or]: [
          { username: { [Op.like]: `%${query}%` } },
          { email: { [Op.like]: `%${query}%` } }
        ]
      },
      attributes: ['id', 'username', 'email', 'profilePicture', 'isOnline', 'lastSeen'],
      limit: 20
    });
    
    res.status(200).json({ users });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get recent contacts
exports.getRecentContacts = async (req, res) => {
  try {
    const { userId } = req;
    
    // Find all sessions where user is initiator or receiver
    const sessions = await Session.findAll({
      where: {
        [Op.or]: [
          { initiatorId: userId },
          { receiverId: userId }
        ]
      },
      include: [
        { 
          model: User, 
          as: 'initiator',
          attributes: ['id', 'username', 'profilePicture', 'isOnline', 'lastSeen']
        },
        { 
          model: User, 
          as: 'receiver',
          attributes: ['id', 'username', 'profilePicture', 'isOnline', 'lastSeen']
        }
      ],
      order: [['lastActivity', 'DESC']],
      limit: 10
    });
    
    // Extract contacts from sessions
    const contacts = sessions.map(session => {
      const contact = session.initiatorId === userId ? session.receiver : session.initiator;
      return {
        ...contact.dataValues,
        sessionId: session.id,
        lastActivity: session.lastActivity
      };
    }).filter(contact => contact !== null);
    
    // Remove duplicates
    const uniqueContacts = Array.from(
      new Map(contacts.map(contact => [contact.id, contact])).values()
    );
    
    res.status(200).json({ contacts: uniqueContacts });
  } catch (error) {
    console.error('Get recent contacts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
