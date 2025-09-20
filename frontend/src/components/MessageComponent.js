import React, { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useSelector } from 'react-redux';
import { sendMessageReaction, removeMessageReaction } from '../services/socketService';
import { FaFile, FaFilePdf, FaFileImage, FaFileVideo, FaDownload, FaVolumeUp, FaPlay, FaPause, FaVolumeMute, FaEllipsisV } from 'react-icons/fa';
import { BiDownload } from 'react-icons/bi';
import { MdSpeed } from 'react-icons/md';
import { BsTelephone, BsTelephoneX } from 'react-icons/bs';
import CallLogEntry from './CallLogEntry';

const MessageBubble = styled.div`
  position: relative;
  max-width: 75%;
  word-wrap: break-word;
  word-break: break-word;
  overflow-wrap: break-word;
  padding: 0.75rem 1rem;
  border-radius: 1rem;
  margin-bottom: 0.5rem;
  text-align: left;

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

const MessageContent = styled.div`
  display: flex;
  flex-direction: column;
`;

const TextContent = styled.div`
  margin-bottom: 0.5rem;
  text-align: left;
  overflow-wrap: break-word;
  word-break: break-word;
`;

const CallContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

const CallIcon = styled.div`
  margin-right: 5px;
  color: ${props => props.status === 'missed' ? '#e74c3c' : 
         props.status === 'ended' ? '#7f8c8d' : 
         props.status === 'started' ? '#3498db' : '#2ecc71'};
`;

const FileAttachment = styled.div`
  display: flex;
  flex-direction: column;
  margin-top: 0.5rem;
  padding: 0.5rem;
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: 0.5rem;
`;

const FilePreview = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
`;

const FileIcon = styled.div`
  font-size: 1.5rem;
  color: #1a73e8;
`;

const FileInfo = styled.div`
  flex: 1;
  overflow: hidden;
`;

const FileName = styled.div`
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const FileSize = styled.div`
  font-size: 0.75rem;
  opacity: 0.7;
`;

const ImagePreview = styled.img`
  max-width: 100%;
  max-height: 200px;
  border-radius: 0.5rem;
  margin-top: 0.5rem;
  object-fit: contain;
`;

const VideoPreview = styled.video`
  max-width: 100%;
  max-height: 200px;
  border-radius: 0.5rem;
  margin-top: 0.5rem;
  object-fit: contain;
`;

const AudioPlayer = styled.div`
    width: 100%;
    height: 10px;
    display: flex;
    align-items: center;
    background-color: rgba(0, 0, 0, 0.05);
    border-radius: 0.5rem;
    padding-top: 0.5rem;
    padding-bottom: 0.5rem;
`;

const AudioControlButton = styled.button`
  background: none;
  border: none;
  font-size: 1.25rem;
  color: #1a73e8;
  cursor: pointer;
  margin-right: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: rgba(26, 115, 232, 0.1);
  }
`;

const AudioProgressBar = styled.div`
  flex: 1;
  height: 6px;
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 3px;
  position: relative;
  cursor: pointer;
  margin: 0 0.5rem;
`;

const AudioProgress = styled.div`
  height: 100%;
  background-color: #1a73e8;
  border-radius: 3px;
  width: ${props => props.progress || '0%'};
`;

const AudioTimeDisplay = styled.div`
  font-size: 0.75rem;
  color: #666;
  margin-left: 0.5rem;
`;

const VolumeContainer = styled.div`
  display: flex;
  align-items: center;
  position: relative;
  margin-left: 0.5rem;
`;

const VolumeSlider = styled.input`
    width: 80px;
    left: 18px;
    height: 6px;
    margin-left: 0;
    -webkit-appearance: none;
    background: rgba(0, 0, 0, 0.1);
    border-radius: 3px;
    outline: none;
    opacity: 0;
    transition: opacity 0.2s, transform 0.2s;
    position: absolute;
    bottom: 100%;
    transform: rotate(-90deg) translateY(0);
    transform-origin: left bottom;
    z-index: 2;

    &::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #1a73e8;
        cursor: pointer;
    }
    
    &::-moz-range-thumb {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #1a73e8;
        cursor: pointer;
    }

    /* Show and rotate vertically on hover of parent VolumeContainer */
    ${VolumeContainer}:hover & {
        opacity: 1;
        transform: rotate(-90deg) translateY(0);
        left: 18px;
        bottom: 100%;
    }
