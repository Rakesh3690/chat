import React from 'react';
import { useSelector } from 'react-redux';
import { 
  BsTelephone, BsTelephoneX, BsTelephoneOutbound, 
  BsTelephoneInbound, BsTelephonePlus 
} from 'react-icons/bs';
import './AudioCall.css';
import { formatCallDuration } from '../utils/callUtils';

/**
 * CallLogEntry Component
 * 
 * This component renders a call log entry in the chat with detailed information.
 * 
 * @param {Object} props
 * @param {Object} props.message - The message object containing call information
 */
const CallLogEntry = ({ message }) => {
  const { user } = useSelector(state => state.auth);
  
  if (!message || !message.type || !message.type.startsWith('call-')) {
    return null;
  }
  
  // Determine call status from message type
  let status;
  let statusText;
  let icon;
  
  // Check if current user is the sender of the message
  const isOutgoing = message.senderId === user?.id;
  
  switch (message.type) {
    case 'call-started':
      // Show "Outgoing Call" for caller and "Incoming Call" for receiver
      if (isOutgoing) {
        status = 'outgoing';
        statusText = 'Outgoing Call';
        icon = <BsTelephoneOutbound />;
      } else {
        status = 'incoming';
        statusText = 'Incoming Call';
        icon = <BsTelephoneInbound />;
      }
      break;
    case 'call-accepted':
      status = 'accepted';
      statusText = 'Call Accepted';
      icon = <BsTelephoneInbound />;
      break;
    case 'call-rejected':
      status = 'rejected';
      statusText = 'Call Rejected';
      icon = <BsTelephoneX />;
      break;
    case 'call-missed':
      status = 'missed';
      statusText = 'Missed Call';
      icon = <BsTelephoneX />;
      break;
    case 'call-ended':
      status = 'ended';
      statusText = 'Call Ended';
      icon = <BsTelephone />;
      break;
    default:
      status = 'outgoing';
      statusText = 'Call';
      icon = <BsTelephone />;
  }
  
  // Format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  // Format duration if available
  let durationText = '';
  if (message.callDuration) {
    if (typeof formatCallDuration === 'function') {
      // Use the utility function if available
      const totalSeconds = Math.floor(message.callDuration / 1000);
      durationText = formatCallDuration(totalSeconds);
    } else {
      // Fallback implementation
      const totalSeconds = Math.floor(message.callDuration / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      durationText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
  }
  
  return (
    <div className={`call-log ${status}`}>
      <div className="call-log-content">
        <div className="call-log-status">
          {icon} {statusText}
        </div>
        <div className="call-log-details">
          <span>{message.content}</span>
          <span>{formatTime(message.timestamp || message.createdAt)}</span>
        </div>
        {durationText && (
          <div className="call-log-duration">
            Duration: {durationText}
          </div>
        )}
      </div>
    </div>
  );
};

export default CallLogEntry;
