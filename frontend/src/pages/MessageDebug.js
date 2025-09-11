import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import apiClient from '../services/apiService';
import styled from 'styled-components';

const Container = styled.div`
  padding: 1rem;
  max-width: 800px;
  margin: 0 auto;
`;

const Title = styled.h1`
  color: #1a73e8;
  margin-bottom: 1rem;
`;

const Section = styled.div`
  margin-bottom: 2rem;
  padding: 1rem;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
`;

const SectionTitle = styled.h2`
  color: #333;
  font-size: 1.2rem;
  margin-bottom: 0.5rem;
`;

const UserInfo = styled.div`
  margin-bottom: 1rem;
  padding: 0.5rem;
  background-color: #f5f7fb;
  border-radius: 4px;
`;

const MessageList = styled.div`
  margin-top: 1rem;
`;

const Message = styled.div`
  padding: 0.5rem;
  margin-bottom: 0.5rem;
  background-color: ${props => props.isOwn ? '#e3f2fd' : '#f5f5f5'};
  border-radius: 4px;
`;

const Button = styled.button`
  background-color: #1a73e8;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  margin-top: 1rem;
  
  &:hover {
    background-color: #0d47a1;
  }
`;

const ErrorMessage = styled.div`
  color: #d32f2f;
  padding: 0.5rem;
  background-color: #ffebee;
  border-radius: 4px;
  margin-top: 1rem;
`;

const MessageDebug = () => {
  const { sessionId } = useParams();
  const [directMessages, setDirectMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);
  const { messages } = useSelector(state => state.message);

  const fetchDirectMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiClient.get(`/messages/${sessionId}?page=1&limit=50`);
      console.log('Direct API call response:', response.data);
      
      setDirectMessages(response.data.messages);
    } catch (err) {
      console.error('Error fetching messages directly:', err);
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) {
      fetchDirectMessages();
    }
  }, [sessionId]);

  return (
    <Container>
      <Title>Message Debug</Title>
      
      <Section>
        <SectionTitle>User Info</SectionTitle>
        <UserInfo>
          <div><strong>User ID:</strong> {user?.id}</div>
          <div><strong>Username:</strong> {user?.username}</div>
        </UserInfo>
      </Section>
      
      <Section>
        <SectionTitle>Session Info</SectionTitle>
        <div><strong>Session ID:</strong> {sessionId}</div>
        <div><strong>Initiator:</strong> {currentSession?.initiator?.username} (ID: {currentSession?.initiator?.id})</div>
        <div><strong>Receiver:</strong> {currentSession?.receiver?.username} (ID: {currentSession?.receiver?.id})</div>
      </Section>
      
      <Section>
        <SectionTitle>Redux Messages ({messages.length})</SectionTitle>
        <MessageList>
          {messages.length === 0 ? (
            <div>No messages in Redux store</div>
          ) : (
            messages.map(msg => (
              <Message key={msg.id} isOwn={msg.senderId === user?.id}>
                <div><strong>From:</strong> {msg.senderId === user?.id ? 'Me' : 'Other'}</div>
                <div><strong>Content:</strong> {msg.content}</div>
                <div><strong>Time:</strong> {new Date(msg.createdAt || msg.timestamp).toLocaleString()}</div>
              </Message>
            ))
          )}
        </MessageList>
      </Section>
      
      <Section>
        <SectionTitle>Direct API Messages ({directMessages.length})</SectionTitle>
        <Button onClick={fetchDirectMessages}>Refresh Messages</Button>
        
        {loading && <div>Loading...</div>}
        {error && <ErrorMessage>{error}</ErrorMessage>}
        
        <MessageList>
          {directMessages.length === 0 ? (
            <div>No messages from direct API call</div>
          ) : (
            directMessages.map(msg => (
              <Message key={msg.id} isOwn={msg.senderId === user?.id}>
                <div><strong>From:</strong> {msg.senderId === user?.id ? 'Me' : 'Other'}</div>
                <div><strong>Content:</strong> {msg.content}</div>
                <div><strong>Time:</strong> {new Date(msg.createdAt || msg.timestamp).toLocaleString()}</div>
              </Message>
            ))
          )}
        </MessageList>
      </Section>
    </Container>
  );
};

export default MessageDebug;