`;

const OptionsContainer = styled.div`
  position: relative;
  margin-left: 0.5rem;
`;

const OptionsButton = styled.button`
  background: none;
  border: none;
  color: #666;
  font-size: 1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  
  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }
`;

const OptionsMenu = styled.div`
  position: absolute;
  bottom: 35px;
  right: 0;
  background: white;
  border-radius: 0.5rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  width: 150px;
  z-index: 10;
  overflow: hidden;
`;

const OptionItem = styled.button`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 0.5rem 1rem;
  border: none;
  background: none;
  text-align: left;
  cursor: pointer;
  font-size: 0.875rem;
  
  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }
  
  svg {
    margin-right: 0.5rem;
    font-size: 1rem;
  }
`;

const SpeedOptions = styled.div`
  display: flex;
  flex-direction: column;
  border-top: 1px solid #eee;
`;

const SpeedOption = styled.button`
  border: none;
  background: ${props => props.isActive ? 'rgba(26, 115, 232, 0.1)' : 'none'};
  color: ${props => props.isActive ? '#1a73e8' : '#666'};
  padding: 0.25rem 0.5rem;
  text-align: left;
  font-size: 0.75rem;
  cursor: pointer;
  
  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }
`;

const DownloadButton = styled.a`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background-color: #1a73e8;
  color: white;
  border-radius: 0.5rem;
  text-decoration: none;
  font-size: 0.875rem;
  margin-top: 0.5rem;
  
  &:hover {
    background-color: #0d47a1;
  }
`;

const MessageTime = styled.div`
  font-size: 0.75rem;
  opacity: 0.7;
  text-align: right;
  margin-top: 0.25rem;
`;

const MessageReactions = styled.div`
  position: absolute;
  ${props => props.isOwn ? 'left: 0;' : 'right: -0.75rem;'}
  background-color: white;
  border-radius: 1rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow: visible; /* Changed from hidden to visible for the emoji picker */
  z-index: 10;
  opacity: 0; /* Initially invisible */
  transition: opacity 0.2s ease-in-out;
  
  #message-container:hover & {
    opacity: 1; /* Show on hover */
  }
`;

const ReactionCount = styled.span`
  margin-right: 0.25rem;
  font-size: 0.75rem;
`;

const ExistingReaction = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.4rem;
  border-radius: 1rem;
  cursor: pointer;
  transition: background-color 0.2s;
  position: relative;
  
  &:hover {
    background-color: #f0f0f0;
  }
`;

// Special styling for user's own reactions to indicate they can be changed
const UserReaction = styled(ExistingReaction)`
  &:hover {
    background-color: #e3f2fd;
  }
  
  &:hover::after {
    content: '↓';
    position: absolute;
    bottom: -8px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 10px;
    color: #1a73e8;
  }
`;

// Add reaction button styled similar to ExistingReaction
const AddReactionButton = styled(ExistingReaction)`
  font-size: 1.1rem;
  border: 1px solid #ddd;
  background-color: white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  opacity: inherit; /* Inherit opacity from parent to follow the same hover behavior */
  
  &:hover {
    background-color: #f0f0f0;
    transform: scale(1.1);
  }
`;

const EmojiPickerContainer = styled.div`
  position: absolute;
  bottom: 30px;
  ${props => props.isOwn ? 'right: 0;' : 'left: 0;'}
  z-index: 20; /* Increase z-index to ensure it's above other elements */
  background-color: white;
  border-radius: 0.5rem;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.1);
  padding: 0.25rem 0.5rem;
  display: flex;
  flex-direction: row;  /* row layout */
  flex-wrap: nowrap;    /* don't wrap into new lines */
  align-items: center;
`;


const MessageWrapper = styled.div`
  position: relative;
  display: inline-block; /* 👈 shrink to fit bubble width */
  max-width: 75%;        /* same as bubble */
  align-self: ${props => (props.isOwn ? 'flex-end' : 'flex-start')};
`;

const MessageContainer = styled.div`
  position: relative;
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow: visible;
`;

const EmojiButton = styled.button`
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 0.25rem;
  margin: 0 0.25rem;
  transition: transform 0.1s;
  
  &:hover {
    transform: scale(1.2);
  }
`;

// File viewer modal components
const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
`;

const ModalContent = styled.div`
  position: relative;
  z-index: 1001;
  max-width: 90vw;
  max-height: 90vh;
  overflow: auto;
  background-color: ${props => props.transparent ? 'transparent' : 'white'};
  border-radius: 8px;
  padding: ${props => props.transparent ? '0' : '1rem'};
