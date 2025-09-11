import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getSession } from '../store/slices/sessionSlice';
import { getMessages, sendMessage, clearMessages } from '../store/slices/messageSlice';
import { sendSocketMessage, sendTypingIndicator, authenticateSocket, initiateCall } from '../services/socketService';
import { setOngoingCall } from '../store/slices/callSlice';
import styled, { keyframes } from 'styled-components';
import { BsEmojiSmile, BsPaperclip, BsMic, BsTelephone, BsCameraVideo } from 'react-icons/bs';
import { IoMdSend } from 'react-icons/io';
import { FaArrowLeft, FaCopy, FaFile, FaFilePdf, FaFileImage, FaFileVideo } from 'react-icons/fa';
import MessageComponent from '../components/MessageComponent';
import CallHandler from '../components/CallHandler';
import IncomingCallUI from '../components/IncomingCallUI';
import { QRCodeSVG } from 'qrcode.react';
import EmojiPicker from 'emoji-picker-react';
import { toast } from 'react-toastify';

const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f7fb;
`;

const ChatHeader = styled.header`
  display: flex;
  align-items: center;
  padding: 1rem;
  background-color: #1a73e8;
  color: white;
`;

const BackButton = styled.button`
  background: none;
  border: none;
  color: white;
  font-size: 1.25rem;
  cursor: pointer;
  margin-right: 1rem;
`;

const Avatar = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: white;
  color: #1a73e8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  margin-right: 1rem;
  background-image: ${props => props.src ? `url(${props.src})` : 'none'};
  background-size: cover;
  background-position: center;
`;

const UserInfo = styled.div`
  flex: 1;
`;

const Username = styled.div`
  font-weight: 500;
`;

const UserStatus = styled.div`
  font-size: 0.875rem;
  opacity: 0.8;
`;

const CallActions = styled.div`
  display: flex;
  gap: 1rem;
  align-items: center;
`;

const CallButton = styled.button`
  background: none;
  border: none;
  color: white;
  font-size: 1.25rem;
  cursor: pointer;
`;

const LoggedInUser = styled.div`
  display: flex;
  align-items: center;
  font-size: 0.9rem;
  background: rgba(255, 255, 255, 0.2);
  padding: 0.3rem 0.6rem;
  border-radius: 1rem;
  margin-right: 1rem;
`;

const SessionInfoButton = styled.button`
  background: none;
  border: 1px solid white;
  color: white;
  padding: 0.3rem 0.6rem;
  border-radius: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }
`;

const ChatBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow-x: hidden;
`;

const MessageGroup = styled.div`
  margin-bottom: 1rem;
  width: 100%;
  position: relative;
`;

const Message = styled.div`
  max-width: 70%;
  padding: 0.75rem 1rem;
  border-radius: 1rem;
  margin-bottom: 0.25rem;
  word-wrap: break-word;
  position: relative;
  
  ${props => props.isOwn ? `
    background-color: #e3f2fd;
    color: #0d47a1;
    align-self: flex-end;
    margin-left: auto;
    border-bottom-right-radius: 0.25rem;
  ` : `
    background-color: white;
    color: #333;
    align-self: flex-start;
    border-bottom-left-radius: 0.25rem;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  `}
  
  ${props => props.isCallMessage && `
    background-color: #f5f5f5;
    color: #666;
    font-style: italic;
    max-width: 90%;
    margin: 0.5rem auto;
    text-align: center;
    padding: 0.5rem 1rem;
    border-radius: 12px;
    box-shadow: none;
    border: 1px solid #e0e0e0;
  `}
`;

const MessageTime = styled.div`
  font-size: 0.75rem;
  opacity: 0.7;
  text-align: right;
  margin-top: 0.25rem;
`;

const MessageReactions = styled.div`
  position: absolute;
  bottom: -0.75rem;
  ${props => props.isOwn ? 'left: 0;' : 'right: 0;'}
  background-color: white;
  border-radius: 1rem;
  padding: 0.25rem 0.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  font-size: 0.875rem;
  display: flex;
  align-items: center;
`;

const TypingIndicator = styled.div`
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  color: #666;
  font-style: italic;
