import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { createSession, getUserSessions } from '../store/slices/sessionSlice';
import { getRecentContacts } from '../store/slices/userSlice';
import { logout } from '../store/slices/authSlice';
import styled from 'styled-components';
import { QRCodeSVG } from 'qrcode.react';

const HomeContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f5f7fb;
`;

const Header = styled.header`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #1a73e8;
  color: white;
`;

const Logo = styled.h1`
  margin: 0;
  font-size: 1.5rem;
`;

const Nav = styled.nav`
  display: flex;
  align-items: center;
`;

const NavLink = styled(Link)`
  color: white;
  text-decoration: none;
  margin-left: 1.5rem;
  font-weight: 500;
  
  &:hover {
    text-decoration: underline;
  }
`;

const Button = styled.button`
  background-color: transparent;
  color: white;
  border: none;
  font-weight: 500;
  font-size: 1rem;
  cursor: pointer;
  margin-left: 1.5rem;
  
  &:hover {
    text-decoration: underline;
  }
`;

const Content = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const Section = styled.section`
  background-color: white;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 2rem;
  width: 100%;
  max-width: 500px;
  margin-bottom: 2rem;
`;

const SectionTitle = styled.h2`
  margin-top: 0;
  margin-bottom: 1.5rem;
  color: #333;
  font-size: 1.25rem;
  text-align: center;
`;

const ActionButton = styled.button`
  width: 100%;
  padding: 0.75rem;
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-bottom: 1rem;
  
  &:hover {
    background-color: #0d66da;
  }
  
  &:disabled {
    background-color: #a0c3ff;
    cursor: not-allowed;
  }
`;

const Input = styled.input`
  width: 100%;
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

const OrDivider = styled.div`
  display: flex;
  align-items: center;
  margin: 1.5rem 0;
  
  &:before, &:after {
    content: '';
    flex: 1;
    border-bottom: 1px solid #ddd;
  }
  
  span {
    margin: 0 10px;
    color: #777;
    font-size: 0.9rem;
  }
`;

const QRCodeContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 1.5rem;
  padding: 1.5rem;
  background-color: #f8f8f8;
  border-radius: 8px;
`;

const QRCodeInstructions = styled.p`
  text-align: center;
  margin-bottom: 1.5rem;
  color: #555;
`;

const ContactsList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
`;

const ContactItem = styled.li`
  display: flex;
  align-items: center;
  padding: 0.75rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #f5f5f5;
  }
`;

const Avatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #1a73e8;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  margin-right: 1rem;
  background-image: ${props => props.src ? `url(${props.src})` : 'none'};
  background-size: cover;
  background-position: center;
`;

const ContactInfo = styled.div`
  flex: 1;
`;

const ContactName = styled.div`
  font-weight: 500;
`;

const LastSeen = styled.div`
  font-size: 0.875rem;
  color: #777;
`;

const StatusIndicator = styled.div`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: ${props => props.online ? '#4caf50' : '#9e9e9e'};
  margin-left: 0.5rem;
