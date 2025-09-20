/**
 * WebRTC Audio Call Implementation
 * 
 * This file contains all the functions needed to implement audio calls in the chat application.
 * It uses WebRTC with the simple-peer library for peer-to-peer connections and
 * Socket.io for signaling.
 */

// Configuration
const STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

// Global state
let localStream = null;
let peerConnection = null;
let callState = {
  isActive: false,
  startTime: null,
  otherUser: null,
  callType: 'audio',
  callId: null
};

// DOM Elements
const audioCallButton = document.getElementById('audio-call-button');
const chatMessagesContainer = document.getElementById('chat-messages');

// Initialize necessary event listeners when the page loads
document.addEventListener('DOMContentLoaded', () => {
  // Set up call button click handler
  if (audioCallButton) {
    audioCallButton.addEventListener('click', handleCallButtonClick);
  }
  
  // Initialize socket event listeners for call signaling
  initializeCallSignaling();
});

/**
 * Initialize Socket.IO call signaling events
 * Handles incoming calls, call responses, and call signals
 */
function initializeCallSignaling() {
  // Make sure socket is defined in your application
  if (typeof socket === 'undefined') {
    console.error('Socket.IO not initialized');
    return;
  }
  
  // Incoming call event
  socket.on('incoming-call', (callData) => {
    console.log('Received incoming call:', callData);
    showIncomingCallUI(callData);
  });
  
  // Call answered event
  socket.on('call-answered', ({ accepted, signalData, userId }) => {
    console.log('Call answered:', accepted, 'by user:', userId);
    
    if (accepted) {
      // Update call state
      callState.isActive = true;
      callState.startTime = new Date();
      callState.otherUser = userId;
      
      // Update UI to show connected state
      updateUIForActiveCall();
      
      // Process signaling data if provided
      if (signalData) {
        handleSignalingData(signalData);
      }
    } else {
      // Handle call rejection
      endCall({ callRejected: true });
      
      // Log call rejection in chat
      logCall({
        status: 'missed',
        recipient: callState.otherUser,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  // Call signal event for WebRTC
  socket.on('call-signal', ({ userId, signalData }) => {
    console.log('Received call signal from user:', userId, signalData);
    handleSignalingData(signalData);
  });
  
  // Call ended event
  socket.on('call-ended', ({ userId }) => {
    console.log('Call ended by user:', userId);
    endCall({ endedByOther: true });
  });
}

/**
 * Handle call button click based on current call state
 * - If no call is active, start a new call
 * - If a call is active, end the call
 */
function handleCallButtonClick() {
  if (callState.isActive) {
    endCall();
  } else {
    startAudioCall();
  }
}

/**
 * Start an audio call
 * - Request microphone access
 * - Update UI
 * - Establish WebRTC connection
 * - Signal the other user
 */
async function startAudioCall() {
  try {
    // Update button state to show "calling"
    updateCallButtonState(true);
    
    // Get current chat recipient
    const recipient = getCurrentChatRecipient();
    callState.otherUser = recipient.id;
    
    // Request microphone access
    localStream = await navigator.mediaDevices.getUserMedia({ 
      audio: true,
      video: false
    });
    
    // Create a unique call ID
    callState.callId = generateCallId();
    
    // Log call initiation in chat
    logCall({
      status: 'outgoing',
      recipient: recipient.name,
      timestamp: new Date().toISOString()
    });
    
    // Notify the recipient through socket
    socket.emit('call-user', { 
      recipientId: recipient.id,
      callType: 'audio',
      callId: callState.callId
    });
    
    // Update UI to show calling state
    showCallingNotification(recipient.name);
    
    // Initialize WebRTC connection
    initializeWebRTC();
    
  } catch (error) {
    console.error('Error starting audio call:', error);
    
    // Reset call state
    updateCallButtonState(false);
    
    // Show error notification
    showErrorNotification('Could not access microphone. Please check permissions.');
  }
}

/**
 * Initialize WebRTC peer connection
 */
function initializeWebRTC() {
  // Create RTCPeerConnection with STUN servers
  peerConnection = new RTCPeerConnection({
    iceServers: STUN_SERVERS
  });
  
  // Add local audio tracks to the connection
  if (localStream) {
    localStream.getAudioTracks().forEach(track => {
      peerConnection.addTrack(track, localStream);
    });
  }
  
  // Handle ICE candidates
  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      // Send the ICE candidate to the other peer
      socket.emit('call-signal', {
        recipientId: callState.otherUser,
        signalData: {
          type: 'ice-candidate',
          candidate: event.candidate
        }
      });
    }
  };
  
  // Handle incoming audio stream
  peerConnection.ontrack = (event) => {
    // Create an audio element to play the remote stream
    const remoteAudio = document.createElement('audio');
    remoteAudio.srcObject = event.streams[0];
    remoteAudio.autoplay = true;
    remoteAudio.id = 'remote-audio';
    document.body.appendChild(remoteAudio);
  };
  
  // Create and send offer if we're initiating the call
  createAndSendOffer();
}

/**
 * Create and send a WebRTC offer
 */
async function createAndSendOffer() {
  try {
    // Create offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    
    // Send offer to other peer
    socket.emit('call-signal', {
      recipientId: callState.otherUser,
      signalData: {
        type: 'offer',
        sdp: peerConnection.localDescription
      }
    });
  } catch (error) {
    console.error('Error creating offer:', error);
    endCall();
  }
}

/**
 * Handle incoming WebRTC signaling data
 * @param {Object} signalData - The WebRTC signaling data (offer, answer, or ICE candidate)
 */
async function handleSignalingData(signalData) {
  try {
    if (!peerConnection) {
      console.error('Received signaling data but peer connection is not initialized');
      return;
    }
    
    // Handle SDP (offer or answer)
    if (signalData.type === 'offer' || signalData.type === 'answer') {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(signalData.sdp));
      
      // If we received an offer, we need to create an answer
      if (signalData.type === 'offer') {
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        
        // Send answer to other peer
        socket.emit('call-signal', {
          recipientId: callState.otherUser,
          signalData: {
            type: 'answer',
            sdp: peerConnection.localDescription
          }
        });
      }
    }
    // Handle ICE candidate
    else if (signalData.type === 'ice-candidate') {
      await peerConnection.addIceCandidate(new RTCIceCandidate(signalData.candidate));
    }
  } catch (error) {
    console.error('Error handling signaling data:', error);
  }
}

/**
 * End the current call
 * @param {Object} options - Optional parameters
 * @param {boolean} options.endedByOther - Whether the call was ended by the other person
 * @param {boolean} options.callRejected - Whether the call was rejected
 */
function endCall(options = {}) {
  // Calculate call duration if the call was connected
  let callDuration = 0;
  if (callState.startTime) {
    callDuration = (new Date() - callState.startTime) / 1000; // in seconds
  }
  
  // Clean up WebRTC resources
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }
  
  // Stop local media tracks
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }
  
  // Remove remote audio element if it exists
  const remoteAudio = document.getElementById('remote-audio');
  if (remoteAudio) {
    remoteAudio.remove();
  }
  
  // Update UI
  updateCallButtonState(false);
  hideCallNotification();
  
  // Log call ending in chat if it wasn't rejected
  if (!options.callRejected) {
    logCall({
      status: 'ended',
      recipient: getCurrentChatRecipient().name,
      timestamp: new Date().toISOString(),
      duration: formatCallDuration(callDuration)
    });
  }
  
  // Notify other user if we're ending the call (not if they ended it)
  if (!options.endedByOther && callState.callId) {
    socket.emit('end-call', {
      callId: callState.callId,
      recipientId: callState.otherUser
    });
  }
  
  // Reset call state
  callState = {
    isActive: false,
    startTime: null,
    otherUser: null,
    callType: 'audio',
    callId: null
  };
}

