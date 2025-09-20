import React from 'react';
import { useSelector } from 'react-redux';
import CallHandler from '../CallHandler';
import IncomingCallUI from '../IncomingCallUI';
import CallNotification from './CallNotification';
import AudioCallButton from './AudioCallButton';

/**
 * AudioCallIntegration Component
 * 
 * This component integrates all audio call related components
 * and provides a centralized point for managing call UI elements.
 */
const AudioCallIntegration = () => {
  const { incomingCall, ongoingCall } = useSelector(state => state.call);
  
  return (
    <>
      {/* Audio call notification - shows call status */}
      <CallNotification />
      
      {/* Incoming call UI - shown when receiving a call */}
      {incomingCall && <IncomingCallUI incomingCall={incomingCall} />}
      
      {/* Call handler - manages ongoing call UI and logic */}
      {ongoingCall && <CallHandler />}
    </>
  );
};

export default AudioCallIntegration;
