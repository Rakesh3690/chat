const { Message, MessageReaction, User } = require('../models');

// Add a reaction to a message
exports.addReaction = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = req.userId;
    
    // Check if message exists
    const message = await Message.findByPk(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Check if user has already reacted with this emoji
    const existingReaction = await MessageReaction.findOne({
      where: {
        messageId,
        userId,
        emoji
      }
    });
    
    if (existingReaction) {
      return res.status(400).json({ message: 'Reaction already exists' });
    }
    
    // Create reaction
    const reaction = await MessageReaction.create({
      messageId,
      userId,
      emoji
    });
    
    // Get user details for the response
    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'profilePicture']
    });
    
    const reactionWithUser = {
      ...reaction.toJSON(),
      user
    };
    
    res.status(201).json({
      message: 'Reaction added successfully',
      reaction: reactionWithUser
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Remove a reaction from a message
exports.removeReaction = async (req, res) => {
  try {
    const { messageId, emoji } = req.params;
    const userId = req.userId;
    
    // Find and delete the reaction
    const reaction = await MessageReaction.findOne({
      where: {
        messageId,
        userId,
        emoji
      }
    });
    
    if (!reaction) {
      return res.status(404).json({ message: 'Reaction not found' });
    }
    
    await reaction.destroy();
    
    res.status(200).json({
      message: 'Reaction removed successfully',
      messageId,
      emoji
    });
  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all reactions for a message
exports.getReactions = async (req, res) => {
  try {
    const { messageId } = req.params;
    
    // Check if message exists
    const message = await Message.findByPk(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    // Get all reactions with user details
    const reactions = await MessageReaction.findAll({
      where: { messageId },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'profilePicture']
        }
      ]
    });
    
    res.status(200).json(reactions);
  } catch (error) {
    console.error('Get reactions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