`;

const CloseButton = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  background-color: rgba(0, 0, 0, 0.5);
  color: white;
  border: none;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1rem;
  z-index: 1002;
  
  &:hover {
    background-color: rgba(0, 0, 0, 0.8);
  }
`;

const FullSizeImage = styled.img`
  max-width: 90vw;
  max-height: 80vh;
  object-fit: contain;
`;

const FullSizeVideo = styled.video`
  max-width: 90vw;
  max-height: 80vh;
  object-fit: contain;
`;

const PDFViewer = styled.iframe`
  width: 90vw;
  height: 80vh;
  border: none;
`;

// Common emoji set for reactions
const commonEmojis = ['👍', '❤️', '😂', '😮', '😢', '👏'];

// Custom Audio Player Component
const CustomAudioPlayer = ({ src, type }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState('0:00');
  const [duration, setDuration] = useState('0:00');
  const [volume, setVolume] = useState(1);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showOptions, setShowOptions] = useState(false);
  const [showSpeedOptions, setShowSpeedOptions] = useState(false);
  const audioRef = useRef(null);
  const volumeContainerRef = useRef(null);
  const optionsContainerRef = useRef(null);

  // Format time in mm:ss
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Handle play/pause
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Handle volume change
  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
      setIsMuted(newVolume === 0);
    }
  };

  // Toggle mute
  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.volume = volume || 1;
        setIsMuted(false);
      } else {
        audioRef.current.volume = 0;
        setIsMuted(true);
      }
    }
  };

  // Change playback speed
  const changePlaybackSpeed = (speed) => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
      setPlaybackSpeed(speed);
    }
    setShowSpeedOptions(false);
    setShowOptions(false);
  };

  // Toggle options menu
  const toggleOptions = () => {
    setShowOptions(!showOptions);
    // Close speed options when toggling main options
    if (!showOptions) {
      setShowSpeedOptions(false);
    }
  };

  // Toggle speed options
  const toggleSpeedOptions = () => {
    setShowSpeedOptions(!showSpeedOptions);
  };

  // Handle click outside of menus to close them
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (volumeContainerRef.current && !volumeContainerRef.current.contains(e.target)) {
        setShowVolumeSlider(false);
      }
      if (optionsContainerRef.current && !optionsContainerRef.current.contains(e.target)) {
        setShowOptions(false);
        setShowSpeedOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Set up event listeners when component mounts
  useEffect(() => {
    const audio = audioRef.current;
    
    // Update duration when metadata is loaded
    const handleLoadedMetadata = () => {
      if (audio) {
        setDuration(formatTime(audio.duration));
      }
    };
    
    // Update progress as audio plays
    const handleTimeUpdate = () => {
      if (audio) {
        const progressPercent = (audio.currentTime / audio.duration) * 100;
        setProgress(progressPercent);
        setCurrentTime(formatTime(audio.currentTime));
      }
    };
    
    // Reset when audio ends
    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(formatTime(0));
    };

    if (audio) {
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('ended', handleEnded);
    }

    // Clean up event listeners
    return () => {
      if (audio) {
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('ended', handleEnded);
      }
    };
  }, []);

  // Handle seeking when user clicks on progress bar
  const handleSeek = (e) => {
    if (audioRef.current) {
      const progressBar = e.currentTarget;
      const clickPosition = e.nativeEvent.offsetX;
      const progressBarWidth = progressBar.clientWidth;
      const seekPercentage = (clickPosition / progressBarWidth);
      
      audioRef.current.currentTime = seekPercentage * audioRef.current.duration;
    }
  };

  return (
    <AudioPlayer>
      {/* Hidden native audio element */}
      <audio ref={audioRef} style={{ display: 'none' }}>
        <source src={src} type={type} />
        Your browser does not support the audio element.
      </audio>
      
      {/* Custom controls */}
      <AudioControlButton onClick={togglePlay}>
        {isPlaying ? <FaPause /> : <FaPlay />}
      </AudioControlButton>
      
      <AudioProgressBar onClick={handleSeek}>
        <AudioProgress progress={`${progress}%`} />
      </AudioProgressBar>
      
      <AudioTimeDisplay>
        {currentTime} / {duration}
      </AudioTimeDisplay>
      
      {/* Volume Control */}
      <VolumeContainer 
        ref={volumeContainerRef}
        onMouseEnter={() => setShowVolumeSlider(true)}
        onMouseLeave={() => setShowVolumeSlider(false)}
      >
        <AudioControlButton onClick={toggleMute} style={{ width: '30px', height: '30px' }}>
          {isMuted ? <FaVolumeMute /> : <FaVolumeUp />}
        </AudioControlButton>
        <VolumeSlider 
          type="range" 
          min="0" 
          max="1" 
          step="0.01" 
          value={isMuted ? 0 : volume}
          onChange={handleVolumeChange}
          style={{ opacity: showVolumeSlider ? 1 : 0 }}
        />
      </VolumeContainer>
      
      {/* Options Menu */}
      <OptionsContainer ref={optionsContainerRef}>
        <OptionsButton onClick={toggleOptions}>
          <FaEllipsisV />
        </OptionsButton>
        
        {showOptions && (
          <OptionsMenu>
            <OptionItem onClick={toggleSpeedOptions}>
              <MdSpeed /> Playback Speed
            </OptionItem>
            <OptionItem as="a" href={src} download>
              <BiDownload /> Download
            </OptionItem>
            
            {showSpeedOptions && (
              <SpeedOptions>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => (
                  <SpeedOption 
                    key={speed} 
                    onClick={() => changePlaybackSpeed(speed)}
                    isActive={playbackSpeed === speed}
                  >
                    {speed === 1 ? 'Normal' : `${speed}x`}
                  </SpeedOption>
                ))}
              </SpeedOptions>
            )}
          </OptionsMenu>
        )}
      </OptionsContainer>
    </AudioPlayer>
  );
};