/**
 * Update the call button state
 * @param {boolean} isActive - Whether a call is active
 */
function updateCallButtonState(isActive) {
  if (!audioCallButton) return;
  
  if (isActive) {
    audioCallButton.classList.add('calling');
    audioCallButton.disabled = true;
  } else {
    audioCallButton.classList.remove('calling');
    audioCallButton.disabled = false;
  }
}

/**
 * Show a notification that we're calling someone
 * @param {string} recipientName - Name of the person being called
 */
function showCallingNotification(recipientName) {
  // Create or get notification element
  let notification = document.querySelector('.call-notification');
  if (!notification) {
    notification = document.createElement('div');
    notification.className = 'call-notification connecting';
    document.body.appendChild(notification);
  }
  
  notification.className = 'call-notification connecting';
  notification.innerHTML = `
    <div class="call-notification-content">
      <span class="call-status-text">Calling ${recipientName}...</span>
    </div>
  `;
  
  notification.style.display = 'flex';
}

/**
 * Update UI for an active call
 */
function updateUIForActiveCall() {
  // Update notification to show connected state
  let notification = document.querySelector('.call-notification');
  if (!notification) {
    notification = document.createElement('div');
    notification.className = 'call-notification connected';
    document.body.appendChild(notification);
  }
  
  const recipientName = getCurrentChatRecipient().name;
  notification.className = 'call-notification connected';
  
  // Start timer for call duration
  let callDuration = 0;
  const timerInterval = setInterval(() => {
    callDuration++;
    
    notification.innerHTML = `
      <div class="call-notification-content">
        <span class="call-status-text">On a call with ${recipientName} • ${formatCallDuration(callDuration)}</span>
      </div>
    `;
  }, 1000);
  
  // Store timer in a data attribute to clear it later
  notification.dataset.timerInterval = timerInterval;
}

/**
 * Hide call notification
 */
function hideCallNotification() {
  const notification = document.querySelector('.call-notification');
  if (notification) {
    // Clear any timers
    if (notification.dataset.timerInterval) {
      clearInterval(parseInt(notification.dataset.timerInterval));
    }
    
    // Fade out and remove
    notification.style.opacity = '0';
    setTimeout(() => {
      notification.remove();
    }, 300);
  }
}