`;

const formatLastSeen = (date) => {
  if (!date) return 'Never';
  
  const lastSeen = new Date(date);
  const now = new Date();
  const diffMinutes = Math.floor((now - lastSeen) / (1000 * 60));
  
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} minutes ago`;
  
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} days ago`;
  
  return lastSeen.toLocaleDateString();
};

const Home = () => {
  const [sessionId, setSessionId] = useState('');
  const [creating, setCreating] = useState(false);
  const [newSessionId, setNewSessionId] = useState(null);
  const [qrValue, setQrValue] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { user } = useSelector((state) => state.auth);
  const { sessionId: reduxSessionId, qrCodeData, loading } = useSelector((state) => state.session);
  
  // Log Redux state values
  useEffect(() => {
    console.log('Redux session state:', { reduxSessionId, qrCodeData, loading });
  }, [reduxSessionId, qrCodeData, loading]);
  
  // Add a useEffect to monitor changes to newSessionId
  useEffect(() => {
    console.log('newSessionId changed to:', newSessionId);
    console.log('qrValue changed to:', qrValue);
  }, [newSessionId, qrValue]);
  
  const handleCreateSession = async () => {
    try {
      setCreating(true);
      const result = await dispatch(createSession()).unwrap();
      console.log('Session creation result (in component):', result);
      if (result && result.sessionId) {
        // Set state (even though we're navigating away)
        setNewSessionId(result.sessionId);
        setQrValue(`${window.location.origin}/chat/${result.sessionId}`);
        console.log('Navigating to chat with session ID:', result.sessionId);
        
        // Automatically navigate to the chat page
        navigate(`/chat/${result.sessionId}`);
      } else {
        console.error('Missing session ID in response', result);
      }
    } catch (error) {
      console.error('Failed to create session:', error);
    } finally {
      setCreating(false);
    }
  };
  
  const handleJoinSession = () => {
    if (sessionId.trim()) {
      navigate(`/chat/${sessionId}`);
    }
  };
  
  const handleEnterSession = () => {
    if (newSessionId) {
      navigate(`/chat/${newSessionId}`);
    }
  };
  
  const handleLogout = () => {
    dispatch(logout());
  };
  
  if (!user) {
    return (
      <HomeContainer>
        <Header>
          <Logo>Chat App</Logo>
          <Nav>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </Nav>
        </Header>
        <Content>
          <Section>
            <SectionTitle>Welcome to Chat App</SectionTitle>
            <p style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              Please log in or register to start chatting
            </p>
            <ActionButton onClick={() => navigate('/login')}>
              Login
            </ActionButton>
            <ActionButton onClick={() => navigate('/register')}>
              Register
            </ActionButton>
          </Section>
        </Content>
      </HomeContainer>
    );
  }
  
  return (
    <HomeContainer>
      <Header>
        <Logo>Chat App</Logo>
        <Nav>
          <NavLink to="/profile">Profile</NavLink>
          <Button onClick={handleLogout}>Logout</Button>
        </Nav>
      </Header>
      
      <Content>
        <Section>
          <SectionTitle>Join a Chat Session</SectionTitle>
          <Input
            type="text"
            placeholder="Enter Session ID"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          />
          <ActionButton 
            onClick={handleJoinSession}
            disabled={!sessionId.trim()}
          >
            Join Session
          </ActionButton>
          
          <OrDivider>
            <span>OR</span>
          </OrDivider>
          
          <ActionButton 
            onClick={() => navigate('/scan')}
            style={{ backgroundColor: '#4caf50' }}
          >
            Scan QR Code
          </ActionButton>
          
          <OrDivider>
            <span>OR</span>
          </OrDivider>
          
          {!newSessionId ? (
            <ActionButton 
              onClick={handleCreateSession}
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create New Session'}
            </ActionButton>
          ) : (
            <>
              <QRCodeContainer>
                <QRCodeInstructions>
                  Scan this QR code to join the session or share the Session ID below
                </QRCodeInstructions>
                <QRCodeSVG value={qrValue} size={200} />
                <p style={{ marginTop: '1rem', fontWeight: 'bold' }}>
                  Session ID: {newSessionId}
                </p>
                <ActionButton 
                  onClick={() => {
                    navigator.clipboard.writeText(newSessionId);
                    alert('Session ID copied to clipboard!');
                  }}
                  style={{ marginTop: '1rem', backgroundColor: '#673ab7' }}
                >
                  Copy Session ID
                </ActionButton>
              </QRCodeContainer>
              <ActionButton 
                onClick={handleEnterSession}
                style={{ marginTop: '1rem' }}
              >
                Enter Session
              </ActionButton>
            </>
          )}
        </Section>
      </Content>
    </HomeContainer>
  );
};

export default Home;
