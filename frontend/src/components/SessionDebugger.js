import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCurrentSession } from '../store/slices/sessionSlice';

/**
 * SessionDebugger Component
 * 
 * A utility to debug and fix session-related issues, especially for call testing.
 * Allows adding a second user to a session and ensuring both users are properly connected.
 */
const SessionDebugger = () => {
  const [sessions, setSessions] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedReceiver, setSelectedReceiver] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  
  // Load sessions and users on component mount
  useEffect(() => {
    loadSessions();
    loadUsers();
  }, []);
  
  // Load sessions from the server
  const loadSessions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/sessions', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to load sessions');
      }
      
      const data = await response.json();
      setSessions(data.sessions || []);
    } catch (error) {
      setError(`Failed to load sessions: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  // Load users from the server
  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/users', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to load users');
      }
      
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      setError(`Failed to load users: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  // Update session with selected receiver
  const updateSession = async () => {
    if (!selectedSession) {
      setError('Please select a session');
      return;
    }
    
    if (!selectedReceiver) {
      setError('Please select a receiver');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch(`/api/sessions/${selectedSession}/debug-update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          receiverId: selectedReceiver,
          status: 'active'
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update session');
      }
      
      const data = await response.json();
      setMessage('Session updated successfully');
      
      // Reload sessions
      loadSessions();
    } catch (error) {
      setError(`Failed to update session: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  // Go to selected session
  const goToSession = () => {
    if (!selectedSession) {
      setError('Please select a session');
      return;
    }
    
    dispatch(setCurrentSession({ id: selectedSession }));
    navigate(`/chat/${selectedSession}`);
  };
  
  // Create a new test session
  const createTestSession = async () => {
    if (!selectedReceiver) {
      setError('Please select a receiver user');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      
      // Create a new session
      const createResponse = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!createResponse.ok) {
        const errorData = await createResponse.json();
        throw new Error(errorData.message || 'Failed to create session');
      }
      
      const sessionData = await createResponse.json();
      const newSessionId = sessionData.sessionId;
      
      // Update the session with the receiver
      const updateResponse = await fetch(`/api/sessions/${newSessionId}/debug-update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          receiverId: selectedReceiver,
          status: 'active'
        })
      });
      
      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        throw new Error(errorData.message || 'Failed to update session');
      }
      
      setMessage(`Test session created successfully: ${newSessionId}`);
      setSelectedSession(newSessionId);
      
      // Reload sessions
      loadSessions();
    } catch (error) {
      setError(`Failed to create test session: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="session-debugger">
      <h2>Session Debugger</h2>
      
      {error && <div className="error-message">{error}</div>}
      {message && <div className="success-message">{message}</div>}
      
      <div className="debug-section">
        <h3>Session Selection</h3>
        <select 
          value={selectedSession}
          onChange={(e) => setSelectedSession(e.target.value)}
          disabled={loading}
        >
          <option value="">Select a session</option>
          {sessions.map(session => (
            <option key={session.id} value={session.id}>
              {session.id} - Initiator: {session.initiatorId} 
              {session.receiverId ? `, Receiver: ${session.receiverId}` : ' (No receiver)'} 
              - Status: {session.status}
            </option>
          ))}
        </select>
        
        <button onClick={loadSessions} disabled={loading}>
          Refresh Sessions
        </button>
        
        <button onClick={goToSession} disabled={!selectedSession || loading}>
          Go to Session
        </button>
      </div>
      
      <div className="debug-section">
        <h3>User Selection</h3>
        <select 
          value={selectedReceiver}
          onChange={(e) => setSelectedReceiver(e.target.value)}
          disabled={loading}
        >
          <option value="">Select a user</option>
          {users.filter(u => u.id !== user?.id).map(user => (
            <option key={user.id} value={user.id}>
              {user.username} (ID: {user.id})
            </option>
          ))}
        </select>
        
        <button onClick={loadUsers} disabled={loading}>
          Refresh Users
        </button>
      </div>
      
      <div className="debug-section">
        <h3>Actions</h3>
        <button 
          onClick={updateSession} 
          disabled={!selectedSession || !selectedReceiver || loading}
        >
          Update Session
        </button>
        
        <button 
          onClick={createTestSession} 
          disabled={!selectedReceiver || loading}
        >
          Create Test Session
        </button>
      </div>
      
      <div className="debug-section">
        <h3>Session Status</h3>
        {selectedSession && (
          <div className="session-details">
            <p>Selected Session: {selectedSession}</p>
            {sessions.find(s => s.id === selectedSession) && (
              <>
                <p>Status: {sessions.find(s => s.id === selectedSession).status}</p>
                <p>Initiator: {sessions.find(s => s.id === selectedSession).initiatorId}</p>
                <p>Receiver: {sessions.find(s => s.id === selectedSession).receiverId || 'None'}</p>
              </>
            )}
          </div>
        )}
      </div>
      
      <style jsx>{`
        .session-debugger {
          padding: 20px;
          background-color: #f5f5f5;
          border: 1px solid #ddd;
          border-radius: 5px;
          margin: 20px;
          font-family: Arial, sans-serif;
        }
        
        .debug-section {
          margin-bottom: 20px;
          padding: 15px;
          background-color: white;
          border: 1px solid #eee;
          border-radius: 5px;
        }
        
        h2 {
          margin-top: 0;
          color: #333;
        }
        
        h3 {
          margin-top: 0;
          color: #555;
        }
        
        select {
          width: 100%;
          padding: 8px;
          margin-bottom: 10px;
          border: 1px solid #ccc;
          border-radius: 4px;
        }
        
        button {
          padding: 8px 12px;
          margin-right: 10px;
          background-color: #4285f4;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        
        button:disabled {
          background-color: #cccccc;
          cursor: not-allowed;
        }
        
        .error-message {
          padding: 10px;
          background-color: #ffebee;
          color: #c62828;
          border: 1px solid #ef9a9a;
          border-radius: 4px;
          margin-bottom: 15px;
        }
        
        .success-message {
          padding: 10px;
          background-color: #e8f5e9;
          color: #2e7d32;
          border: 1px solid #a5d6a7;
          border-radius: 4px;
          margin-bottom: 15px;
        }
        
        .session-details {
          padding: 10px;
          background-color: #f9f9f9;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
};

export default SessionDebugger;