const MessageComponent = ({ message, isOwn }) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedReactionEmoji, setSelectedReactionEmoji] = useState(null);
  const [viewingFile, setViewingFile] = useState(false);
  const { user } = useSelector(state => state.auth);
  const emojiPickerRef = useRef(null);
  
  // Console log for debugging
  useEffect(() => {
    console.log('MessageComponent rendering with message:', message);
  }, [message]);
  
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Byte';
    const i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
    return Math.round(bytes / Math.pow(1024, i), 2) + ' ' + sizes[i];
  };
  
  const handleEmojiSelect = (emoji) => {
    console.log('Sending reaction:', emoji, 'for message:', message.id);
    
    // Check if user already reacted with this emoji
    const userAlreadyReactedWithEmoji = message.messageReactions?.some(
      reaction => reaction.emoji === emoji && 
      reaction.user?.id?.toString() === user.id?.toString()
    );
    
    if (userAlreadyReactedWithEmoji) {
      // If clicked on the same emoji, remove it
      removeMessageReaction(message.id, emoji);
    } else {
      // Add new reaction or change existing one
      sendMessageReaction(message.id, emoji);
    }
    
    setShowEmojiPicker(false);
    setSelectedReactionEmoji(null);
  };
  
  const handleReactionClick = (e) => {
    // Stop propagation to prevent parent click handlers from firing
    if (e) e.stopPropagation();
    setShowEmojiPicker(!showEmojiPicker);
    setSelectedReactionEmoji(null); // Clear selected emoji when clicking the add button
  };
  
  const handleRemoveReaction = (emoji, e) => {
    // Stop propagation to prevent parent click handlers from firing
    if (e) e.stopPropagation();
    console.log('Removing reaction:', emoji, 'from message:', message.id);
    removeMessageReaction(message.id, emoji);
    setShowEmojiPicker(false);
    setSelectedReactionEmoji(null);
  };
  
  // New handler for reaction hover
  const handleReactionHover = (emoji, isHovering, e) => {
    if (e) e.stopPropagation();
    if (isHovering) {
      setSelectedReactionEmoji(emoji);
      setShowEmojiPicker(true);
    }
  };
  
  // Unified handler for reaction interactions
  const handleReactionInteraction = (emoji, isUserReaction, e) => {
    if (e) e.stopPropagation();
    
    if (isUserReaction) {
      // When clicking on user's own reaction, show emoji picker to change it or remove
      setSelectedReactionEmoji(emoji);
      setShowEmojiPicker(true);
    } else {
      // When clicking on someone else's reaction, show emoji picker to add your own
      setSelectedReactionEmoji(null);
      setShowEmojiPicker(true);
    }
  };
  
  const handleClickOutside = (e) => {
    if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target)) {
      // Only close if the click was not on a reaction button or existing reaction
      if (!e.target.closest('#message-reactions') && !e.target.closest('#existing-reaction')) {
        setShowEmojiPicker(false);
        setSelectedReactionEmoji(null);
      }
    }
  };
  
  useEffect(() => {
    // Add event listener for clicks outside the emoji picker
    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);
  
  // Group reactions by emoji - handle potential null or undefined values
  const reactionGroups = {};
  try {
    if (message && message.messageReactions && Array.isArray(message.messageReactions) && message.messageReactions.length > 0) {
      message.messageReactions.forEach(reaction => {
        if (reaction && reaction.emoji) {
          if (!reactionGroups[reaction.emoji]) {
            reactionGroups[reaction.emoji] = [];
          }
          // Only push user if it exists
          if (reaction.user) {
            reactionGroups[reaction.emoji].push(reaction.user);
          } else {
            // If no user object, push a placeholder
            reactionGroups[reaction.emoji].push({ username: 'Unknown' });
          }
        }
      });
    }
  } catch (error) {
    console.error('Error processing message reactions:', error);
  }
  
  // Render file attachment based on type
  const renderFileAttachment = () => {
    if (!message || !message.type || message.type === 'text') return null;
    
    const fileIcon = () => {
      switch (message.type) {
        case 'image':
          return <FaFileImage />;
        case 'video':
          return <FaFileVideo />;
        case 'audio':
          return <FaVolumeUp />;
        case 'pdf':
          return <FaFilePdf />;
        default:
          return <FaFile />;
      }
    };
    
    const handleFileClick = () => {
      setViewingFile(true);
    };
    
    return (
      <FileAttachment>
        <FilePreview onClick={handleFileClick} style={{ cursor: 'pointer' }}>
          <FileIcon>{fileIcon()}</FileIcon>
          <FileInfo>
            <FileName>{message.fileName || message.content}</FileName>
            <FileSize>{formatFileSize(message.fileSize)}</FileSize>
          </FileInfo>
        </FilePreview>
        
        {message.type === 'image' && message.fileData && (
          <ImagePreview 
            src={message.fileData} 
            alt={message.fileName || 'Image'} 
            onClick={handleFileClick}
            style={{ cursor: 'pointer' }}
          />
        )}
        
        {message.type === 'video' && message.fileData && (
          <VideoPreview controls>
            <source src={message.fileData} type={message.fileType} />
            Your browser does not support the video tag.
          </VideoPreview>
        )}
        
        {message.type === 'audio' && message.fileData && (
          <CustomAudioPlayer src={message.fileData} type={message.fileType} />
        )}
        
        {/* {message.fileData && (
          <DownloadButton 
            href={message.fileData} 
            download={message.fileName || 'download'}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaDownload /> Download
          </DownloadButton>
        )} */}
      </FileAttachment>
    );
  };
  // Handle call messages with the new CallLogEntry component
  if (message.type?.includes('call-')) {
    return <CallLogEntry message={message} />;
  }

  return (
    <MessageContainer id="message-container">
        <MessageWrapper isOwn={isOwn}>
            <MessageBubble isOwn={isOwn} id="message-bubble">
              <MessageContent>
                
                {/* Only show text content if type is text or if there's content besides filename */}
                {(message.type === 'text' || (message.content && message.content !== message.fileName)) && (
                  <TextContent>{message.content}</TextContent>
                )}
                
                {/* Render file attachment if applicable */}
                {message.type !== 'text' && renderFileAttachment()}
              </MessageContent>
              
              <MessageTime>
                {formatTime(message && (message.createdAt || message.timestamp))}
              </MessageTime>

              {/* Reactions - show only if there are reactions or it's a received message without call type */}
              {(Object.keys(reactionGroups).length > 0 || (!isOwn && !message.type?.includes('call-'))) && (
                <MessageReactions 
                  isOwn={isOwn} 
                  id="message-reactions"
                  style={{
                    // Keep reactions visible if there are existing reactions
                    opacity: Object.keys(reactionGroups).length > 0 ? 1 : null
                  }}
                >
                  {Object.entries(reactionGroups).map(([emoji, users]) => {
                      const currentUserReacted = users.some(
                          u => u && u.id && user && u.id.toString() === user.id.toString()
                      );
                      
                      // Determine if this is the reaction that should show the emoji picker
                      const shouldShowPicker = currentUserReacted && showEmojiPicker && selectedReactionEmoji === emoji;
                      
                      // Use different component based on if it's the user's reaction
                      const ReactionComponent = currentUserReacted ? UserReaction : ExistingReaction;

                      return (
                          <React.Fragment key={emoji}>
                              <ReactionComponent
                                  id='existing-reaction'
                                  title={users.map(u => (u && u.username) || 'User').join(', ')}
                                  onClick={(e) => handleReactionInteraction(emoji, currentUserReacted, e)}
                                  onMouseEnter={(e) => currentUserReacted && handleReactionHover(emoji, true, e)}
                                  onMouseLeave={(e) => currentUserReacted && handleReactionHover(emoji, false, e)}
                                  style={{ cursor: 'pointer' }}
                              >
                                  <ReactionCount>{users.length}</ReactionCount>
                                  {emoji}
                              </ReactionComponent>
                              
                              {/* Show emoji picker under this specific reaction if it's the user's */}
                              {shouldShowPicker && (
                                  <EmojiPickerContainer 
                                      ref={emojiPickerRef} 
                                      isOwn={isOwn} 
                                      id="emoji-picker"
                                      onClick={(e) => e.stopPropagation()}
                                      style={{ 
                                          position: 'absolute',
                                          bottom: '30px',
                                          left: '0'
                                      }}
                                  >
                                      {commonEmojis.map(pickerEmoji => (
                                          <EmojiButton 
                                              key={pickerEmoji} 
                                              onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleEmojiSelect(pickerEmoji);
                                              }}
                                          >
                                              {pickerEmoji}
                                          </EmojiButton>
                                      ))}
                                  </EmojiPickerContainer>
                              )}
                          </React.Fragment>
                      );
                  })}
                  
                  {/* Add reaction button only for received messages and when user hasn't reacted yet */}
                  {!isOwn && !message.type?.includes('call-') && 
                    !message.messageReactions?.some(reaction => 
                      reaction.user?.id?.toString() === user?.id?.toString()
                    ) && (
                    <AddReactionButton 
                      onClick={(e) => handleReactionClick(e)} 
                      title="Add Reaction"
                    >
                      😊
                    </AddReactionButton>
                  )}
                  
                  {/* Main emoji picker (for the Add Reaction button) */}
                  {showEmojiPicker && selectedReactionEmoji === null && (
                    <EmojiPickerContainer 
                      ref={emojiPickerRef} 
                      isOwn={isOwn} 
                      id="emoji-picker"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {commonEmojis.map(emoji => (
                        <EmojiButton 
                          key={emoji} 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEmojiSelect(emoji);
                          }}
                        >
                          {emoji}
                        </EmojiButton>
                      ))}
                    </EmojiPickerContainer>
                  )}
                </MessageReactions>
              )}
            </MessageBubble>
        </MessageWrapper>
        
        {/* File Viewer Modal */}
        {viewingFile && message && message.fileData && (
          <Modal>
            <ModalOverlay onClick={() => setViewingFile(false)} />
            <CloseButton onClick={() => setViewingFile(false)}>✕</CloseButton>
            <ModalContent transparent={message.type === 'image' || message.type === 'video'}>
              {message.type === 'image' && (
                <FullSizeImage 
                  src={message.fileData} 
                  alt={message.fileName || 'Image'} 
                />
              )}
              
              {message.type === 'video' && (
                <FullSizeVideo controls autoPlay>
                  <source src={message.fileData} type={message.fileType} />
                  Your browser does not support the video tag.
                </FullSizeVideo>
              )}
              
              {message.type === 'pdf' && (
                <PDFViewer 
                  src={message.fileData} 
                  title={message.fileName || 'PDF Document'} 
                />
              )}
              
              {message.type !== 'image' && message.type !== 'video' && message.type !== 'pdf' && (
                <div style={{ padding: '2rem', color: 'white', textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>
                    <FaFile />
                  </div>
                  <h3>{message.fileName || message.content}</h3>
                  <p>This file type can't be previewed directly.</p>
                  <DownloadButton 
                    href={message.fileData} 
                    download={message.fileName || 'download'}
                    style={{ marginTop: '1rem' }}
                  >
                    <FaDownload /> Download File
                  </DownloadButton>
                </div>
              )}
            </ModalContent>
          </Modal>
        )}
    </MessageContainer>
  );
};

export default MessageComponent;
