import React, { useState, useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BsTelephone, BsTelephoneX } from 'react-icons/bs';
import { initiateCall, sendMessage } from '../../services/socketService';
import { setOngoingCall } from '../../store/slices/callSlice';
import './call_styles.css';

/**
 * AudioCallButton Component
 * 
 * Renders a button that initiates an audio call with the current chat partner.
 * Changes appearance based on call state (idle, calling, on call).
 */
const AudioCallButton = () => {
  const dispatch = useDispatch();
  const { currentSession } = useSelector(state => state.session);
  const { user } = useSelector(state => state.auth);
  const { ongoingCall } = useSelector(state => state.call);
  
  const [isCallActive, setIsCallActive] = useState(false);
  
  // Check if there's an ongoing call when component mounts
  useEffect(() => {
    setIsCallActive(!!ongoingCall);
  }, [ongoingCall]);
  
  /**
   * Handles the audio call initiation
   * - Disables the call button
   * - Signals the backend through Socket.IO
   * - Creates a call log entry in the chat
   */
  const startAudioCall = useCallback(() => {
    if (!currentSession) {
      console.error('No active chat session');
      return;
    }
    
    // Mark button as calling state
    setIsCallActive(true);
    
    // Get recipient ID from session
    const recipientId = currentSession.initiatorId === user.id 
      ? currentSession.receiverId 
      : currentSession.initiatorId;
    
    // Log call initiation in chat
    const callStartMessage = {
      senderId: user.id,
      content: "Outgoing call",
      type: "call-started",
      sessionId: currentSession.id,
      timestamp: new Date().toISOString()
    };
    
    // Send call initiation message to chat
    sendMessage(callStartMessage);
    
    // Initiate the call via socket
    initiateCall(currentSession.id, 'audio');
    
    // Update Redux state with call information
    dispatch(setOngoingCall({
      sessionId: currentSession.id,
      callType: 'audio',
      isInitiator: true,
      startTime: new Date().toISOString()
    }));
  }, [currentSession, user, dispatch]);
  
  /**
   * Handle call button click based on current call state
   * - If no call is active, start a new call
   * - The end call functionality is handled by the CallHandler component
   */
  const handleCallButtonClick = () => {
    if (!isCallActive) {
      startAudioCall();
    }
    // End call functionality is handled by the CallHandler component
  };
  
  return (
    <button 
      id="audio-call-button"
      className={`audio-call-button ${isCallActive ? 'calling' : ''}`}
      onClick={handleCallButtonClick}
      disabled={isCallActive}
      aria-label={isCallActive ? "On a call" : "Start audio call"}
    >
      {isCallActive ? (
        <BsTelephoneX className="call-icon" />
      ) : (
        <BsTelephone className="call-icon" />
      )}
    </button>
  );
};

export default AudioCallButton;