`;

const ChatFooter = styled.div`
  padding: 1rem;
  background-color: white;
  box-shadow: 0 -2px 5px rgba(0, 0, 0, 0.05);
`;

const MessageForm = styled.form`
  display: flex;
  align-items: center;
`;

const MessageInput = styled.input`
  flex: 1;
  padding: 0.75rem 1rem;
  border: 1px solid #ddd;
  border-radius: 2rem;
  font-size: 1rem;
  outline: none;
  
  &:focus {
    border-color: #1a73e8;
  }
`;

const MessageInputContainer = styled.div`
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
`;

const RecordingControls = styled.div`
  display: flex;
  align-items: center;
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  background-color: rgba(255, 255, 255, 0.9);
  padding: 0.25rem;
  border-radius: 1rem;
  border: 1px solid #eee;
`;

const RecordingTimer = styled.div`
  margin: 0 0.5rem;
  color: #e53935;
  font-size: 0.875rem;
  font-weight: 500;
`;

// Wave animation for recording visualization
const wave = keyframes`
  0% { height: 10px; }
  50% { height: 25px; }
  100% { height: 10px; }
`;

const RecordingWaves = styled.div`
  display: flex;
  align-items: center;
  margin-right: 8px;
  height: 30px;
  padding: 0 4px;
`;

const WaveLine = styled.div`
  width: 3px;
  margin: 0 2px;
  background-color: ${props => props.isPaused ? '#888' : '#e53935'};
  border-radius: 2px;
  height: 10px;
  display: inline-block;
  animation: ${wave} ${props => props.delay}s ease-in-out infinite;
  animation-play-state: ${props => props.isPaused ? 'paused' : 'running'};
`;

const RecordingButton = styled.button`
  background: none;
  border: none;
  color: #666;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0.25rem;
  
  &:hover {
    color: #1a73e8;
  }
`;

const InputActions = styled.div`
  display: flex;
  margin-right: 0.5rem;
`;

const ActionButton = styled.button`
  background: none;
  border: none;
  color: #666;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0.5rem;
  
  &:hover {
    color: #1a73e8;
  }
`;

const SendButton = styled.button`
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  cursor: pointer;
  margin-left: 0.5rem;
  
  &:hover {
    background-color: #0d66da;
  }
`;

const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background-color: white;
  border-radius: 10px;
  padding: 2rem;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 1001;
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: transparent;
  z-index: 1000;
`;

const ModalTitle = styled.h2`
  margin-top: 0;
  color: #333;
  margin-bottom: 1rem;
`;

const ModalButton = styled.button`
  padding: 0.75rem 1.5rem;
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  margin-top: 1.5rem;
  
  &:hover {
    background-color: #0d66da;
  }
`;

