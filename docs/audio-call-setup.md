# Audio Call Implementation Guide

This guide explains how to set up and use the audio call functionality in the chat application.

## Overview

The audio call implementation consists of:

1. **AudioCallButton** - A button to initiate calls
2. **CallLogEntry** - A component that displays call logs in the chat
3. **Socket.IO Integration** - For call signaling
4. **WebRTC** - For peer-to-peer audio communication

## Component Structure

- **AudioCallButton.js**: The main button component for initiating calls
- **CallLogEntry.js**: Renders call logs in the chat interface
- **AudioCall.css**: Styling for call-related components

## How It Works

1. **Initiating a Call**:
   - User clicks the AudioCallButton
   - The application dispatches `setOngoingCall` to Redux
   - A call log entry is added to the chat
   - Socket.IO emits a `call-user` event to the recipient

2. **Receiving a Call**:
   - Socket.IO receives an `incoming-call` event
   - The IncomingCallUI component displays
   - User can accept or decline the call

3. **Call in Progress**:
   - WebRTC establishes a peer connection
   - Audio streams are exchanged
   - Call duration is tracked

4. **Ending a Call**:
   - User clicks the end call button
   - Socket.IO emits an `end-call` event
   - Call log is updated with duration
   - WebRTC connection is closed

## Implementation Details

### Socket.IO Events

```javascript
// Initiating a call
socket.emit('call-user', { 
  sessionId, 
  callType: 'audio' 
});

// Responding to a call
socket.emit('call-response', { 
  callId, 
  accepted: true/false, 
  sessionId 
});

// Signaling for WebRTC
socket.emit('call-signal', { 
  userId, 
  signalData 
});

// Ending a call
socket.emit('end-call', { 
  callId, 
  sessionId 
});
```

### Redux Actions

```javascript
// Start a call
dispatch(setOngoingCall({ 
  id: callId,
  callType: 'audio',
  accepted: false,
  sessionId: activeSessionId,
  isInitiator: true,
  initiatorId: user.id
}));

// End a call
dispatch(endCall());
```

### Call Logs

Call logs are added to the chat as special message types:

- `call-started`: Outgoing call
- `call-missed`: Missed call
- `call-ended`: Call ended with duration

## WebRTC Configuration

WebRTC is configured using STUN servers for NAT traversal:

```javascript
const peerConnection = new RTCPeerConnection({
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
});
```

## Testing

1. Open the application in two different browsers or tabs
2. Log in as different users
3. Start a chat session between the users
4. Click the audio call button to initiate a call
5. Accept the call in the other browser/tab
6. Verify audio connection works
7. End the call and check that the call log appears correctly

## Future Improvements

- Add video call capability
- Implement screen sharing
- Add call recording functionality
- Implement group calls