/**
 * Show UI for incoming call
 * @param {Object} callData - Data about the incoming call
 */
function showIncomingCallUI(callData) {
  // Store call data
  callState.callId = callData.callId;
  callState.otherUser = callData.callerId;
  
  // Create incoming call UI
  const incomingCallUI = document.createElement('div');
  incomingCallUI.className = 'incoming-call-container';
  incomingCallUI.innerHTML = `
    <div class="call-info">
      <h3>Incoming Call from ${callData.callerName || 'User'}</h3>
      <p>Audio Call</p>
    </div>
    <div class="call-actions">
      <button class="accept-call-button">Accept</button>
      <button class="reject-call-button">Decline</button>
    </div>
  `;
  
  document.body.appendChild(incomingCallUI);
  
  // Set up event listeners for accept/reject buttons
  incomingCallUI.querySelector('.accept-call-button').addEventListener('click', () => {
    // Hide incoming call UI
    incomingCallUI.remove();
    
    // Initialize WebRTC
    initializeWebRTC();
    
    // Update call state
    callState.isActive = true;
    callState.startTime = new Date();
    
    // Update UI
    updateCallButtonState(true);
    updateUIForActiveCall();
    
    // Request microphone access and answer the call
    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then(stream => {
        localStream = stream;
        
        // Add tracks to the peer connection
        stream.getAudioTracks().forEach(track => {
          peerConnection.addTrack(track, stream);
        });
        
        // Notify the caller that we accepted
        socket.emit('call-response', {
          callId: callData.callId,
          accepted: true
        });
        
        // Log call accepted in chat
        logCall({
          status: 'outgoing',
          recipient: callData.callerName || 'User',
          timestamp: new Date().toISOString()
        });
      })
      .catch(error => {
        console.error('Error accessing microphone:', error);
        endCall();
      });
  });
  
  incomingCallUI.querySelector('.reject-call-button').addEventListener('click', () => {
    // Hide incoming call UI
    incomingCallUI.remove();
    
    // Notify the caller that we rejected
    socket.emit('call-response', {
      callId: callData.callId,
      accepted: false
    });
    
    // Log missed call in chat
    logCall({
      status: 'missed',
      recipient: callData.callerName || 'User',
      timestamp: new Date().toISOString()
    });
    
    // Reset call state
    callState = {
      isActive: false,
      startTime: null,
      otherUser: null,
      callType: 'audio',
      callId: null
    };
  });
}

/**
 * Show error notification
 * @param {string} message - Error message to display
 */
function showErrorNotification(message) {
  // Create toast notification
  const toast = document.createElement('div');
  toast.className = 'toast-notification error';
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  // Remove after 3 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/**
 * Log a call event in the chat
 * @param {Object} callData - Data about the call
 * @param {string} callData.status - Call status: 'outgoing', 'missed', or 'ended'
 * @param {string} callData.recipient - Name of the recipient
 * @param {string} callData.timestamp - ISO timestamp
 * @param {string} callData.duration - Call duration (for ended calls)
 */
function logCall(callData) {
  if (!chatMessagesContainer) return;
  
  // Create call log element
  const callLog = document.createElement('div');
  callLog.className = `call-log ${callData.status}`;
  
  // Format timestamp
  const timestamp = new Date(callData.timestamp);
  const timeString = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  callLog.innerHTML = `
    <div class="call-log-icon">
      <i class="phone-icon"></i>
    </div>
    <div class="call-log-content">
      <div class="call-log-status">${getStatusText(callData.status)}</div>
      <div class="call-log-details">
        <span class="call-log-recipient">${callData.recipient}</span>
        <span class="call-log-time">${timeString}</span>
      </div>
      ${callData.duration ? `
        <div class="call-log-duration">
          <i class="duration-icon"></i>
          <span>${callData.duration}</span>
        </div>
      ` : ''}
    </div>
  `;
  
  // Add to chat container
  chatMessagesContainer.appendChild(callLog);
  
  // Scroll to bottom
  chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

/**
 * Format call duration in MM:SS format
 * @param {number} seconds - Call duration in seconds
 * @returns {string} Formatted duration
 */
function formatCallDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get status text based on call status
 * @param {string} status - Call status
 * @returns {string} Human-readable status
 */
function getStatusText(status) {
  switch (status) {
    case 'outgoing': return 'Outgoing Call';
    case 'missed': return 'Missed Call';
    case 'ended': return 'Call Ended';
    default: return 'Call';
  }
}

/**
 * Generate a unique call ID
 * @returns {string} Unique ID
 */
function generateCallId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Get information about the current chat recipient
 * In a real app, this would get the actual recipient data
 * @returns {Object} Recipient information
 */
function getCurrentChatRecipient() {
  // This is a placeholder - in a real app, you would get this data
  // from your application state or DOM
  const recipientName = document.querySelector('.user-details h3')?.textContent || 'User';
  return {
    id: '123', // Placeholder ID
    name: recipientName
  };
}
