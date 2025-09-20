import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import styled from 'styled-components';
import { 
  BsMicMute, BsMic, BsTelephoneX, 
  BsCameraVideoFill, BsVolumeUpFill, BsVolumeDownFill 
} from 'react-icons/bs';
import { endCallSocket, sendMessage } from '../services/socketService';
import { endCall } from '../store/slices/callSlice';
import { formatCallDuration } from '../utils/callUtils';
import { playSound, stopSound, CALL_SOUNDS } from '../utils/soundService';

// Styled components for the call UI
const CallContainer = styled.div`
  position: fixed;
  bottom: 100px;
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
`;

const CallControls = styled.div`
  display: flex;
  justify-content: space-around;
  width: 100%;
  margin-top: 15px;
`;

const ControlButton = styled.button`
  background-color: ${props => props.red ? '#e74c3c' : props.purple ? '#9b59b6' : '#3498db'};
  color: white;
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;

  &:hover {
    transform: scale(1.1);
    background-color: ${props => 
      props.red ? '#c0392b' : 
      props.purple ? '#8e44ad' : 
      '#2980b9'};
  }
  
  &.active {
    background-color: ${props => 
      props.red ? '#e74c3c' : 
      props.purple ? '#9b59b6' : 
      '#2ecc71'};
  }
`;

const CallStatus = styled.div`
  margin: 10px 0;
  font-size: 16px;
`;

const CallTimer = styled.div`
  font-size: 20px;
  font-weight: bold;
  margin: 5px 0;
  font-family: monospace;
`;

const CallUser = styled.div`
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
`;

/**
 * SimpleCallHandler Component
 * 
 * A comprehensive call handler that shows the ongoing call UI
 * and provides controls for mute, speaker, video conversion, and ending the call.
 */
const SimpleCallHandler = () => {
  const dispatch = useDispatch();
  const { ongoingCall, localStream } = useSelector(state => state.call);
  const { currentSession } = useSelector(state => state.session);
  const { user } = useSelector(state => state.auth);
  
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState('connecting');
  
  const timerRef = useRef(null);
  
  // Start timer when call is connected
  useEffect(() => {
    // Check if the call is accepted or has a connected status from Redux
    // This will work for both incoming and outgoing calls
    if ((ongoingCall?.accepted || ongoingCall?.status === 'connected') && !timerRef.current) {
      console.log('[CALL_DEBUG] Call connected, starting timer and updating UI');
      
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
      
      // Update UI state to show connected status
      setCallStatus('connected');
      
      // Play the connect sound when call is accepted
      playSound(CALL_SOUNDS.CALL_CONNECT);
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [ongoingCall]);
  
  // Debug logging for call state changes
  useEffect(() => {
    console.log('[CALL_DEBUG] Call state changed in SimpleCallHandler:', {
      hasOngoingCall: !!ongoingCall,
      ongoingCallDetails: ongoingCall,
      callStatus,
      callDuration
    });
  }, [ongoingCall, callStatus, callDuration]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);
  
  const handleEndCall = () => {
    // Clear timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Play the end call sound
    playSound(CALL_SOUNDS.CALL_END);
    
    // Calculate call duration
    const duration = callDuration; // in seconds
    
    // Send call ended message
    if (currentSession) {
      const callEndedMessage = {
        senderId: user.id,
        content: `Call ended - Duration: ${formatCallDuration(duration)}`,
        type: "call-ended",
        sessionId: currentSession.id,
        timestamp: new Date().toISOString(),
        callDuration: duration * 1000 // convert to milliseconds for consistency
      };
      
      sendMessage(callEndedMessage);
    }
    
    // Notify the other user
    if (ongoingCall) {
      endCallSocket(ongoingCall.id, currentSession?.id);
    }
    
    // Update Redux state
    dispatch(endCall());
  };
  
  const toggleMute = () => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      if (audioTracks.length > 0) {
        const newMuteState = !isMuted;
        audioTracks.forEach(track => {
          track.enabled = !newMuteState;
        });
        setIsMuted(newMuteState);
      }
    } else {
      // Fallback if no localStream is available yet
      setIsMuted(!isMuted);
    }
  };
  
  const toggleSpeaker = () => {
    // In a real implementation, this would use the Web Audio API
    // to route audio to different outputs
    setIsSpeakerOn(!isSpeakerOn);
    console.log(`Speaker ${!isSpeakerOn ? 'on' : 'off'}`);
  };
  
  const convertToVideoCall = () => {
    // In a real implementation, this would:
    // 1. Notify the other party about converting to video
    // 2. Get local video stream
    // 3. Add video track to the peer connection
    console.log('Converting to video call - functionality to be implemented');
    // Implementation placeholder for video conversion
  };
  
  // Don't render if no call is in progress
  if (!ongoingCall) {
    return null;
  }
  
  // Determine the call status text based on state
  let statusDisplay = callStatus;
  
  // Add detailed debugging to troubleshoot call status
  console.log('[CALL_DEBUG] Determining call status display:', {
    localCallStatus: callStatus,
    ongoingCallStatus: ongoingCall?.status,
    ongoingCallAccepted: ongoingCall?.accepted,
    isInitiator: ongoingCall?.isInitiator,
    answeredBy: ongoingCall?.answeredBy
  });
  
  // Override the status display if needed based on Redux state
  if (ongoingCall.status === 'connected' || ongoingCall.accepted) {
    statusDisplay = 'Connected';
    console.log('[CALL_DEBUG] Setting status display to Connected');
  } else if (ongoingCall.status) {
    // Capitalize first letter for display
    statusDisplay = ongoingCall.status.charAt(0).toUpperCase() + ongoingCall.status.slice(1);
    console.log(`[CALL_DEBUG] Setting status display to ${statusDisplay} from ongoingCall.status`);
  } else if (ongoingCall.isInitiator && !ongoingCall.accepted) {
    statusDisplay = 'Calling...';
    console.log('[CALL_DEBUG] Setting status display to Calling... for initiator');
  }
  
  // Determine other user name (in a real app, you would get this from your contacts)
  const otherUser = currentSession?.name || "User";
  
  return (
    <CallContainer>
      <CallUser>Call with {otherUser}</CallUser>
      <CallStatus>{statusDisplay}</CallStatus>
      
      {(ongoingCall.accepted || ongoingCall.status === 'connected') && (
        <CallTimer>{formatCallDuration(callDuration)}</CallTimer>
      )}
      
      <CallControls>
        <ControlButton 
          onClick={toggleMute} 
          className={isMuted ? 'active' : ''}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <BsMicMute size={20} /> : <BsMic size={20} />}
        </ControlButton>
        
        <ControlButton 
          onClick={convertToVideoCall}
          purple
          title="Switch to Video"
        >
          <BsCameraVideoFill size={20} />
        </ControlButton>
        
        <ControlButton 
          onClick={handleEndCall} 
          red
          title="End Call"
        >
          <BsTelephoneX size={20} />
        </ControlButton>
        
        <ControlButton 
          onClick={toggleSpeaker}
          className={isSpeakerOn ? 'active' : ''}
          title={isSpeakerOn ? "Speaker Off" : "Speaker On"}
        >
          {isSpeakerOn ? <BsVolumeUpFill size={20} /> : <BsVolumeDownFill size={20} />}
        </ControlButton>
      </CallControls>
    </CallContainer>
  );
};

export default SimpleCallHandler;
