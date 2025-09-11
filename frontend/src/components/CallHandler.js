import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styled from 'styled-components';
import { 
  setLocalStream, 
  setRemoteStream, 
  endCall as endCallAction, 
  cleanupStreams,
  setCallError
} from '../store/slices/callSlice';
import { BsMicMute, BsMic, BsTelephoneX } from 'react-icons/bs';
import { sendCallSignal, endCallSocket, sendMessage } from '../services/socketService';
import { toast } from 'react-toastify';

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
  background-color: ${props => props.red ? '#e74c3c' : '#3498db'};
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

  &:hover {
    transform: scale(1.1);
    background-color: ${props => props.red ? '#c0392b' : '#2980b9'};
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
`;

const CallUser = styled.div`
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
`;

const CallHandler = () => {
  const dispatch = useDispatch();
  const { incomingCall, ongoingCall, localStream, remoteStream } = useSelector(state => state.call);
  const { user } = useSelector(state => state.auth);
  const { currentSession } = useSelector(state => state.session);
  
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState('initializing');
  
  const peerConnection = useRef(null);
  const timerRef = useRef(null);

  const getOtherUserId = useCallback(() => {
    if (!currentSession) return null;
    
    return currentSession.initiatorId === user?.id 
      ? currentSession.receiverId 
      : currentSession.initiatorId;
  }, [currentSession, user]);
  
  const cleanupCall = useCallback(() => {
    // Stop all tracks in local stream
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    
    // Close peer connection
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    
    // Clear timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Cleanup streams in Redux
    dispatch(cleanupStreams());
    
    // Reset call duration
    setCallDuration(0);
  }, [localStream, dispatch]);
  
  const handleCallEnd = useCallback(() => {
    // Notify the other peer that the call has ended
    if (currentSession) {
      const callId = incomingCall?.id || ongoingCall?.id;
      if (callId) {
        endCallSocket(callId, currentSession.id);
        
        // Add a call-ended message to the chat
        const callEndedMessage = {
          senderId: user.id,
          content: ongoingCall?.accepted ? "Call ended" : "Call cancelled",
          type: "call-ended",
          sessionId: currentSession.id,
          timestamp: new Date().toISOString()
        };
        
        // Send the message via socket
        sendMessage(callEndedMessage);
      }
    }
    
    // Clean up resources
    cleanupCall();
    
    // Update Redux state
    dispatch(endCallAction());
  }, [incomingCall, ongoingCall, currentSession, cleanupCall, dispatch, user]);
  
  const handleAnswerCall = useCallback(async () => {
    try {
      setCallStatus('connecting');
      
      // Set remote description (the caller's offer)
      if (incomingCall?.signalData?.sdp) {
        await peerConnection.current.setRemoteDescription(
          new RTCSessionDescription(incomingCall.signalData.sdp)
        );
        
        // Create answer
        const answer = await peerConnection.current.createAnswer();
        await peerConnection.current.setLocalDescription(answer);
        
        // Send answer to caller
        sendCallSignal(incomingCall.callerId, {
          type: 'answer',
          sdp: peerConnection.current.localDescription
        });
      }
    } catch (error) {
      console.error('Error answering call:', error);
      dispatch(setCallError(error.message));
      handleCallEnd();
    }
  }, [incomingCall, dispatch, handleCallEnd]);
  
  const handleMakeOffer = useCallback(async () => {
    try {
      setCallStatus('calling');
      
      // Create offer
      const offer = await peerConnection.current.createOffer();
      await peerConnection.current.setLocalDescription(offer);
      
      // Send offer to other peer via signaling server
      sendCallSignal(getOtherUserId(), {
        type: 'offer',
        sdp: peerConnection.current.localDescription
      });
    } catch (error) {
      console.error('Error creating offer:', error);
      dispatch(setCallError(error.message));
      handleCallEnd();
    }
  }, [getOtherUserId, dispatch, handleCallEnd]);
  
  const initializeWebRTC = useCallback(async () => {
    try {
      setCallStatus('initializing');
      
      // Create peer connection
      peerConnection.current = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      });
      
      // Get local media stream
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true,
        video: false // Audio call only
      });
      
      dispatch(setLocalStream(stream));
      
      // Add tracks from local stream to peer connection
      stream.getAudioTracks().forEach(track => {
        peerConnection.current.addTrack(track, stream);
      });
      
      // Handle incoming tracks (remote stream)
      peerConnection.current.ontrack = (event) => {
        dispatch(setRemoteStream(event.streams[0]));
      };
      
      // Handle ICE candidates
      peerConnection.current.onicecandidate = (event) => {
        if (event.candidate) {
          // Send ICE candidate to the other peer via signaling server
          const otherUserId = incomingCall 
            ? incomingCall.callerId 
            : getOtherUserId();
            
          sendCallSignal(otherUserId, {
            type: 'ice-candidate',
            candidate: event.candidate
          });
        }
      };
      
      // Handle connection state changes
      peerConnection.current.onconnectionstatechange = () => {
        switch(peerConnection.current.connectionState) {
          case 'connected':
            setCallStatus('connected');
            break;
          case 'disconnected':
          case 'failed':
            handleCallEnd();
            break;
          default:
            break;
        }
      };
      
      // Handle signaling state changes
      peerConnection.current.onsignalingstatechange = () => {
        if (peerConnection.current.signalingState === 'closed') {
          handleCallEnd();
        }
      };
      
      // If we're receiving a call and accepting it
      if (incomingCall && ongoingCall?.accepted) {
        handleAnswerCall();
      } 
      // If we're initiating the call
      else if (ongoingCall && !incomingCall) {
        handleMakeOffer();
      }
      
    } catch (error) {
      console.error('Failed to initialize WebRTC:', error);
      dispatch(setCallError(error.message));
      handleCallEnd();
    }
  }, [incomingCall, ongoingCall, getOtherUserId, handleAnswerCall, handleMakeOffer, handleCallEnd, dispatch]);
  
  // Set up WebRTC when call starts
  useEffect(() => {
    if ((incomingCall || ongoingCall) && !peerConnection.current) {
      initializeWebRTC();
    }
  }, [incomingCall, ongoingCall, initializeWebRTC]);

  // Handle timer for call duration
  useEffect(() => {
    if (ongoingCall?.accepted && !timerRef.current) {
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [ongoingCall]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      cleanupCall();
    };
  }, [cleanupCall]);
  
  const toggleMute = () => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };
  
  const formatCallDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Only show call UI if this user is a participant in the call
  const isCallParticipant = incomingCall || 
                           (ongoingCall && (ongoingCall.isInitiator || ongoingCall.answeredBy === user?.id));
  
  // Don't render if no call is in progress or user is not a participant
  if ((!incomingCall && !ongoingCall) || !isCallParticipant) {
    return null;
  }
  
  // Determine if this user initiated the call
  const isInitiator = ongoingCall?.isInitiator;
  
  // Get other user's name
  const otherUserId = incomingCall ? incomingCall.callerId : getOtherUserId();
  const otherUser = otherUserId; // Should replace with actual user name from contacts
  
  // Determine call state for UI
  let statusText = 'Connecting...';
  if (incomingCall && !ongoingCall) {
    statusText = 'Incoming call...';
  } else if (ongoingCall && !ongoingCall.accepted) {
    statusText = 'Calling...';
  } else if (ongoingCall?.accepted) {
    statusText = 'Connected';
  }
  
  return (
    <CallContainer>
      <CallUser>Call with {otherUser}</CallUser>
      <CallStatus>{statusText}</CallStatus>
      
      {ongoingCall?.accepted && (
        <CallTimer>{formatCallDuration(callDuration)}</CallTimer>
      )}
      
      <CallControls>
        <ControlButton onClick={toggleMute}>
          {isMuted ? <BsMicMute size={20} /> : <BsMic size={20} />}
        </ControlButton>
        <ControlButton onClick={handleCallEnd} red>
          <BsTelephoneX size={20} />
        </ControlButton>
      </CallControls>
    </CallContainer>
  );
};

export default CallHandler;
