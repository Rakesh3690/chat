import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { getSocket, initSocket } from '../services/socketService';
import { CALL_SOUNDS, playSound, stopSound } from '../utils/soundService';

/**
 * CallDebugTool Component
 * 
 * A utility component for debugging call-related functionality.
 * Tests socket connection, audio playback, and call event handling.
 */
const CallDebugTool = () => {
  const [socketStatus, setSocketStatus] = useState('Checking...');
  const [audioStatus, setAudioStatus] = useState('Not tested');
  const [eventsStatus, setEventsStatus] = useState({});
  const [userId, setUserId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [logs, setLogs] = useState([]);
  
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);
  const { incomingCall, ongoingCall } = useSelector(state => state.call);
  
  // Initialize with current user and session IDs
  useEffect(() => {
    if (user && user.id) {
      setUserId(user.id.toString());
    }
    
    if (currentSession && currentSession.id) {
      setSessionId(currentSession.id.toString());
    }
  }, [user, currentSession]);

  // Add a log entry
  const addLog = (message) => {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 19)]);
  };
  
  // Test socket connection
  const testSocketConnection = () => {
    try {
      const socket = getSocket();
      
      if (!socket) {
        setSocketStatus('No socket instance found');
        addLog('❌ Socket test failed: No socket instance found');
        return;
      }
      
      if (socket.connected) {
        setSocketStatus(`Connected (ID: ${socket.id})`);
        addLog(`✅ Socket connected with ID: ${socket.id}`);
      } else {
        setSocketStatus('Disconnected. Attempting to reconnect...');
        addLog('⚠️ Socket disconnected. Attempting reconnection...');
        
        // Try to reconnect
        socket.connect();
        
        // Check again after a delay
        setTimeout(() => {
          if (socket.connected) {
            setSocketStatus(`Reconnected (ID: ${socket.id})`);
            addLog(`✅ Socket reconnected with ID: ${socket.id}`);
          } else {
            setSocketStatus('Failed to reconnect');
            addLog('❌ Socket reconnection failed');
          }
        }, 2000);
      }
    } catch (error) {
      setSocketStatus(`Error: ${error.message}`);
      addLog(`❌ Socket test error: ${error.message}`);
    }
  };
  
  // Test audio playback
  const testAudio = (soundType) => {
    try {
      setAudioStatus(`Testing ${soundType}...`);
      addLog(`🔊 Testing ${soundType} sound...`);
      
      const sound = CALL_SOUNDS[soundType];
      const audio = playSound(sound);
      
      if (!audio) {
        setAudioStatus(`Failed to play ${soundType}`);
        addLog(`❌ Audio test failed: Could not play ${soundType}`);
        return;
      }
      
      setAudioStatus(`Playing ${soundType}`);
      
      // Stop after 2 seconds
      setTimeout(() => {
        stopSound(sound);
        setAudioStatus(`${soundType} test completed`);
        addLog(`✅ Successfully played ${soundType}`);
      }, 2000);
    } catch (error) {
      setAudioStatus(`Error: ${error.message}`);
      addLog(`❌ Audio test error: ${error.message}`);
    }
  };
  
  // Test call events
  const setupEventListeners = () => {
    const socket = getSocket();
    
    if (!socket) {
      addLog('❌ Cannot test events: No socket instance');
      return;
    }
    
    // Clear previous listeners
    socket.off('incoming-call');
    socket.off('call-answered');
    socket.off('call-signal');
    socket.off('call-ended');
    
    // Set up listeners
    socket.on('incoming-call', (data) => {
      setEventsStatus(prev => ({ ...prev, incomingCall: 'Received' }));
      addLog(`📲 Received incoming-call event: ${JSON.stringify(data)}`);
    });
    
    socket.on('call-answered', (data) => {
      setEventsStatus(prev => ({ ...prev, callAnswered: 'Received' }));
      addLog(`📲 Received call-answered event: ${JSON.stringify(data)}`);
    });
    
    socket.on('call-signal', (data) => {
      setEventsStatus(prev => ({ ...prev, callSignal: 'Received' }));
      addLog(`📲 Received call-signal event: ${JSON.stringify(data)}`);
    });
    
    socket.on('call-ended', (data) => {
      setEventsStatus(prev => ({ ...prev, callEnded: 'Received' }));
      addLog(`📲 Received call-ended event: ${JSON.stringify(data)}`);
    });
    
    addLog('✅ Event listeners set up successfully');
    setEventsStatus({
      incomingCall: 'Waiting',
      callAnswered: 'Waiting',
      callSignal: 'Waiting',
      callEnded: 'Waiting'
    });
  };
  
  // Send a test call event
  const emitTestCallEvent = (eventType) => {
    const socket = getSocket();
    
    if (!socket) {
      addLog('❌ Cannot emit event: No socket instance');
      return;
    }
    
    // Validate inputs
    if (!userId || !sessionId) {
      addLog('❌ User ID and Session ID are required');
      return;
    }
    
    try {
      switch (eventType) {
        case 'call-user':
          socket.emit('call-user', { 
            sessionId, 
            callType: 'audio' 
          });
          addLog(`📤 Emitted call-user event with sessionId: ${sessionId}`);
          break;
          
        case 'call-response':
          socket.emit('call-response', { 
            callId: 'test-call-id', 
            accepted: true, 
            sessionId 
          });
          addLog(`📤 Emitted call-response event with sessionId: ${sessionId}`);
          break;
          
        case 'end-call':
          socket.emit('end-call', { 
            callId: 'test-call-id', 
            sessionId 
          });
          addLog(`📤 Emitted end-call event with sessionId: ${sessionId}`);
          break;
          
        default:
          addLog(`❌ Unknown event type: ${eventType}`);
      }
    } catch (error) {
      addLog(`❌ Error emitting ${eventType}: ${error.message}`);
    }
  };
  
  // Force socket reconnection
  const forceReconnect = () => {
    try {
      // Disconnect existing socket
      const oldSocket = getSocket();
      if (oldSocket) {
        oldSocket.disconnect();
        addLog('Socket disconnected for reconnection');
      }
      
      // Initialize a new socket
      const newSocket = initSocket();
      
      if (newSocket) {
        addLog(`✅ New socket initialized, waiting for connection...`);
        
        // Check connection after a short delay
        setTimeout(() => {
          if (newSocket.connected) {
            setSocketStatus(`Connected (ID: ${newSocket.id})`);
            addLog(`✅ Socket reconnected with ID: ${newSocket.id}`);
            
            // Re-authenticate
            if (userId) {
              newSocket.emit('authenticate', { userId, sessionId });
              addLog(`✅ Re-authenticated with userId: ${userId}, sessionId: ${sessionId}`);
            }
          } else {
            setSocketStatus('Failed to reconnect');
            addLog('❌ Socket reconnection failed');
          }
        }, 1000);
      } else {
        setSocketStatus('Failed to create new socket');
        addLog('❌ Failed to create new socket');
      }
    } catch (error) {
      setSocketStatus(`Reconnection error: ${error.message}`);
      addLog(`❌ Reconnection error: ${error.message}`);
    }
  };

  return (
    <div className="call-debug-tool">
      <h2>Call Debug Tool</h2>
      
      <div className="debug-section">
        <h3>Current State</h3>
        <div>User ID: {user?.id || 'Not logged in'}</div>
        <div>Session ID: {currentSession?.id || 'No active session'}</div>
        <div>Incoming Call: {incomingCall ? `ID: ${incomingCall.id || incomingCall.callId}` : 'None'}</div>
        <div>Ongoing Call: {ongoingCall ? `Active (${ongoingCall.isInitiator ? 'Outgoing' : 'Incoming'})` : 'None'}</div>
      </div>
      
      <div className="debug-section">
        <h3>Socket Connection</h3>
        <div>Status: {socketStatus}</div>
        <button onClick={testSocketConnection}>Test Socket</button>
        <button onClick={forceReconnect}>Force Reconnect</button>
        
        <div className="user-input">
          <input 
            type="text" 
            value={userId} 
            onChange={(e) => setUserId(e.target.value)} 
            placeholder="User ID"
          />
          <input 
            type="text" 
            value={sessionId} 
            onChange={(e) => setSessionId(e.target.value)} 
            placeholder="Session ID"
          />
        </div>
      </div>
      
      <div className="debug-section">
        <h3>Audio Testing</h3>
        <div>Status: {audioStatus}</div>
        <button onClick={() => testAudio('RINGTONE')}>Test Ringtone</button>
        <button onClick={() => testAudio('CALL_CONNECT')}>Test Connect</button>
        <button onClick={() => testAudio('CALL_END')}>Test End Call</button>
      </div>
      
      <div className="debug-section">
        <h3>Call Events</h3>
        <div>incoming-call: {eventsStatus.incomingCall || 'Not tested'}</div>
        <div>call-answered: {eventsStatus.callAnswered || 'Not tested'}</div>
        <div>call-signal: {eventsStatus.callSignal || 'Not tested'}</div>
        <div>call-ended: {eventsStatus.callEnded || 'Not tested'}</div>
        
        <button onClick={setupEventListeners}>Setup Event Listeners</button>
        <button onClick={() => emitTestCallEvent('call-user')}>Test Call User</button>
        <button onClick={() => emitTestCallEvent('call-response')}>Test Call Response</button>
        <button onClick={() => emitTestCallEvent('end-call')}>Test End Call</button>
      </div>
      
      <div className="debug-section">
        <h3>Debug Logs</h3>
        <div className="log-container">
          {logs.map((log, index) => (
            <div key={index} className="log-entry">{log}</div>
          ))}
        </div>
      </div>
      
      <style jsx>{`
        .call-debug-tool {
          background: #f5f5f5;
          border: 1px solid #ddd;
          border-radius: 4px;
          padding: 16px;
          margin: 16px;
          font-family: monospace;
        }
        
        .debug-section {
          margin-bottom: 20px;
          padding: 10px;
          background: #fff;
          border: 1px solid #eee;
          border-radius: 4px;
        }
        
        button {
          margin: 5px 5px 5px 0;
          padding: 6px 12px;
          background: #0078d7;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        
        button:hover {
          background: #005a9e;
        }
        
        .user-input {
          margin-top: 10px;
        }
        
        input {
          padding: 6px;
          margin-right: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
        }
        
        .log-container {
          height: 200px;
          overflow-y: auto;
          background: #111;
          color: #0f0;
          padding: 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .log-entry {
          margin-bottom: 3px;
          border-bottom: 1px solid #333;
          padding-bottom: 3px;
        }
      `}</style>
    </div>
  );
};

export default CallDebugTool;
