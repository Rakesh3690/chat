# Audio Call Setup Guide

This guide will walk you through setting up audio calls in your React + Express + Socket.IO chat application.

## Prerequisites

Your application already has most of the requirements:
- React frontend with Redux
- Express.js backend with Socket.IO
- simple-peer library for WebRTC functionality

## Step 1: Verify Dependencies

The following libraries should be installed in your frontend:
- socket.io-client (for signaling)
- simple-peer (for WebRTC peer connections)
- react-icons (for UI elements)

If any are missing, install them with:

```bash
cd frontend
npm install socket.io-client simple-peer react-icons
```

## Step 2: Configure Socket.IO Server

Your backend already has Socket.IO setup. Make sure the following events are handled:

- `call-user`: Initiated when a user wants to start a call
- `call-response`: Sent when a user accepts/rejects a call
- `call-signal`: Used for WebRTC signaling (exchange of SDP and ICE candidates)
- `end-call`: Sent when a call is ended

## Step 3: Audio Call Component Integration

1. Add the `AudioCallButton` component to your chat interface
2. Import the styles from `call_styles.css`
3. Make sure the `CallHandler` component is included in your app's root layout

## Step 4: Configure WebRTC STUN/TURN Servers

For optimal connection quality, especially across different networks, configure STUN/TURN servers:

```javascript
const peerConnection = new RTCPeerConnection({
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
    // Add your TURN server configuration for production
  ]
});
```

For production, consider using a TURN server service like:
- Twilio Network Traversal Service
- Xirsys
- OpenRelay

## Step 5: Testing Your Implementation

1. Open your application in two separate browser windows
2. Log in as different users in each window
3. Start a chat session between the users
4. Click the call button to initiate an audio call
5. Accept the call in the other window
6. Verify audio communication works in both directions
7. Test the call log functionality by ending the call

## Troubleshooting

Common issues:

1. **No audio:** Check microphone permissions in the browser
2. **Connection failures:** May indicate NAT/firewall issues; TURN servers can help
3. **Signaling issues:** Verify Socket.IO events are being properly emitted and received

## Security Considerations

For production deployment:
- Implement call authentication
- Use HTTPS for all connections
- Consider end-to-end encryption for audio streams
- Implement rate limiting for call initiation

## Resources

- [WebRTC API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [simple-peer Documentation](https://github.com/feross/simple-peer)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
