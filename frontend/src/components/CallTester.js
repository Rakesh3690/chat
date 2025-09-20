import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setIncomingCall } from '../store/slices/callSlice';
import styled from 'styled-components';

const TestContainer = styled.div`
  position: fixed;
  bottom: 20px;
  left: 20px;
  z-index: 999;
  background: rgba(0, 0, 0, 0.7);
  padding: 10px;
  border-radius: 5px;
  color: white;
`;

const TestButton = styled.button`
  background: #e74c3c;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  margin-left: 10px;
`;

/**
 * Call Test Component - Simulates incoming calls for testing
 */
const CallTester = () => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);
  
  const simulateIncomingCall = () => {
    // Create fake incoming call data
    const fakeCallData = {
      callId: 'test-call-' + Date.now(),
      caller: {
        id: user?.id === 1 ? 2 : 1, // Use a different ID than the current user
        username: 'Test Caller',
        profilePicture: null
      },
      callType: 'audio',
      sessionId: currentSession?.id || 1
    };
    
    console.log('Simulating incoming call with data:', fakeCallData);
    
    // Dispatch the action to set incoming call
    dispatch(setIncomingCall(fakeCallData));
  };
  
  return (
    <TestContainer>
      <span>Test Tools:</span>
      <TestButton onClick={simulateIncomingCall}>
        Simulate Incoming Call
      </TestButton>
    </TestContainer>
  );
};

export default CallTester;
