import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BsTelephone, BsTelephoneX } from 'react-icons/bs';
import { answerCall, sendMessage } from '../services/socketService';
import { setOngoingCall } from '../store/slices/callSlice';
import { playSound, stopSound, CALL_SOUNDS } from '../utils/soundService';
import './FixedCallUI.css';

/**
 * FixedIncomingCallUI Component - Improved version with guaranteed visibility
 * 
 * Displays a notification when a user receives a call with options to accept or reject.
 * Includes a ringtone that plays when a call is incoming.
 */
const FixedIncomingCallUI = () => {
  const dispatch = useDispatch();
  const { incomingCall } = useSelector(state => state.call);
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);
  
  // State for visibility
  const [isVisible, setIsVisible] = useState(false);
  
  // Reference to keep track of the ringtone audio element
  const ringtoneRef = useRef(null);
  
  // Play ringtone when an incoming call is detected
  useEffect(() => {
    if (incomingCall) {
      console.log('FIXED UI: Incoming call detected', incomingCall);
      
      // Play the ringtone with looping enabled
      ringtoneRef.current = playSound(CALL_SOUNDS.RINGTONE, { loop: true });
      
      // Ensure visibility
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
    
    // Stop the ringtone when the component unmounts or incomingCall becomes null
    return () => {
      if (ringtoneRef.current) {
        stopSound(CALL_SOUNDS.RINGTONE);
      }
    };
  }, [incomingCall]);
  
  // Don't render if there's no incoming call or visibility is false
  if (!incomingCall || !isVisible) {
    return null;
  }
  
  const handleAcceptCall = () => {
    console.log('FIXED UI: Accepting call:', incomingCall.id);
    
    // Stop the ringtone
    stopSound(CALL_SOUNDS.RINGTONE);
    
    // Play the connect sound
    playSound(CALL_SOUNDS.CALL_CONNECT);
    
    // Set the call as accepted in Redux
    dispatch(setOngoingCall({ 
      ...incomingCall,
      accepted: true,
      answeredBy: user?.id,
      isInitiator: false
    }));
    
    // Log the accepted call to the chat
    const callAcceptedMessage = {
      senderId: user.id,
      content: "Call accepted",
      type: "call-accepted",
      sessionId: incomingCall.sessionId || currentSession?.id,
      timestamp: new Date().toISOString()
    };
    
    // Send the message to log in the chat
    sendMessage(callAcceptedMessage);
    
    // Notify the caller that we accepted
    const callId = incomingCall.id || incomingCall.callId;
    const sessionId = incomingCall.sessionId || currentSession?.id;
    console.log(`[CALL_DEBUG] FIXED UI: Sending answer-call with: callId=${callId}, accepted=true, sessionId=${sessionId}`);
    answerCall(callId, true, sessionId);
    
    // Hide the UI
    setIsVisible(false);
  };
  
  const handleRejectCall = () => {
    console.log('FIXED UI: Rejecting call:', incomingCall.id);
    
    // Stop the ringtone
    stopSound(CALL_SOUNDS.RINGTONE);
    
    // Play the end call sound
    playSound(CALL_SOUNDS.CALL_END);
    
    // Log the rejected call to the chat
    const callRejectedMessage = {
      senderId: user.id,
      content: "Call rejected",
      type: "call-rejected",
      sessionId: incomingCall.sessionId || currentSession?.id,
      timestamp: new Date().toISOString()
    };
    
    // Send the message to log in the chat
    sendMessage(callRejectedMessage);
    
    // Notify the caller that we rejected
    const callId = incomingCall.id || incomingCall.callId;
    const sessionId = incomingCall.sessionId || currentSession?.id;
    console.log(`[CALL_DEBUG] FIXED UI: Sending answer-call with: callId=${callId}, accepted=false, sessionId=${sessionId}`);
    answerCall(callId, false, sessionId);
    
    // Hide the UI
    setIsVisible(false);
  };
  
  return (
    <div className="fixed-incoming-call">
      <div className="fixed-call-info">
        <div className="fixed-call-title">Incoming Call</div>
        <div className="fixed-call-user">
          {incomingCall?.caller?.username || currentSession?.name || 'User'}
        </div>
        <div className="fixed-call-status">
          Call incoming...
        </div>
      </div>
      
      <div className="fixed-call-actions">
        <button 
          className="fixed-action-button accept"
          onClick={handleAcceptCall}
          aria-label="Accept call"
        >
          <BsTelephone />
          <span>Accept</span>
        </button>
        
        <button 
          className="fixed-action-button reject"
          onClick={handleRejectCall}
          aria-label="Reject call"
        >
          <BsTelephoneX />
          <span>Reject</span>
        </button>
      </div>
    </div>
  );
};

export default FixedIncomingCallUI;
