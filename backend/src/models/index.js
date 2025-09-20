const { Sequelize, DataTypes } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
    dialectOptions: {
      // Force IPv4 instead of IPv6
      host: process.env.DB_HOST === 'localhost' ? '127.0.0.1' : process.env.DB_HOST
    }
  }
);

// User model
const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  profilePicture: {
    type: DataTypes.STRING,
    defaultValue: 'default-avatar.png',
  },
  isOnline: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  lastSeen: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

// Session model (for chat sessions)
const Session = sequelize.define('Session', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  qrCodeData: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'expired', 'terminated'),
    defaultValue: 'active',
  },
  lastActivity: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

// Message model
const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM(
      'text', 'image', 'video', 'audio', 'pdf', 'file', 'gif', 'sticker', 
      'call-started', 'call-accepted', 'call-rejected', 'call-missed', 'call-ended'
    ),
    defaultValue: 'text',
  },
  reactions: {
    type: DataTypes.JSON,
    defaultValue: {},
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
});

// Message Attachment model
const MessageAttachment = sequelize.define('MessageAttachment', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  url: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('image', 'video', 'gif', 'file'),
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  size: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
});

// Call History model
const CallHistory = sequelize.define('CallHistory', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  type: {
    type: DataTypes.ENUM('audio', 'video'),
    allowNull: false,
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  endTime: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('missed', 'declined', 'completed'),
    allowNull: false,
  },
  duration: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Duration in seconds',
  },
});

// Define relationships
Session.belongsTo(User, { as: 'initiator', foreignKey: 'initiatorId' });
Session.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' });

Message.belongsTo(Session, { foreignKey: 'sessionId' });
Message.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });
Message.belongsTo(Message, { as: 'replyTo', foreignKey: 'replyToId' });

MessageAttachment.belongsTo(Message, { foreignKey: 'messageId' });
Message.hasMany(MessageAttachment, { as: 'attachments', foreignKey: 'messageId' });

// MessageReaction model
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
});

// Setup MessageReaction relationships
MessageReaction.belongsTo(User, { as: 'user', foreignKey: 'userId' });
MessageReaction.belongsTo(Message, { as: 'message', foreignKey: 'messageId' });
Message.hasMany(MessageReaction, { as: 'messageReactions', foreignKey: 'messageId' });

CallHistory.belongsTo(Session, { foreignKey: 'sessionId' });
CallHistory.belongsTo(User, { as: 'caller', foreignKey: 'callerId' });
CallHistory.belongsTo(User, { as: 'receiver', foreignKey: 'receiverId' });

// Export models and sequelize instance
module.exports = {
  sequelize,
  User,
  Session,
  Message,
  MessageAttachment,
  MessageReaction,
  CallHistory
};
