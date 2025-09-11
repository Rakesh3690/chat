const { Sequelize, DataTypes } = require('sequelize');
const { sequelize, User, Message } = require('../models');

// Define the MessageReaction model
const MessageReaction = sequelize.define('MessageReaction', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  emoji: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  // References to User and Message are defined in relationships
});

// Setup relationships
MessageReaction.belongsTo(User, { as: 'user', foreignKey: 'userId' });
MessageReaction.belongsTo(Message, { as: 'message', foreignKey: 'messageId' });
Message.hasMany(MessageReaction, { as: 'reactions', foreignKey: 'messageId' });

// Export the model
module.exports = MessageReaction;