const QRCodeContainer = styled.div`
  margin: 1.5rem 0;
  padding: 1.5rem;
  background-color: #f8f8f8;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const Chat = () => {
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSessionInfo, setShowSessionInfo] = useState(false);
  const [filePreview, setFilePreview] = useState(null);
  const [showFilePreview, setShowFilePreview] = useState(false);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);
  
  const { sessionId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { user } = useSelector((state) => state.auth);
  const { currentSession } = useSelector((state) => state.session);
  const { messages, userTyping, loading: messagesLoading } = useSelector((state) => state.message);
  const { incomingCall } = useSelector((state) => state.call);
  const [copySuccess, setCopySuccess] = useState(false);
  
  // Generate QR code value
  const qrValue = `${window.location.origin}/chat/${sessionId}`;
  const [showEmojiPicker, setShowEmojiPicker] = useState(false); // State to toggle emoji picker
  
  // Get chat partner info
  const partner = currentSession && user ? (
    currentSession.initiator?.id === user.id
      ? currentSession.receiver
      : currentSession.initiator
  ) : null;

  //recording
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordingInterval, setRecordingInterval] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  
  // Debug logging for current session
  useEffect(() => {
    if (currentSession) {
      console.log('Current session in Chat component:', currentSession);
      console.log('User is:', user?.id, 'Partner is:', partner);
    }
  }, [currentSession, user, partner]);
  
  useEffect(() => {
    if (sessionId && user) {
      console.log('Authenticating socket in Chat component for session:', sessionId, 'and user:', user.id);
      
      // Authenticate socket with user and session IDs
      authenticateSocket(user.id, sessionId);
      
      // Get session details
      dispatch(getSession(sessionId))
        .unwrap()
        .then(response => {
          console.log('Session retrieved successfully:', response);
          
          // Get messages after session is confirmed
          dispatch(getMessages({ sessionId }));
        })
        .catch(error => {
          console.error('Failed to get session:', error);
        });
      
      // Cleanup on unmount
      return () => {
        dispatch(clearMessages());
      };
    }
  }, [dispatch, sessionId, user]);
  
  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);
  
  const handleInputChange = (e) => {
    setMessageInput(e.target.value);
    
    // Send typing indicator
    if (!isTyping) {
      setIsTyping(true);
      sendTypingIndicator(sessionId, true);
    }
    
    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTypingIndicator(sessionId, false);
    }, 2000);
  };

  // Function to handle copying the sessionId
  const handleCopySessionId = () => {
    navigator.clipboard.writeText(sessionId) // Copy sessionId to clipboard
      .then(() => {
        setCopySuccess(true); // Show "Message copied" notification
        setTimeout(() => setCopySuccess(false), 2000); // Hide after 2 seconds
      })
      .catch(err => console.error('Failed to copy session ID:', err));
  };
  
  const handleSendMessage = (e) => {
    e.preventDefault();
    
    if (!messageInput.trim() || !user) return;
    
    const messageData = {
      sessionId,
      content: messageInput.trim(),
      type: 'text',
      senderId: user.id,
      timestamp: new Date().toISOString()
    };
    
    console.log('Sending message:', messageData);
    
    // Use both Redux for API call and direct socket for real-time communication
    // Use only socket for sending messages to avoid duplication
    // The socket will handle saving to database on the server side
    sendSocketMessage(messageData);
    
    // Clear input and typing state
    setMessageInput('');
    setIsTyping(false);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    sendTypingIndicator(sessionId, false);
  };
  
  const handleBackClick = () => {
    navigate('/');
  };
  
  const toggleSessionInfo = () => {
    setShowSessionInfo(!showSessionInfo);
  };
  
  const initiateVoiceCall = () => {
    // Check for either currentSession or sessionId from the URL parameter
    if (!currentSession && !sessionId) {
      toast.error('No active session found');
      return;
    }
    
    // Use either the currentSession.id or the sessionId from URL
    const activeSessionId = currentSession ? currentSession.id : sessionId;

    // Add a message to the chat that a call was initiated
    const callInitiatedMessage = {
      senderId: user.id,
      content: "Started an audio call",
      type: "call-started",
      sessionId: activeSessionId,
      timestamp: new Date().toISOString()
    };
    
    // Send the message to the server and update local state
    sendSocketMessage(callInitiatedMessage);

    // Dispatch to Redux to set up call state
    dispatch(setOngoingCall({ 
      id: Date.now().toString(),
      callType: 'audio',
      accepted: false,
      sessionId: activeSessionId,
      isInitiator: true,
      initiatorId: user.id
    }));

    // Notify the other user through socket
    initiateCall(activeSessionId, 'audio');
    
    toast.info('Initiating voice call...');
  };
  
  const initiateVideoCall = () => {
    alert('Video call functionality will be implemented here');
  };

  // Function to toggle the emoji picker
const toggleEmojiPicker = () => {
  setShowEmojiPicker(!showEmojiPicker);
};

// Function to handle emoji selection
const handleEmojiSelect = (emojiObject) => {
  setMessageInput((prevInput) => prevInput + emojiObject.emoji); // Append emoji to the input
  setShowEmojiPicker(false); // Close the emoji picker after selection
};

const fileInputRef = useRef(null);

const handleFileUploadClick = () => {
  if (fileInputRef.current) {
    fileInputRef.current.click(); // Open file dialog
  } else {
    console.error('File input reference is null');
  }
};

const handleFileChange = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  console.log("Selected file:", file);

  // Determine file type
  let fileType = 'file';
  if (file.type.startsWith("image/")) {
    fileType = 'image';
  } else if (file.type.startsWith("video/")) {
    fileType = 'video';
  } else if (file.type === "application/pdf") {
    fileType = 'pdf';
  }
  
  // Create a file reader to get base64 data
  const reader = new FileReader();
  reader.onload = (event) => {
    const fileData = event.target.result;
    
    // Create preview data
    setFilePreview({
      sessionId,
      content: file.name,
      type: fileType,
      senderId: user.id,
      timestamp: new Date().toISOString(),
      fileData: fileData,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size
    });
    
    // Show the preview modal
    setShowFilePreview(true);
    
    // Reset file input for future selections
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Read file as data URL for preview
  reader.readAsDataURL(file);
};

const handleSendFile = () => {
  // Handle file preview sending
  if (filePreview) {
    console.log('Sending file message:', { ...filePreview, fileData: 'DATA TRUNCATED FOR LOG' });
    
    // Send via socket
    sendSocketMessage(filePreview);
    
    // Clear preview and close modal
    setFilePreview(null);
    setShowFilePreview(false);
    return; // Return early to avoid executing audio block if we've handled a file
  }
  
  // Handle audio recording sending if present
  if (audioBlob) {
    console.log("Processing audio blob for sending:", audioBlob);
    const reader = new FileReader();
    reader.onload = (event) => {
      const fileData = event.target.result;

      const messageData = {
        sessionId,
        content: "Voice message",
        type: "audio",
        senderId: user.id,
        timestamp: new Date().toISOString(),
        fileData,
        fileName: `recording-${Date.now()}.webm`,
        fileType: "audio/webm",
        fileSize: audioBlob.size
      };

      console.log("Sending voice message:", messageData);
      sendSocketMessage(messageData);
      deleteRecording();
    };

    reader.readAsDataURL(audioBlob);
  }
};

const handleCancelFileUpload = () => {
  // Clear preview and close modal
  setFilePreview(null);
  setShowFilePreview(false);
};

const startRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);

    let chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      setAudioBlob(blob);
      setAudioUrl(url);
      setAudioChunks([]);
      clearInterval(recordingInterval);
    };

    recorder.start();
    setMediaRecorder(recorder);
    setIsRecording(true);
    setAudioChunks([]);
    setRecordingTime(0);

    // start timer
    const interval = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);
    setRecordingInterval(interval);

  } catch (err) {
    console.error("Microphone access denied:", err);
  }
};

const togglePauseResume = () => {
  if (!mediaRecorder) return;

  if (isPaused) {
    mediaRecorder.resume();
    setIsPaused(false);
  } else {
    mediaRecorder.pause();
    setIsPaused(true);
  }
};

const stopRecording = () => {
  if (mediaRecorder) {
    mediaRecorder.stop();
    mediaRecorder.stream.getTracks().forEach(track => track.stop());
    setIsRecording(false);
    setIsPaused(false);
  }
};

const deleteRecording = () => {
  setAudioBlob(null);
  setAudioUrl(null);
  setRecordingTime(0);
};

  
  return (
    <ChatContainer>
      <ChatHeader>
        <BackButton onClick={handleBackClick}>
          <FaArrowLeft />
        </BackButton>
        
        {partner && (
          <>
            <Avatar src={partner.profilePicture}>
              {!partner.profilePicture && partner.username.charAt(0).toUpperCase()}
            </Avatar>
            <UserInfo>
              <Username>{partner.username}</Username>
              <UserStatus>
                {partner.isOnline ? 'Online' : 'Offline'}
              </UserStatus>
            </UserInfo>
          </>
        )}
        
        <CallActions>
          {user && (
            <LoggedInUser>
              {user.username || user.name}
            </LoggedInUser>
          )}
          <SessionInfoButton onClick={toggleSessionInfo}>
            Session Info
          </SessionInfoButton>
          <CallButton onClick={initiateVoiceCall}>
            <BsTelephone />
          </CallButton>
          <CallButton onClick={initiateVideoCall}>
            <BsCameraVideo />
          </CallButton>
        </CallActions>
      </ChatHeader>
      
      <ChatBody>
        {messagesLoading ? (
          <div>Loading messages...</div>
        ) : (
          <>
            {userTyping && (
              <TypingIndicator>
                {partner?.username} is typing...
              </TypingIndicator>
            )}
            
            {console.log('Messages in Chat component:', messages)}
            {messages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                No messages yet. Start the conversation!
              </div>
            ) : (
              <div style={{ width: '100%', padding: '0.5rem 0' }}>
                {/* Sort messages chronologically (oldest to newest) and render */}
                {[...messages]
                  .filter(message => message && message.content)
                  .sort((a, b) => {
                    const timeA = new Date(a.createdAt || a.timestamp || 0).getTime();
                    const timeB = new Date(b.createdAt || b.timestamp || 0).getTime();
                    return timeA - timeB;
                  })
                  .map(message => {
                    try {
                      const isOwn = user && message.senderId === user.id;
                      console.log('Rendering message:', message, 'isOwn:', isOwn);
                      return (
                        <MessageComponent 
                          key={message.id || Math.random().toString(36).substr(2, 9)} 
                          message={message} 
                          isOwn={isOwn} 
                        />
                      );
                    } catch (error) {
                      console.error('Error rendering message:', error, message);
                    return null;
                  }
                })}
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </>
        )}
      </ChatBody>
      
      <ChatFooter>
        <MessageForm onSubmit={handleSendMessage}>
           <InputActions>
            {/* Emoji Picker Button */}
            <ActionButton type="button" onClick={toggleEmojiPicker}>
              <BsEmojiSmile />
            </ActionButton>

            {/* Emoji Picker */}
            {showEmojiPicker && (
              <div style={{ position: 'absolute', bottom: '60px', left: '20px', zIndex: 1000 }}>
                <EmojiPicker
                  onEmojiClick={handleEmojiSelect}
                />
                <button
                  onClick={() => setShowEmojiPicker(false)}
                  style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    color: '#000000ff',
                    border: 'none',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    cursor: 'pointer',
                  }}
                >
                  X
                </button>
              </div>
            )}
            {/* File Upload Button */}
            <ActionButton type="button" onClick={handleFileUploadClick} title="Attach File">
              <BsPaperclip />
            </ActionButton>

            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            {/* Mic Button (only shown when not recording or when no audio blob exists) */}
            {!isRecording && !audioBlob && (
              <ActionButton type="button" onClick={startRecording} title="Record Voice">
                <BsMic />
              </ActionButton>
            )}
          </InputActions>
          
          {/* Audio Preview UI (shown after recording is complete) */}
          {audioBlob ? (
            <div style={{ display: 'flex', alignItems: 'center', flex: 1, marginRight: '0.5rem' }}>
              <audio controls src={audioUrl} style={{ flex: 1, maxHeight: '40px' }} />
              <ActionButton type="button" onClick={deleteRecording} title="Delete Recording">
                🗑️
              </ActionButton>
              <SendButton type="button" onClick={handleSendFile}>
                <IoMdSend />
              </SendButton>
            </div>
          ) : (
            /* Text Input or Recording UI */
            <MessageInputContainer>
              <MessageInput
                type="text"
                placeholder={isRecording ? "Recording..." : "Type a message..."}
                value={messageInput}
                onChange={handleInputChange}
                disabled={isRecording}
              />
              
              {/* Recording Controls (shown inside the input field) */}
              {isRecording && (
                <RecordingControls>
                  {/* Audio wave visualization */}
                  <RecordingWaves>
                    {[...Array(5)].map((_, i) => (
                      <WaveLine 
                        key={i} 
                        delay={(i + 1) * 0.2} 
                        isPaused={isPaused}
                      />
                    ))}
                  </RecordingWaves>
                  <RecordingTimer>
                    {Math.floor(recordingTime / 60)}:{("0" + (recordingTime % 60)).slice(-2)}
                  </RecordingTimer>
                  <RecordingButton type="button" onClick={togglePauseResume} title={isPaused ? "Resume" : "Pause"}>
                    {isPaused ? "▶️" : "⏸️"}
                  </RecordingButton>
                  <RecordingButton type="button" onClick={stopRecording} title="Stop Recording">
                    ⏹️
                  </RecordingButton>
                </RecordingControls>
              )}
            </MessageInputContainer>
          )}
          
          {/* Send Button (only shown when not in recording mode or audio preview) */}
          {!isRecording && !audioBlob && (
            <SendButton type="submit">
              <IoMdSend />
            </SendButton>
          )}
        </MessageForm>
      </ChatFooter>
      
      {/* Session Info Modal */}
      {showSessionInfo && (
        <Modal>
          <ModalOverlay onClick={toggleSessionInfo} />
          <ModalContent onClick={(e) => e.stopPropagation()}>
            <ModalTitle>Session Information</ModalTitle>
            
            <div>
              <p>Share this QR code or session ID with others to join this chat:</p>
              <QRCodeContainer>
                <QRCodeSVG 
                  value={qrValue}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
                
                <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                  <p>Session ID:</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <code style={{ 
                      background: '#f0f0f0', 
                      padding: '0.5rem', 
                      borderRadius: '4px',
                      wordBreak: 'break-all'
                    }}>
                      {sessionId}
                    </code>
                    <button 
                      onClick={handleCopySessionId} 
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#1a73e8',
                        fontSize: '1.25rem',
                      }}
                      title="Copy Session ID"
                    >
                      <FaCopy />
                    </button>
                  </div>
                  {copySuccess && (
                    <div style={{ marginTop: '0.5rem', color: 'green', fontSize: '0.875rem' }}>
                      Message copied!
                    </div>
                  )}
                </div>
              </QRCodeContainer>
            </div>
            
            <ModalButton onClick={toggleSessionInfo}>
              Close
            </ModalButton>
          </ModalContent>
        </Modal>
      )}
      
      {/* File Preview Modal */}
      {showFilePreview && filePreview && (
        <Modal>
          <ModalOverlay onClick={handleCancelFileUpload} />
          <ModalContent style={{ maxWidth: '500px' }}>
            <h3 style={{ marginTop: 0 }}>File Preview</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <strong>File:</strong> {filePreview.fileName}
            </div>
            
            {filePreview.type === 'image' && (
              <img 
                src={filePreview.fileData} 
                alt={filePreview.fileName} 
                style={{ 
                  maxWidth: '100%', 
                  maxHeight: '300px', 
                  objectFit: 'contain',
                  borderRadius: '8px',
                  marginBottom: '1rem'
                }} 
              />
            )}
            
            {filePreview.type === 'video' && (
              <video 
                controls 
                style={{ 
                  maxWidth: '100%', 
                  maxHeight: '300px',
                  borderRadius: '8px',
                  marginBottom: '1rem'
                }}
              >
                <source src={filePreview.fileData} type={filePreview.fileType} />
                Your browser does not support the video tag.
              </video>
            )}
            
            {filePreview.type === 'pdf' && (
              <div style={{
                padding: '2rem',
                background: '#f0f0f0',
                borderRadius: '8px',
                textAlign: 'center',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                  <FaFilePdf />
                </div>
                <div>PDF Document Preview</div>
              </div>
            )}
            
            {filePreview.type === 'file' && (
              <div style={{
                padding: '2rem',
                background: '#f0f0f0',
                borderRadius: '8px',
                textAlign: 'center',
                marginBottom: '1rem'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                  <FaFile />
                </div>
                <div>File Preview</div>
              </div>
            )}
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <ModalButton 
                onClick={handleCancelFileUpload}
                style={{ background: '#f0f0f0', color: '#333' }}
              >
                Cancel
              </ModalButton>
              <ModalButton onClick={handleSendFile}>
                Send
              </ModalButton>
            </div>
          </ModalContent>
        </Modal>
      )}
      
      {/* Audio Call Handler */}
      <CallHandler />
      
      {/* Incoming Call UI */}
      <IncomingCallUI incomingCall={incomingCall} />
    </ChatContainer>
  );
};

export default Chat;
