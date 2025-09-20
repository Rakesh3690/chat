import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BsTelephone, BsTelephoneX } from 'react-icons/bs';
import { answerCall, sendMessage, getSocket } from '../services/socketService';
import { setOngoingCall } from '../store/slices/callSlice';
import { playSound, stopSound, CALL_SOUNDS } from '../utils/soundService';
import './CallUI.css';

/**
 * EnhancedIncomingCallUI Component
 * 
 * Displays a notification when a user receives a call with options to accept or reject.
 * Includes a ringtone that plays when a call is incoming.
 */
const EnhancedIncomingCallUI = () => {
  const dispatch = useDispatch();
  const { incomingCall } = useSelector(state => state.call);
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);
  const [visible, setVisible] = useState(false);
  const [audioError, setAudioError] = useState(null);
  
  // Reference to keep track of the ringtone audio element
  const ringtoneRef = useRef(null);
  
  // Debug socket connection when component mounts
  useEffect(() => {
    const socket = getSocket();
    console.log('[CALL_DEBUG] EnhancedIncomingCallUI - Socket connected:', socket.connected);
    console.log('[CALL_DEBUG] EnhancedIncomingCallUI - Socket ID:', socket.id);
    console.log('[CALL_DEBUG] EnhancedIncomingCallUI - Current Redux state:', {
      incomingCall: incomingCall ? 'present' : 'null',
      user: user?.id || 'null',
      session: currentSession?.id || 'null'
    });
    
    // Debug incoming-call event handler
    socket.on('incoming-call', (callData) => {
      console.log('[CALL_DEBUG] Direct incoming-call event listener triggered with data:', callData);
    });
    
    return () => {
      // Clean up listener
      socket.off('incoming-call');
    };
  }, []);
  
  // Play ringtone when an incoming call is detected
  useEffect(() => {
    console.log('[CALL_DEBUG] incomingCall state changed:', incomingCall);
    
    if (incomingCall) {
      console.log('[CALL_DEBUG] Incoming call detected:', incomingCall);
      console.log('[CALL_DEBUG] Current user:', user?.id);
      console.log('[CALL_DEBUG] Current session:', currentSession?.id);
      console.log('[CALL_DEBUG] Call details:', {
        callId: incomingCall.callId || incomingCall.id,
        caller: incomingCall.caller?.username || 'Unknown',
        callerId: incomingCall.caller?.id || 'Unknown',
        sessionId: incomingCall.sessionId || currentSession?.id
      });
      
      setVisible(true);
      setAudioError(null);
      
      // Play the ringtone with looping enabled
      try {
        console.log('[CALL_DEBUG] Attempting to play ringtone:', CALL_SOUNDS.RINGTONE);
        ringtoneRef.current = playSound(CALL_SOUNDS.RINGTONE, { loop: true });
        console.log('[CALL_DEBUG] Ringtone audio element created:', ringtoneRef.current ? 'yes' : 'no');
        
        if (!ringtoneRef.current) {
          setAudioError('Failed to create audio element');
        } else {
          // Add error event listener to audio element
          ringtoneRef.current.addEventListener('error', (e) => {
            console.error('[CALL_DEBUG] Audio error event:', e);
            setAudioError(`Audio error: ${e.target.error?.message || 'Unknown error'}`);
          });
        }
      } catch (error) {
        console.error('[CALL_DEBUG] Failed to play ringtone:', error);
        setAudioError(`Error: ${error.message}`);
      }
    } else {
      console.log('[CALL_DEBUG] No incoming call, hiding UI');
      setVisible(false);
    }
    
    // Stop the ringtone when the component unmounts or incomingCall becomes null
    return () => {
      if (ringtoneRef.current) {
        console.log('[CALL_DEBUG] Stopping ringtone and cleaning up');
        stopSound(CALL_SOUNDS.RINGTONE);
        ringtoneRef.current = null;
      }
    };
  }, [incomingCall, user, currentSession]);
  
  
  // Don't render if there's no incoming call
  if (!visible || !incomingCall) {
    return null;
  }
  
  const handleAcceptCall = () => {
    console.log('[CALL_DEBUG] Accepting call:', incomingCall.id || incomingCall.callId);
    
    // Stop the ringtone
    stopSound(CALL_SOUNDS.RINGTONE);
    
    // Play the connect sound
    try {
      playSound(CALL_SOUNDS.CALL_CONNECT);
    } catch (error) {
      console.error('[CALL_DEBUG] Failed to play connect sound:', error);
    }
    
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
    console.log(`[CALL_DEBUG] Sending answer-call with: callId=${callId}, accepted=true, sessionId=${sessionId}`);
    answerCall(callId, true, sessionId);
  };
  
  const handleRejectCall = () => {
    console.log('[CALL_DEBUG] Rejecting call:', incomingCall.id || incomingCall.callId);
    
    // Stop the ringtone
    stopSound(CALL_SOUNDS.RINGTONE);
    
    // Play the end call sound
    try {
      playSound(CALL_SOUNDS.CALL_END);
    } catch (error) {
      console.error('[CALL_DEBUG] Failed to play end call sound:', error);
    }
    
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
    console.log(`[CALL_DEBUG] Sending call-response with: callId=${callId}, accepted=false, sessionId=${sessionId}`);
    answerCall(callId, false, sessionId);
  };
  
  return (
    <div className="incoming-call-notification">
      <div className="incoming-call-info">
        <div className="incoming-call-title">Incoming Call</div>
        <div className="incoming-call-user">
          {incomingCall?.caller?.username || currentSession?.name || 'User'}
        </div>
        <div className="incoming-call-status">
          Call incoming...
        </div>
        {audioError && (
          <div className="incoming-call-error">
            Audio error: {audioError}
          </div>
        )}
        <div className="incoming-call-debug">
          CallID: {incomingCall.id || incomingCall.callId || 'Unknown'}
        </div>
      </div>
      
      <div className="incoming-call-actions">
        <button 
          className="call-action-button accept"
          onClick={handleAcceptCall}
          aria-label="Accept call"
        >
          <BsTelephone />
          <span>Accept</span>
        </button>
        
        <button 
          className="call-action-button reject"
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

export default EnhancedIncomingCallUI;
