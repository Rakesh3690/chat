/**
 * CallPermissions Module
 * 
 * This module handles device permission checks and requests for audio/video calls.
 */

/**
 * Check if the browser supports getUserMedia API
 * 
 * @returns {boolean} - True if supported, false otherwise
 */
export const isGetUserMediaSupported = () => {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
};

/**
 * Check if audio permissions are granted
 * 
 * @returns {Promise<boolean>} - Promise resolving to true if permissions are granted
 */
export const checkAudioPermissions = async () => {
  if (!isGetUserMediaSupported()) {
    return false;
  }
  
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // Clean up by stopping all tracks
    stream.getTracks().forEach(track => track.stop());
    
    return true;
  } catch (error) {
    console.error('Audio permissions not granted:', error);
    return false;
  }
};

/**
 * Check if video permissions are granted
 * 
 * @returns {Promise<boolean>} - Promise resolving to true if permissions are granted
 */
export const checkVideoPermissions = async () => {
  if (!isGetUserMediaSupported()) {
    return false;
  }
  
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    
    // Clean up by stopping all tracks
    stream.getTracks().forEach(track => track.stop());
    
    return true;
  } catch (error) {
    console.error('Video permissions not granted:', error);
    return false;
  }
};

/**
 * Request audio permissions
 * 
 * @returns {Promise<MediaStream>} - Promise resolving to the audio stream if granted
 */
export const requestAudioPermissions = async () => {
  if (!isGetUserMediaSupported()) {
    throw new Error('getUserMedia API is not supported in this browser');
  }
  
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    console.error('Failed to get audio permissions:', error);
    throw error;
  }
};

/**
 * Request video permissions
 * 
 * @returns {Promise<MediaStream>} - Promise resolving to the video stream if granted
 */
export const requestVideoPermissions = async () => {
  if (!isGetUserMediaSupported()) {
    throw new Error('getUserMedia API is not supported in this browser');
  }
  
  try {
    return await navigator.mediaDevices.getUserMedia({ video: true });
  } catch (error) {
    console.error('Failed to get video permissions:', error);
    throw error;
  }
};

/**
 * Request both audio and video permissions
 * 
 * @returns {Promise<MediaStream>} - Promise resolving to the combined stream if granted
 */
export const requestAudioVideoPermissions = async () => {
  if (!isGetUserMediaSupported()) {
    throw new Error('getUserMedia API is not supported in this browser');
  }
  
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
  } catch (error) {
    console.error('Failed to get audio and video permissions:', error);
    throw error;
  }
};

/**
 * Get available audio input devices
 * 
 * @returns {Promise<MediaDeviceInfo[]>} - Promise resolving to list of audio input devices
 */
export const getAudioInputDevices = async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    throw new Error('enumerateDevices not supported');
  }
  
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(device => device.kind === 'audioinput');
  } catch (error) {
    console.error('Failed to get audio input devices:', error);
    throw error;
  }
};

/**
 * Get available video input devices
 * 
 * @returns {Promise<MediaDeviceInfo[]>} - Promise resolving to list of video input devices
 */
export const getVideoInputDevices = async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    throw new Error('enumerateDevices not supported');
  }
  
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(device => device.kind === 'videoinput');
  } catch (error) {
    console.error('Failed to get video input devices:', error);
    throw error;
  }
};

/**
 * Get available audio output devices
 * 
 * @returns {Promise<MediaDeviceInfo[]>} - Promise resolving to list of audio output devices
 */
export const getAudioOutputDevices = async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    throw new Error('enumerateDevices not supported');
  }
  
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(device => device.kind === 'audiooutput');
  } catch (error) {
    console.error('Failed to get audio output devices:', error);
    throw error;
  }
};
