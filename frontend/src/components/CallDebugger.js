import React, { useEffect } from 'react';
import { useSelector } from 'react-redux';

// This component will help debug call-related state
const CallDebugger = () => {
  const { incomingCall, ongoingCall } = useSelector(state => state.call);
  
  useEffect(() => {
    // Log when incoming or ongoing call state changes
    console.log('Call state changed:', { 
      hasIncomingCall: !!incomingCall, 
      incomingCallDetails: incomingCall,
      hasOngoingCall: !!ongoingCall,
      ongoingCallDetails: ongoingCall
    });
  }, [incomingCall, ongoingCall]);
  
  // This component doesn't render anything visible
  return null;
};

export default CallDebugger;
