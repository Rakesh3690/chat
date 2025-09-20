import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { BsCameraVideoFill, BsCameraVideoOffFill } from 'react-icons/bs';
import { setOngoingCall } from '../store/slices/callSlice';
import './CallUI.css';

/**
 * VideoCallHandler Component
 * 
 * This component provides the UI and functionality for video calls.
 * It extends the audio call functionality by adding video streams.
 */
const VideoCallHandler = () => {
  const dispatch = useDispatch();
  const { ongoingCall, localStream, remoteStream } = useSelector(state => state.call);
  
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  
  // Set up local and remote video streams
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
    
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [localStream, remoteStream]);
  
  // Don't render if no video call is active
  if (!ongoingCall || !ongoingCall.accepted || ongoingCall.callType !== 'video') {
    return null;
  }
  
  // Toggle video on/off
  const toggleVideo = () => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      if (videoTracks.length > 0) {
        const newVideoState = !isVideoEnabled;
        videoTracks.forEach(track => {
          track.enabled = newVideoState;
        });
        setIsVideoEnabled(newVideoState);
      }
    }
  };
  
  return (
    <div className="video-call-container">
      <div className="video-streams">
        {/* Remote video (full screen) */}
        <div className="remote-video-container">
          <video 
            ref={remoteVideoRef}
            className="remote-video" 
            autoPlay 
            playsInline
          />
        </div>
        
        {/* Local video (picture-in-picture) */}
        <div className="local-video-container">
          <video 
            ref={localVideoRef}
            className="local-video" 
            autoPlay 
            playsInline
            muted // Mute local video to prevent echo
          />
          
          {/* Video toggle button overlay */}
          <button 
            className={`video-toggle-button ${!isVideoEnabled ? 'disabled' : ''}`}
            onClick={toggleVideo}
          >
            {isVideoEnabled ? <BsCameraVideoFill /> : <BsCameraVideoOffFill />}
          </button>
        </div>
      </div>
      
      {/* Video call controls are handled by the SimpleCallHandler component */}
    </div>
  );
};

export default VideoCallHandler;
