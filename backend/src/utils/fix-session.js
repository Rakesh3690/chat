/**
 * Session Fix Tool
 * 
 * This utility script helps fix broken sessions by setting or updating receiverId
 * 
 * Usage: 
 * - node fix-session.js <sessionId> <receiverId>
 * - node fix-session.js list  (to list all sessions)
 */

const { User, Session } = require('./models');

async function listSessions() {
  try {
    console.log('Fetching all sessions...');
    
    const sessions = await Session.findAll({
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username'] },
        { model: User, as: 'receiver', attributes: ['id', 'username'] }
      ],
      order: [['updatedAt', 'DESC']]
    });
    
    console.log('\nSession List:');
    console.log('-------------');
    
    sessions.forEach(session => {
      const initiator = session.initiator ? `${session.initiator.username} (${session.initiatorId})` : 'Not set';
      const receiver = session.receiver ? `${session.receiver.username} (${session.receiverId})` : 'NULL';
      
      console.log(`
ID: ${session.id}
Status: ${session.status}
Initiator: ${initiator}
Receiver: ${receiver}
Last Activity: ${new Date(session.lastActivity).toLocaleString()}
Updated: ${new Date(session.updatedAt).toLocaleString()}
Created: ${new Date(session.createdAt).toLocaleString()}
-------------`);
    });
    
    console.log(`\nTotal sessions: ${sessions.length}`);
  } catch (error) {
    console.error('Error listing sessions:', error);
  }
}

async function fixSession(sessionId, receiverId) {
  try {
    // Validate inputs
    if (!sessionId || !receiverId) {
      console.error('Error: Both sessionId and receiverId are required');
      console.log('Usage: node fix-session.js <sessionId> <receiverId>');
      return;
    }
    
    console.log(`Fixing session ${sessionId} with receiverId=${receiverId}...`);
    
    // Check if session exists
    const session = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username'] },
        { model: User, as: 'receiver', attributes: ['id', 'username'] }
      ]
    });
    
    if (!session) {
      console.error(`Error: Session ${sessionId} not found`);
      return;
    }
    
    // Make sure receiver exists
    const user = await User.findByPk(receiverId);
    if (!user) {
      console.error(`Error: User ${receiverId} not found`);
      return;
    }
    
    // Check if the specified receiverId is the initiator
    if (session.initiatorId === parseInt(receiverId)) {
      console.error(`Error: Cannot set receiverId to the initiator (${receiverId})`);
      return;
    }
    
    // Display before state
    console.log('\nBefore update:');
    console.log(`Session ID: ${session.id}`);
    console.log(`Status: ${session.status}`);
    console.log(`Initiator: ${session.initiator?.username} (${session.initiatorId})`);
    console.log(`Receiver: ${session.receiver?.username || 'NULL'} (${session.receiverId || 'NULL'})`);
    
    // Update the session
    await session.update({ 
      receiverId: parseInt(receiverId),
      status: 'active',
      lastActivity: new Date()
    });
    
    // Fetch updated session
    const updatedSession = await Session.findByPk(sessionId, {
      include: [
        { model: User, as: 'initiator', attributes: ['id', 'username'] },
        { model: User, as: 'receiver', attributes: ['id', 'username'] }
      ]
    });
    
    // Display after state
    console.log('\nAfter update:');
    console.log(`Session ID: ${updatedSession.id}`);
    console.log(`Status: ${updatedSession.status}`);
    console.log(`Initiator: ${updatedSession.initiator?.username} (${updatedSession.initiatorId})`);
    console.log(`Receiver: ${updatedSession.receiver?.username} (${updatedSession.receiverId})`);
    
    console.log('\nSession fixed successfully!');
  } catch (error) {
    console.error('Error fixing session:', error);
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args[0] === 'list') {
    await listSessions();
  } else if (args.length >= 2) {
    await fixSession(args[0], args[1]);
  } else {
    console.log('Usage:');
    console.log('- node fix-session.js <sessionId> <receiverId>');
    console.log('- node fix-session.js list');
  }
  
  // Exit process
  process.exit(0);
}

main();
