# Call System Troubleshooting

## Current Issues Fixed

### 1. Database Error: "Data truncated for column 'type' at row 1"

The Message model's `type` column was defined as an ENUM that didn't include call-related message types. The following message types have been added:
- 'call-started'
- 'call-accepted'
- 'call-rejected'
- 'call-missed'
- 'call-ended'

### 2. Socket Error: "Cannot read properties of null (reading 'toString')"

Added a null check for the `receiverId` in the call-user handler to prevent errors when trying to call toString() on a null value.

## Applying Fixes

1. **Run the Database Migration**:
   ```bash
   cd backend
   node src/migrations/update-message-type.js
   ```

2. **Restart the Server**:
   ```bash
   cd backend
   npm run dev
   ```

3. **Test the Call Feature**:
   - Log in with two different users in separate browsers
   - Start a chat session between them
   - Click the audio call button to initiate a call
   - Verify the receiver gets the incoming call notification
   - Test both accepting and rejecting the call

## Troubleshooting

If you continue to experience issues:

1. **Check Socket Connections**:
   - Verify both users are shown as online
   - Check the server logs for socket connection/disconnection events
   - Verify the session ID is correct for both users

2. **Call Debug Mode**:
   Add these lines to the AudioCallButton component for more detailed logging:
   ```javascript
   console.log('Current user ID:', user?.id);
   console.log('Session details:', currentSession);
   console.log('Socket active:', socketService.getSocket().connected);
   ```

3. **Verify Database Update**:
   You can check if the database was updated correctly by running:
   ```sql
   DESCRIBE Messages;
   ```
   The `type` column should show all the new ENUM values.

4. **Clear Browser Cache**:
   If you've made frontend changes, clear your browser cache or do a hard refresh (Ctrl+F5).

## Call Flow Sequence

1. User A clicks call button → initiateCall() is called
2. Server receives 'call-user' event and emits 'incoming-call' to User B
3. User B sees EnhancedIncomingCallUI and chooses to accept/reject
4. Server receives 'call-response' and relays to User A
5. If accepted, both users see SimpleCallHandler UI
6. Either user can end the call, triggering 'end-call' event
