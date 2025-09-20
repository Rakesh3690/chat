import React from 'react';
import styled from 'styled-components';
import { useDispatch, useSelector } from 'react-redux';
import { BsTelephone, BsTelephoneX } from 'react-icons/bs';
import { answerCall, sendMessage } from '../services/socketService';
import { setOngoingCall } from '../store/slices/callSlice';

const IncomingCallContainer = styled.div`
  position: fixed;
  top: 20px;
  right: 20px;
  width: 300px;
  background-color: #2c3e50;
  border-radius: 10px;
  padding: 15px;
  color: white;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  animation: shake 1.5s cubic-bezier(.36,.07,.19,.97) infinite;

  @keyframes shake {
    0% { transform: translate(0, 0) rotate(0deg); }
    2% { transform: translate(1px, 1px) rotate(0deg); }
    4% { transform: translate(-1px, -1px) rotate(0deg); }
    6% { transform: translate(1px, -1px) rotate(0deg); }
    8% { transform: translate(-1px, 1px) rotate(0deg); }
    10% { transform: translate(0, 0) rotate(0deg); }
    100% { transform: translate(0, 0) rotate(0deg); }
  }
`;

const CallInfo = styled.div`
  margin-bottom: 15px;
  text-align: center;
`;

const CallerName = styled.h3`
  margin: 0 0 10px 0;
  font-size: 18px;
`;

const CallType = styled.p`
  margin: 0;
  font-size: 14px;
  opacity: 0.8;
`;

const CallActions = styled.div`
  display: flex;
  justify-content: space-around;
  width: 100%;
`;

const ActionButton = styled.button`
  background-color: ${props => props.accept ? '#2ecc71' : '#e74c3c'};
  color: white;
  border: none;
  border-radius: 50%;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    transform: scale(1.1);
    background-color: ${props => props.accept ? '#27ae60' : '#c0392b'};
  }
`;

const IncomingCallUI = ({ incomingCall }) => {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);
  
  if (!incomingCall) return null;
  
  const handleAcceptCall = () => {
    console.log('[CALL_DEBUG] IncomingCallUI: Accepting call:', incomingCall.id || incomingCall.callId);
    
    // Set the call as accepted in Redux
    dispatch(setOngoingCall({ 
      ...incomingCall,
      accepted: true,
      status: 'connected',
      answeredBy: user?.id,
      isInitiator: false
    }));
    
    // Notify the caller that we accepted
    const callId = incomingCall.id || incomingCall.callId;
    console.log(`[CALL_DEBUG] IncomingCallUI: Sending answer-call with: callId=${callId}, accepted=true, sessionId=${incomingCall.sessionId}`);
    answerCall(callId, true, incomingCall.sessionId);
  };
  
  const handleRejectCall = () => {
    console.log('[CALL_DEBUG] IncomingCallUI: Rejecting call:', incomingCall.id || incomingCall.callId);
    
    // Notify the caller that we rejected
    const callId = incomingCall.id || incomingCall.callId;
    console.log(`[CALL_DEBUG] IncomingCallUI: Sending answer-call with: callId=${callId}, accepted=false, sessionId=${incomingCall.sessionId}`);
    answerCall(callId, false, incomingCall.sessionId);
    
    // Add a missed call message to the chat
    const missedCallMessage = {
      senderId: user?.id,
      content: "Missed call",
      type: "call-missed",
      sessionId: incomingCall.sessionId,
      timestamp: new Date().toISOString()
    };
    
    // Send the message via socket
    sendMessage(missedCallMessage);
  };
  
  return (
    <IncomingCallContainer>
      <CallInfo>
        <CallerName>Incoming Call from {incomingCall.caller?.username || incomingCall.callerId}</CallerName>
        <CallType>{incomingCall.callType === 'audio' ? 'Audio Call' : 'Video Call'}</CallType>
      </CallInfo>
      <CallActions>
        <ActionButton accept onClick={handleAcceptCall}>
          <BsTelephone size={24} />
        </ActionButton>
        <ActionButton onClick={handleRejectCall}>
          <BsTelephoneX size={24} />
        </ActionButton>
      </CallActions>
    </IncomingCallContainer>
  );
};

export default IncomingCallUI;
