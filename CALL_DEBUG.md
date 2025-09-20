# Call Functionality Debugging Guide

## Overview

This guide will help diagnose and fix issues with the audio call functionality in the application.

## Common Issues and Solutions

### Issue: Other user doesn't see the incoming call UI

**Potential causes and solutions:**

1. **Redux state issue**
   - Check Redux DevTools to verify that `incomingCall` is properly set in the call slice
   - Ensure the socket event 'incoming-call' is being received
   - Check browser console for errors

2. **Component rendering issue**
   - The EnhancedIncomingCallUI component may not be properly mounted
   - Verify that the component is properly imported and rendered in App.js
   - Make sure there are no errors in the component's render method

3. **Socket connection issue**
   - Verify that both users are properly connected to the socket server
   - Check that the correct sessionId is being used when initiating the call

### Issue: Sound files not playing

**Potential causes and solutions:**

1. **Missing audio files**
   - Ensure that the following audio files exist in `/frontend/public/sounds/`:
     - ringtone.mp3
     - call-connect.mp3
     - call-end.mp3
   - If files are missing, add them to this directory

2. **Browser autoplay restrictions**
   - Some browsers block autoplay of audio without user interaction
   - Ensure the first user interaction plays some sound to unlock audio capability
   - Consider adding a "click to enable sounds" button for mobile browsers

3. **Sound service error handling**
   - Check that the sound service has proper error handling for missing files
   - Verify that playSound function is working correctly

### Issue: Call signaling not working

**Potential causes and solutions:**

1. **Socket event issues**
   - Verify the 'call-user', 'call-response', and 'call-signal' events are working correctly
   - Check the socket.io server logs for any errors
   - Use socket.io admin UI or console.log to debug socket events

2. **WebRTC connection issues**
   - Check browser compatibility for WebRTC
   - Verify that STUN/TURN servers are configured correctly if used
   - Test on the same network first to rule out NAT traversal issues

## Debugging Steps

1. **Enable verbose logging**
   - Add console.log statements to track the flow of call signaling
   - In browser console, watch for events being fired and handled

2. **Test with known working devices**
   - Use Chrome on desktop for initial testing as it has the best WebRTC support
   - Test with two devices on the same network to rule out connectivity issues

3. **Check Redux state**
   - Use Redux DevTools to observe state changes during call process
   - Verify that incomingCall and ongoingCall states are set correctly

4. **Verify UI rendering**
   - Use browser dev tools to check if the EnhancedIncomingCallUI component is in the DOM
   - Check for any CSS issues that might be hiding the UI

5. **Audio debugging**
   - Verify that audio elements are being created correctly
   - Check browser permissions for microphone access

## Recent Fixes

1. **Fixed EnhancedIncomingCallUI**:
   - Added proper error handling for sound playback
   - Added visibility state to ensure UI appears correctly
   - Fixed duplicate code in component

2. **Added placeholder sound files**:
   - Created placeholder files for required sounds
   - Fixed sound service to handle missing files gracefully

3. **Fixed App.js rendering**:
   - Removed conflicting UI components
   - Ensured EnhancedIncomingCallUI component is properly mounted

## Next Steps

If issues persist:

1. Check socket server logs for any errors or dropped connections
2. Verify network connectivity between users
3. Test basic socket functionality with simple messages before testing calls
4. Ensure both users are in the same session when making calls
