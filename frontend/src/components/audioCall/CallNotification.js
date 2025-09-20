import React, { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import './call_styles.css';

/**
 * CallNotification Component
 * 
 * Displays a notification about the current call status.
 * Shows different states: connecting, on call, call ended.
 */
const CallNotification = () => {
  const { ongoingCall, incomingCall } = useSelector(state => state.call);
  const { currentSession } = useSelector(state => state.session);
  const { user } = useSelector(state => state.auth);
  
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const timerRef = useRef(null);

  // Determine the other user in the conversation
  const getOtherUserName = () => {
    if (!currentSession) return 'User';
    
    // In a real app, you would look up the user's name from your user store
    // For now, we'll just use the ID
    return currentSession.initiatorId === user?.id 
      ? `User ${currentSession.receiverId}` 
      : `User ${currentSession.initiatorId}`;
  };

  // Format seconds to MM:SS
  const formatCallDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Set up and clean up timer for call duration
  useEffect(() => {
    // Clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // If there's an accepted call, start the timer
    if (ongoingCall?.accepted) {
      setCallDuration(0);
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    
    // Clean up on unmount
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [ongoingCall?.accepted]);

  // Update notification status based on call state
  useEffect(() => {
    if (incomingCall) {
      setStatus('incoming');
      setVisible(true);
    } else if (ongoingCall) {
      if (!ongoingCall.accepted) {
        setStatus('connecting');
        setVisible(true);
      } else {
        setStatus('connected');
        setVisible(true);
      }
    } else {
      // Briefly show call ended, then hide
      if (status === 'connected') {
        setStatus('ended');
        // Hide the notification after 3 seconds
        setTimeout(() => {
          setVisible(false);
        }, 3000);
      } else {
        setVisible(false);
      }
    }
  }, [incomingCall, ongoingCall, status]);

  // Don't render if not visible
  if (!visible) return null;

  // Determine message based on status
  let statusMessage = '';
  switch (status) {
    case 'incoming':
      statusMessage = `Incoming call from ${getOtherUserName()}`;
      break;
    case 'connecting':
      statusMessage = `Calling ${getOtherUserName()}...`;
      break;
    case 'connected':
      statusMessage = `On a call with ${getOtherUserName()} • ${formatCallDuration(callDuration)}`;
      break;
    case 'ended':
      statusMessage = 'Call ended';
      break;
    default:
      statusMessage = 'Call status';
  }

  return (
    <div className={`call-notification ${status}`}>
      <div className="call-notification-content">
        <span className="call-status-text">{statusMessage}</span>
      </div>
    </div>
  );
};

export default CallNotification;
