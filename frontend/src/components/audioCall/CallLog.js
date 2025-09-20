import React from 'react';
import './call_styles.css';
import { BsTelephone, BsTelephoneX, BsStopwatch } from 'react-icons/bs';

/**
 * CallLog Component
 * 
 * Displays call history entries in the chat interface.
 * Renders different appearances based on call status (outgoing, missed, ended).
 * 
 * @param {Object} props
 * @param {string} props.status - Call status: 'outgoing', 'missed', 'ended'
 * @param {string} props.recipient - Name or ID of the recipient
 * @param {string} props.timestamp - ISO timestamp when the call started
 * @param {string} props.duration - Call duration in format "MM:SS" (only for ended calls)
 */
const CallLog = ({ status, recipient, timestamp, duration }) => {
  // Format timestamp for display
  const formatTime = (isoTimestamp) => {
    const date = new Date(isoTimestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  // Set icon and message based on call status
  let icon = <BsTelephone />;
  let statusText = '';
  let statusClass = '';
  
  switch (status) {
    case 'outgoing':
      statusText = 'Outgoing Call';
      statusClass = 'outgoing';
      icon = <BsTelephone />;
      break;
    case 'missed':
      statusText = 'Missed Call';
      statusClass = 'missed';
      icon = <BsTelephoneX />;
      break;
    case 'ended':
      statusText = 'Call Ended';
      statusClass = 'ended';
      icon = <BsTelephone />;
      break;
    default:
      statusText = 'Call';
      statusClass = '';
  }
  
  return (
    <div className={`call-log ${statusClass}`}>
      <div className="call-log-icon">
        {icon}
      </div>
      <div className="call-log-content">
        <div className="call-log-status">{statusText}</div>
        <div className="call-log-details">
          <span className="call-log-recipient">{recipient}</span>
          <span className="call-log-time">{formatTime(timestamp)}</span>
        </div>
        {duration && (
          <div className="call-log-duration">
            <BsStopwatch className="duration-icon" />
            <span>{duration}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CallLog;
