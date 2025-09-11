import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { joinSession, getSession } from '../store/slices/sessionSlice';
import styled from 'styled-components';
import { authenticateSocket } from '../services/socketService';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 1rem;
  background-color: #f5f7fb;
`;

const Card = styled.div`
  background-color: white;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 2rem;
  width: 100%;
  max-width: 500px;
`;

const Title = styled.h1`
  color: #1a73e8;
  margin-bottom: 1.5rem;
  text-align: center;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
`;

const Input = styled.input`
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
  margin-bottom: 1rem;
  
  &:focus {
    outline: none;
    border-color: #1a73e8;
  }
`;

const Button = styled.button`
  padding: 0.75rem;
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  margin-bottom: 1rem;
  
  &:hover {
    background-color: #0d66da;
  }
  
  &:disabled {
    background-color: #a0c3ff;
    cursor: not-allowed;
  }
`;

const ErrorMessage = styled.div`
  color: #d32f2f;
  margin-bottom: 1rem;
`;

const InfoMessage = styled.div`
  margin-top: 1rem;
  padding: 1rem;
  background-color: #f5f5f5;
  border-radius: 4px;
  white-space: pre-wrap;
  overflow-x: auto;
`;

const TestJoin = () => {
  const [sessionId, setSessionId] = useState('');
  const [showDebug, setShowDebug] = useState(false);
  const [debugInfo, setDebugInfo] = useState('');
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { loading, error, currentSession } = useSelector((state) => state.session);
  const { user } = useSelector((state) => state.auth);
  
  const handleSubmit = (e) => {
    e.preventDefault();
    if (sessionId.trim()) {
      console.log('Joining session:', sessionId);
      dispatch(joinSession(sessionId))
        .unwrap()
        .then((response) => {
          console.log('Join session success:', response);
          // Navigate to chat page with session ID
          navigate(`/chat/${sessionId}`);
        })
        .catch((err) => {
          console.error('Join session error:', err);
          setDebugInfo(JSON.stringify(err, null, 2));
          setShowDebug(true);
        });
    }
  };
  
  const handleGetSession = () => {
    if (sessionId.trim()) {
      console.log('Getting session:', sessionId);
      dispatch(getSession(sessionId))
        .unwrap()
        .then((response) => {
          console.log('Get session success:', response);
          setDebugInfo(JSON.stringify(response, null, 2));
          setShowDebug(true);
          
          // Authenticate socket with user and session IDs
          if (user) {
            authenticateSocket(user.id, sessionId);
          }
        })
        .catch((err) => {
          console.error('Get session error:', err);
          setDebugInfo(JSON.stringify(err, null, 2));
          setShowDebug(true);
        });
    }
  };
  
  useEffect(() => {
    if (currentSession) {
      setDebugInfo(JSON.stringify(currentSession, null, 2));
    }
  }, [currentSession]);
  
  return (
    <Container>
      <Card>
        <Title>Test Session Join</Title>
        
        {error && <ErrorMessage>{error}</ErrorMessage>}
        
        <Form onSubmit={handleSubmit}>
          <Input
            type="text"
            placeholder="Enter Session ID"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          />
          
          <Button type="submit" disabled={loading || !sessionId.trim()}>
            {loading ? 'Joining...' : 'Join Session'}
          </Button>
          
          <Button 
            type="button" 
            onClick={handleGetSession}
            disabled={loading || !sessionId.trim()}
          >
            Get Session Info
          </Button>
        </Form>
        
        {showDebug && (
          <InfoMessage>
            <h3>Debug Information</h3>
            <pre>{debugInfo}</pre>
          </InfoMessage>
        )}
      </Card>
    </Container>
  );
};

export default TestJoin;
