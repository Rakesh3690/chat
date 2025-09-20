import React, { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BsTelephone, BsTelephoneX } from 'react-icons/bs';
import { initiateCall, sendMessage } from '../services/socketService';
import { setOngoingCall } from '../store/slices/callSlice';
import './AudioCall.css';

/**
 * AudioCallButton Component
 * 
 * This component renders a call button that initiates or ends an audio call.
 */
const AudioCallButton = () => {
  const dispatch = useDispatch();
  const { currentSession } = useSelector(state => state.session);
  const { user } = useSelector(state => state.auth);
  const { ongoingCall } = useSelector(state => state.call);
  
  const [isCallActive, setIsCallActive] = useState(false);
  
  /**
   * Handles initiating an audio call
   */
  const startAudioCall = useCallback(() => {
    if (!currentSession) {
      console.error('No active chat session');
      return;
    }
    
    console.log('Starting audio call for session:', currentSession.id);
    console.log('Current user:', user);
    console.log('Session details:', currentSession);
    console.log('Is session active?', currentSession.status === 'active');
    
    // Enhanced validation for receiver presence
    const hasReceiver = currentSession.receiverId || 
                        (currentSession.receiver && currentSession.receiver.id);
    
    if (!hasReceiver) {
      console.warn('[CALL_DEBUG] Starting call in a session with no receiver - this may not work!');
      
      // We'll show a warning but still allow the call to proceed
      alert('This chat doesn\'t have a receiver set up yet. The call might not work. Try sending a message first to establish the connection.');
      console.log('[CALL_DEBUG] Warning shown to user about missing receiver');
    }
    
    // Use either the currentSession.id
    const activeSessionId = currentSession.id;

    // Add a message to the chat that a call was initiated
    const callInitiatedMessage = {
      senderId: user.id,
      content: "Started an audio call",
      type: "call-started",
      sessionId: activeSessionId,
      timestamp: new Date().toISOString()
    };
    
    // Send the message
    sendMessage(callInitiatedMessage);
    console.log('Call initiated message sent');

    // Generate a unique call ID
    const callId = Date.now().toString();
    console.log('Generated callId:', callId);

    // Dispatch to Redux to set up call state
    dispatch(setOngoingCall({ 
      id: callId,
      callType: 'audio',
      accepted: false,
      sessionId: activeSessionId,
      isInitiator: true,
      initiatorId: user.id
    }));
    console.log('Call state updated in Redux');

    // Notify the other user through socket
    initiateCall(activeSessionId, 'audio');
    console.log('Call initiated through socket for session:', activeSessionId);
    
    // For debugging socket status
    try {
      const socket = require('../services/socketService').getSocket();
      console.log('Socket connected:', socket.connected);
      console.log('Socket ID:', socket.id);
      console.log('Socket rooms:', socket.rooms);
    } catch (error) {
      console.error('Could not access socket for debugging:', error);
    }
    
    // Update UI state
    setIsCallActive(true);
  }, [currentSession, dispatch, user]);
  
  /**
   * Handle call button click based on current call state
   */
  const handleCallButtonClick = () => {
    if (ongoingCall || isCallActive) {
      // If there's an active call, the CallHandler component will handle ending it
      return;
    } else {
      startAudioCall();
    }
  };
  
  // Update button state based on Redux call state
  React.useEffect(() => {
    console.log('[CALL_DEBUG] AudioCallButton - ongoingCall state changed:', ongoingCall);
    setIsCallActive(!!ongoingCall);
    
    // Additional logging to track the call status for the initiator
    if (ongoingCall?.isInitiator && ongoingCall?.accepted) {
      console.log('[CALL_DEBUG] AudioCallButton - Call was accepted for initiator');
    }
  }, [ongoingCall]);
  
  return (
    <button 
      className={`audio-call-button ${isCallActive ? 'calling' : ''}`}
      onClick={handleCallButtonClick}
      disabled={isCallActive}
    >
      {isCallActive ? <BsTelephoneX /> : <BsTelephone />}
    </button>
  );
};

export default AudioCallButton;
