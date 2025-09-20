/**
 * Quick Session Fix Script - ONE TIME USE ONLY
 * 
 * This script fixes a specific session by adding the receiver ID.
 * Run with: node fix-session-once.js
 */

const { Sequelize, DataTypes } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

// Set up database connection
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false
  }
);

async function fixSession() {
  try {
    // Target session and user info
    const sessionId = 'd9943e74-4257-4aee-b7d1-601b063c0ea5';
    const initiatorId = 2;
    const receiverId = 3; // The second user we want to set as receiver
    
    console.log(`Fixing session ${sessionId} - Setting receiverId to ${receiverId}`);
    
    // Direct SQL update for simplicity in this one-time script
    const result = await sequelize.query(
      `UPDATE Sessions SET receiverId = ?, status = 'active', updatedAt = NOW() WHERE id = ?`,
      {
        replacements: [receiverId, sessionId],
        type: Sequelize.QueryTypes.UPDATE
      }
    );
    
    console.log('Update result:', result);
    
    // Verify the update
    const [rows] = await sequelize.query(
      `SELECT id, initiatorId, receiverId, status FROM Sessions WHERE id = ?`,
      {
        replacements: [sessionId],
        type: Sequelize.QueryTypes.SELECT
      }
    );
    
    console.log('Updated session data:', rows);
    console.log('Session fixed successfully!');
    
    // Close database connection
    await sequelize.close();
    
  } catch (error) {
    console.error('Error fixing session:', error);
  }
}

// Run the function
fixSession();
