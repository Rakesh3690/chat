# Audio/Video Call Functionality

This document provides an overview of the audio/video call functionality implemented in the chat application.

## Components

### 1. AudioCallButton
- **Purpose**: Renders a button to initiate or end an audio call
- **File**: `/components/AudioCallButton.js`
- **Key Features**:
  - Initiates calls to the current chat session
  - Visual indication of active calls
  - Integrates with Redux for state management

### 2. SimpleCallHandler
- **Purpose**: Manages the ongoing call UI and controls
- **File**: `/components/SimpleCallHandler.js`
- **Key Features**:
  - Call timer display
  - Microphone mute/unmute
  - Speaker on/off toggle
  - Video call conversion option
  - End call button
  - Call status display

### 3. EnhancedIncomingCallUI
- **Purpose**: Displays a notification when receiving a call
- **File**: `/components/EnhancedIncomingCallUI.js`
- **Key Features**:
  - Accept/reject buttons
  - Caller information display
  - Visual and animation effects for notification

### 4. VideoCallHandler
- **Purpose**: Manages video call display when active
- **File**: `/components/VideoCallHandler.js`
- **Key Features**:
  - Remote video display
  - Local video (picture-in-picture)
  - Video toggle functionality

### 5. CallLogEntry
- **Purpose**: Displays call-related entries in the chat history
- **File**: `/components/CallLogEntry.js`
- **Key Features**:
  - Different styles for various call states (started, accepted, rejected, missed, ended)
  - Call duration display
  - Timestamp formatting

## Utilities

### Call Utilities
- **File**: `/utils/callUtils.js`
- **Key Functions**:
  - `formatCallDuration`: Formats seconds into HH:MM:SS format
  - `formatCallTime`: Formats timestamps for display
  - `createCallLogMessage`: Creates message objects for call logs
  - `checkAudioCallSupport`: Checks if the device supports audio calls
  - `getAudioStream`: Gets the user's audio stream for calls

## Styling

### CallUI.css
- **File**: `/components/CallUI.css`
- **Key Styles**:
  - Incoming call notification styling
  - Active call interface styling
  - Call control buttons
  - Call log entries in chat
  - Responsive design for mobile devices

## Call Flow

1. **Initiating a Call**:
   - User clicks the AudioCallButton
   - A call request is sent through the socket to the recipient
   - A call log is added to the chat
   - The call is tracked in Redux state

2. **Receiving a Call**:
   - EnhancedIncomingCallUI displays a notification
   - User can accept or reject the call
   - Call log is added to the chat

3. **During a Call**:
   - SimpleCallHandler displays call controls
   - Timer shows the duration
   - User can mute/unmute, toggle speaker, switch to video, or end the call

4. **Ending a Call**:
   - Call can be ended by either party
   - Call log with duration is added to the chat
   - Call state is cleaned up in Redux

## Integration

The call components are integrated at the App.js level to ensure they're available throughout the application. The Redux store manages call state across components.

## Future Enhancements

1. **Group Calls**: Support for multiple participants
2. **Screen Sharing**: Allow users to share their screen during calls
3. **Call Recording**: Option to record calls with user consent
4. **Background Blur**: Video background effects
5. **Call Quality Indicators**: Network quality display

## Troubleshooting

If you encounter issues with the call functionality:

1. Check browser permissions for microphone and camera access
2. Ensure socket connection is active
3. Verify Redux state for call information
4. Check browser console for error messages
5. Test with different browsers to isolate compatibility issues
