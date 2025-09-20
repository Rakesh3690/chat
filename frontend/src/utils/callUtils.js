/**
 * Call utility functions for handling call-related operations
 */

/**
 * Format call duration in HH:MM:SS format
 * 
 * @param {number} seconds - Duration in seconds
 * @returns {string} - Formatted duration string
 */
export const formatCallDuration = (seconds) => {
  if (!seconds && seconds !== 0) return '00:00';
  
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

/**
 * Format timestamp to readable time
 * 
 * @param {string} timestamp - ISO timestamp string
 * @returns {string} - Formatted time string (HH:MM)
 */
export const formatCallTime = (timestamp) => {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/**
 * Create a call log message object
 * 
 * @param {Object} options - Options for creating the call log
 * @param {string} options.userId - User ID of the sender
 * @param {string} options.sessionId - Current session ID
 * @param {string} options.type - Call log type (call-started, call-accepted, call-rejected, call-missed, call-ended)
 * @param {string} options.content - Message content
 * @param {number} options.callDuration - Call duration in seconds (optional)
 * @returns {Object} - Call log message object
 */
export const createCallLogMessage = ({ userId, sessionId, type, content, callDuration }) => {
  return {
    senderId: userId,
    content: content,
    type: type,
    sessionId: sessionId,
    timestamp: new Date().toISOString(),
    ...(callDuration !== undefined && { callDuration: callDuration * 1000 }) // Convert to milliseconds for consistency
  };
};

/**
 * Check if the current device supports audio calls
 * 
 * @returns {Promise<boolean>} - Promise resolving to true if supported, false otherwise
 */
export const checkAudioCallSupport = async () => {
  try {
    // Check if getUserMedia is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }
    
    // Try to get audio access
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // Stop all tracks to clean up
    stream.getTracks().forEach(track => track.stop());
    
    return true;
  } catch (error) {
    console.error('Audio call not supported:', error);
    return false;
  }
};

/**
 * Get user's audio stream for calls
 * 
 * @returns {Promise<MediaStream>} - Promise resolving to the user's audio stream
 */
export const getAudioStream = async () => {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    console.error('Error getting audio stream:', error);
    throw error;
  }
};
