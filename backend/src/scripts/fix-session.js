/**
 * Fix-Session Script
 * 
 * This script updates session data to ensure proper user connections.
 * It can repair broken sessions with missing receiverId or expired status.
 */

const { Session, User } = require('../models');

async function fixSession() {
  try {
    // Get the session ID from command line arguments
    const sessionId = process.argv[2];
    const receiverId = process.argv[3];
    
    if (!sessionId) {
      console.error('Error: Session ID is required');
      console.log('Usage: node fix-session.js <sessionId> <receiverId>');
      process.exit(1);
    }
    
    console.log(`Fixing session: ${sessionId}`);
    
    // Find the session
    const session = await Session.findByPk(sessionId);
    
    if (!session) {
      console.error(`Error: Session ${sessionId} not found`);
      process.exit(1);
    }
    
    console.log('Current session state:');
    console.log(`- ID: ${session.id}`);
    console.log(`- Status: ${session.status}`);
    console.log(`- Initiator ID: ${session.initiatorId}`);
    console.log(`- Receiver ID: ${session.receiverId || 'NULL'}`);
    console.log(`- Last Activity: ${session.lastActivity}`);
    
    // Update session
    const updates = {
      status: 'active',
      lastActivity: new Date()
    };
    
    if (receiverId) {
      // Check if the user exists
      const user = await User.findByPk(receiverId);
      if (!user) {
        console.error(`Error: User with ID ${receiverId} not found`);
        process.exit(1);
      }
      
      updates.receiverId = receiverId;
    }
    
    // Apply updates
    await session.update(updates);
    
    // Fetch updated session
    const updatedSession = await Session.findByPk(sessionId);
    
    console.log('\nSession updated successfully:');
    console.log(`- ID: ${updatedSession.id}`);
    console.log(`- Status: ${updatedSession.status}`);
    console.log(`- Initiator ID: ${updatedSession.initiatorId}`);
    console.log(`- Receiver ID: ${updatedSession.receiverId || 'NULL'}`);
    console.log(`- Last Activity: ${updatedSession.lastActivity}`);
    
    console.log('\nSuccess! The session has been fixed.');
    process.exit(0);
  } catch (error) {
    console.error('Error fixing session:', error);
    process.exit(1);
  }
}

// Run the script
fixSession();
