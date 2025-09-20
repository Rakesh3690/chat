# Audio Call Debugging Guide

## Database Fixes Implemented

1. Added new ENUM values to the Message.type column:
   - 'call-started'
   - 'call-accepted'
   - 'call-rejected'
   - 'call-missed'
   - 'call-ended'

2. Fixed the `receiverId` null check in the socket.js `call-user` handler.

## Recent Bug Fixes (Sep 20, 2025)

### Call Status Issue Fixed
- Fixed problem where call initiator's UI would remain in "connecting" state even after call was accepted
- Updated socket event handler for 'call-answered' to properly update call status to 'connected'
- Improved Redux state management to preserve existing call properties when updating
- Added extensive debug logging for call state transitions

### Call Duration Display Issue Fixed
- Fixed issue where call duration was not displaying for the call initiator
- Updated SimpleCallHandler to consistently show call duration for both caller and receiver
- Added explicit status field to track call connection state 
- Ensured call status 'connected' is properly set for both users when a call is accepted

### Socket Event Handling
- Standardized on 'answer-call' event name rather than 'call-response'
- Added backward compatibility for systems still using the old event name
- Improved error handling and debug logging
- Ensured callId is consistently passed in all call-related events

### Implementation Details:
1. Updated `socketService.js` to properly handle call-answered events:
   ```javascript
   socket.on('call-answered', ({ accepted, signalData, userId }) => {
     console.log('[CALL_DEBUG] Call answered:', accepted, 'by user:', userId);
     
     // Get the current ongoing call from the store
     const currentOngoingCall = store.getState().call.ongoingCall;
     
     if (accepted) {
       // Update the call with accepted status and include all the existing call data
       store.dispatch(setOngoingCall({ 
         ...currentOngoingCall,
         accepted: true, 
         status: 'connected', // Explicitly set status to connected
         signalData, 
         answeredBy: userId 
       }));
     } else {
       // Handle rejected call
       store.dispatch(endCall({ endedBy: userId, reason: 'rejected' }));
     }
   });
   ```

2. Enhanced `SimpleCallHandler.js` to respond to both local and Redux state:
   ```javascript
   // Determine the call status text based on state
   let statusDisplay = callStatus;
   
   // Override the status display if needed based on Redux state
   if (ongoingCall.status === 'connected' || ongoingCall.accepted) {
     statusDisplay = 'Connected';
   } else if (ongoingCall.status) {
     // Capitalize first letter for display
     statusDisplay = ongoingCall.status.charAt(0).toUpperCase() + ongoingCall.status.slice(1);
   }
   ```

## Sound Implementation

1. Added ringtone functionality for incoming calls using the following sound files:
   - `/sounds/ringtone.mp3` - Plays when receiving a call (loops until answered/rejected)
   - `/sounds/call-connect.mp3` - Plays when a call is connected
   - `/sounds/call-end.mp3` - Plays when a call ends

2. Created a sound service (`utils/soundService.js`) for managing audio playback with features:
   - Sound preloading for better performance
   - Centralized audio management
   - Loop/volume control
   - Error handling for browsers that block autoplay

## Testing Instructions

1. **Start the backend server** (if not already running):
   ```bash
   cd backend
   npm run dev
   ```

2. **Open two different browsers** (e.g., Chrome and Firefox, or use an incognito window) and log in with two different users.

3. **Create or join a chat session** between these two users.

4. **Verify the session details** in the browser console:
   - Check if both users are in the same session
   - Verify the session status is 'active'
   - Make sure both users have a valid socket connection

5. **Click the call button** in one browser to initiate a call.

6. **Watch the console logs** in both browsers and the server to track the call flow:
   - Call initiation message sent
   - Socket call initiated
   - Incoming call received by the other user
   - Call accepted/rejected
   - Call ended

## Common Issues & Solutions

### 1. Call Status Not Updating Correctly

**Symptoms:**
- UI shows "Connecting..." even after call is accepted
- Call timer doesn't start despite the call being connected
- One user sees "Connected" while the other still sees "Connecting..."

**Debugging Steps:**
1. Check the Redux store state for both `ongoingCall` and `incomingCall`
2. Verify that the `ongoingCall.accepted` property is set to `true` when the call is accepted
3. Check the SimpleCallHandler component to ensure it's reacting to state changes
4. Look for `[CALL_DEBUG]` logs in the console to trace the call state transitions

**Solution:**
- The `call-answered` socket event handler must properly update the Redux store
- Make sure `setOngoingCall` is dispatched with the correct properties
- Ensure existing call properties are preserved when updating state

### 2. Call not reaching the receiver

**Symptoms:**
- The call is initiated, but the receiver doesn't get a notification
- No 'incoming-call' event in the receiver's console

**Solutions:**
- Check if both users are connected to the socket (look for "Socket connected: true" in logs)
- Verify that both users are in the same session room
- Ensure the session has both initiatorId and receiverId properly set
- Check the server logs for any errors in the call-user handler

### 2. Call notification appears but doesn't work properly

**Symptoms:**
- The incoming call UI shows up, but accepting/rejecting doesn't work
- Error messages when trying to interact with the call notification

**Solutions:**
- Verify that callId is being properly passed in the incoming-call event
- Check that the answerCall function is receiving the correct parameters
- Look for errors in the call-response handler on the server

### 3. Database errors with message types

**Symptoms:**
- Error messages about "Data truncated for column 'type'"
- Call log messages not appearing in the chat

**Solutions:**
- Verify that the database migration was run successfully
- Check the Message model to ensure it includes all call message types
- Run the migration script again if needed

## Additional Debugging Tips

1. **Socket Connection Status:**
   Added logging to show:
   ```javascript
   console.log('Socket connected:', socket.connected);
   console.log('Socket ID:', socket.id);
   ```

2. **Session Details:**
   Added logging to show:
   ```javascript
   console.log('Current user:', user);
   console.log('Session details:', currentSession);
   console.log('Is session active?', currentSession.status === 'active');
   ```

3. **Server Logs:**
   Watch the server console for:
   - Socket authentication events
   - Call-user, call-response, and call-signal events
   - Any errors in the handlers

4. **Browser Network Tab:**
   Use the browser's network inspector to monitor socket.io connections and events.

## Next Steps

If the call functionality is still not working after implementing these fixes and debugging steps, we may need to:

1. Check the socket.io client configuration to ensure it's compatible with the server
2. Verify that the socket rooms are set up correctly for the call signaling
3. Consider implementing a more robust signaling mechanism for calls
4. Add additional error handling and retries for failed call attempts
