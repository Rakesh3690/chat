import React from 'react';
import { useSelector } from 'react-redux';
import './call_styles.css';

/**
 * CallLogRenderer Component
 * 
 * Renders call logs in the chat interface.
 * Used to visualize call history within the message flow.
 * 
 * @param {Object} props
 * @param {Object} props.message - The message object containing call information
 */
const CallLogRenderer = ({ message }) => {
  const { currentSession } = useSelector(state => state.session);
  const { user } = useSelector(state => state.auth);
  
  if (!message || !message.type || !message.type.startsWith('call-')) {
    return null;
  }
  
  // Determine recipient name (in a real app, you would get this from your user store)
  const recipientId = message.senderId === user?.id 
    ? (currentSession?.receiverId === user?.id ? currentSession?.initiatorId : currentSession?.receiverId)
    : message.senderId;
  
  const recipientName = `User ${recipientId}`;
  
  // Determine call status from message type
  let status;
  let duration;
  
  switch (message.type) {
    case 'call-started':
      status = 'outgoing';
      break;
    case 'call-missed':
      status = 'missed';
      break;
    case 'call-ended':
      status = 'ended';
      // If call has duration, format it
      if (message.callDuration) {
        const totalSeconds = Math.floor(message.callDuration / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        duration = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      } else {
        duration = '00:00';
      }
      break;
    default:
      status = 'outgoing';
  }
  
  return (
    <div className="call-log-wrapper">
      <CallLog 
        status={status}
        recipient={recipientName}
        timestamp={message.timestamp}
        duration={duration}
      />
    </div>
  );
};

// Inline CallLog component for simplicity
// In a real app, you might want to import this from a separate file
const CallLog = ({ status, recipient, timestamp, duration }) => {
  // Format timestamp for display
  const formatTime = (isoTimestamp) => {
    const date = new Date(isoTimestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  // Set icon and message based on call status
  let statusText = '';
  let statusClass = '';
  
  switch (status) {
    case 'outgoing':
      statusText = 'Outgoing Call';
      statusClass = 'outgoing';
      break;
    case 'missed':
      statusText = 'Missed Call';
      statusClass = 'missed';
      break;
    case 'ended':
      statusText = 'Call Ended';
      statusClass = 'ended';
      break;
    default:
      statusText = 'Call';
      statusClass = '';
  }
  
  return (
    <div className={`call-log ${statusClass}`}>
      <div className="call-log-content">
        <div className="call-log-status">{statusText}</div>
        <div className="call-log-details">
          <span className="call-log-recipient">{recipient}</span>
          <span className="call-log-time">{formatTime(timestamp)}</span>
        </div>
        {duration && (
          <div className="call-log-duration">
            <span>Duration: {duration}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CallLogRenderer;
