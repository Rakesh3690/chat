import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import styled from 'styled-components';
import apiClient from '../services/apiService';

const Container = styled.div`
  max-width: 800px;
  margin: 20px auto;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
`;

const Title = styled.h1`
  font-size: 24px;
  margin-bottom: 20px;
  color: #333;
`;

const SessionCard = styled.div`
  border: 1px solid #e0e0e0;
  padding: 15px;
  margin-bottom: 20px;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  position: relative;
  
  ${props => props.current && `
    border: 2px solid #3498db;
    background-color: #f0f7fb;
  `}
`;

const SessionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  
  h3 {
    margin: 0;
    color: #444;
  }
`;

const SessionInfo = styled.div`
  margin-bottom: 10px;
  
  p {
    margin: 5px 0;
    font-size: 14px;
    color: #666;
  }
  
  strong {
    color: #333;
  }
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 15px;
`;

const Button = styled.button`
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  background-color: ${props => props.primary ? '#3498db' : props.danger ? '#e74c3c' : '#e0e0e0'};
  color: ${props => (props.primary || props.danger) ? 'white' : '#333'};
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: ${props => props.primary ? '#2980b9' : props.danger ? '#c0392b' : '#d0d0d0'};
  }
  
  &:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
`;

const StatusBadge = styled.span`
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
  background-color: ${props => {
    switch (props.status) {
      case 'active': return '#2ecc71';
      case 'expired': return '#e74c3c';
      case 'pending': return '#f39c12';
      default: return '#95a5a6';
    }
  }};
  color: white;
`;

const ErrorMessage = styled.div`
  background-color: #fceaea;
  border: 1px solid #f5c6cb;
  color: #721c24;
  padding: 10px;
  margin-bottom: 15px;
  border-radius: 4px;
`;

const SuccessMessage = styled.div`
  background-color: #d4edda;
  border: 1px solid #c3e6cb;
  color: #155724;
  padding: 10px;
  margin-bottom: 15px;
  border-radius: 4px;
`;

const WarningBadge = styled.span`
  background-color: #ffcc00;
  color: #333;
  padding: 3px 6px;
  border-radius: 3px;
  font-size: 12px;
  margin-left: 5px;
`;

const SessionDebugger = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      
      const response = await apiClient.get('/sessions');
      
      setSessions(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to load sessions. Please try again.');
      setLoading(false);
      console.error('Error fetching sessions:', err);
    }
  };

  const activateSession = async (sessionId) => {
    try {
      await apiClient.put(`/sessions/${sessionId}/status`, { status: 'active' });
      
      setSuccess(`Session ${sessionId} activated successfully.`);
      fetchSessions();
    } catch (err) {
      setError('Failed to activate session. Please try again.');
      console.error('Error activating session:', err);
    }
  };
  
  const fixReceiverId = async (sessionId, suggestedReceiverId) => {
    try {
      if (!suggestedReceiverId) {
        setError('Cannot fix: No receiver ID available');
        return;
      }
      
      await apiClient.put(`/sessions/${sessionId}/receiver`, { receiverId: suggestedReceiverId });
      
      setSuccess(`Session ${sessionId} fixed successfully. Receiver ID set to ${suggestedReceiverId}.`);
      fetchSessions();
    } catch (err) {
      setError('Failed to fix receiver ID. Please try again.');
      console.error('Error fixing receiver ID:', err);
    }
  };

  const findSuggestedReceiverId = (session) => {
    if (!user || !session) return null;
    
    // If current user is the initiator, find another user in messages
    if (session.initiatorId === user.id) {
      // Look through messages for another sender
      const otherSenders = session.messages?.filter(msg => 
        msg.senderId !== user.id
      );
      
      if (otherSenders && otherSenders.length > 0) {
        return otherSenders[0].senderId;
      }
      
      return null;
    } 
    
    // If current user is not the initiator, suggest current user
    if (session.initiatorId !== user.id) {
      return user.id;
    }
    
    return null;
  };

  if (loading) {
    return <Container>Loading sessions...</Container>;
  }

  return (
    <Container>
      <Title>Session Debugger</Title>
      
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {success && <SuccessMessage>{success}</SuccessMessage>}
      
      <ButtonGroup>
        <Button primary onClick={fetchSessions}>Refresh Sessions</Button>
      </ButtonGroup>
      
      <h2>Your Sessions ({sessions.length})</h2>
      
      {sessions.map(session => {
        const isCurrentSession = currentSession && currentSession.id === session.id;
        const hasNoReceiver = !session.receiverId;
        const isExpired = session.status === 'expired';
        const suggestedReceiverId = findSuggestedReceiverId(session);
        
        return (
          <SessionCard key={session.id} current={isCurrentSession}>
            <SessionHeader>
              <h3>Session {session.id}</h3>
              <StatusBadge status={session.status}>{session.status}</StatusBadge>
            </SessionHeader>
            
            <SessionInfo>
              <p>
                <strong>Initiator:</strong> {session.initiator?.username} (ID: {session.initiatorId})
                {session.initiatorId === user?.id && ' (you)'}
              </p>
              <p>
                <strong>Receiver:</strong> {session.receiver?.username || 'Not set'} 
                {session.receiverId ? ` (ID: ${session.receiverId})` : ' '}
                {session.receiverId === user?.id && ' (you)'}
                {hasNoReceiver && <WarningBadge>Missing!</WarningBadge>}
              </p>
              <p><strong>Created:</strong> {new Date(session.createdAt).toLocaleString()}</p>
              <p><strong>Last Activity:</strong> {new Date(session.lastActivity).toLocaleString()}</p>
              <p><strong>Messages:</strong> {session.messages?.length || 0}</p>
            </SessionInfo>
            
            <ButtonGroup>
              {isExpired && (
                <Button 
                  primary 
                  onClick={() => activateSession(session.id)}
                >
                  Activate Session
                </Button>
              )}
              
              {hasNoReceiver && suggestedReceiverId && (
                <Button 
                  primary 
                  onClick={() => fixReceiverId(session.id, suggestedReceiverId)}
                >
                  Fix Receiver ID ({suggestedReceiverId})
                </Button>
              )}
            </ButtonGroup>
          </SessionCard>
        );
      })}
    </Container>
  );
};

export default SessionDebugger;
