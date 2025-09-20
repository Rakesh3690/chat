/**
 * Sound Service for managing audio effects in the application
 */

// Cache for audio elements to avoid recreating them
const audioCache = {};

/**
 * Preload audio files for better performance
 * 
 * @param {string[]} soundPaths - Array of sound file paths to preload
 */
export const preloadSounds = (soundPaths) => {
  soundPaths.forEach(path => {
    if (!audioCache[path]) {
      const audio = new Audio(path);
      audio.preload = 'auto';
      audioCache[path] = audio;
      
      // Load the audio file
      audio.load();
    }
  });
};

/**
 * Play a sound effect
 * 
 * @param {string} soundPath - Path to the sound file
 * @param {Object} options - Playback options
 * @param {boolean} options.loop - Whether to loop the sound (default: false)
 * @param {number} options.volume - Volume level from 0 to 1 (default: 1)
 * @returns {HTMLAudioElement} - The audio element being played
 */
export const playSound = (soundPath, options = {}) => {
  // Set default options
  const { loop = false, volume = 1 } = options;
  
  // Create or reuse audio element
  let audio = audioCache[soundPath];
  if (!audio) {
    audio = new Audio(soundPath);
    audioCache[soundPath] = audio;
  }
  
  // Reset to beginning if already playing
  audio.currentTime = 0;
  
  // Apply options
  audio.loop = loop;
  audio.volume = volume;
  
  // Play the sound with error handling
  const playPromise = audio.play();
  
  // Handle browser autoplay restrictions
  if (playPromise !== undefined) {
    playPromise.catch(error => {
      console.warn(`Failed to play sound ${soundPath}:`, error);
      // If autoplay failed, we should return null so components can handle it
      return null;
    });
  }
  
  return audio;
};

/**
 * Stop a sound that's currently playing
 * 
 * @param {string} soundPath - Path to the sound file to stop
 */
export const stopSound = (soundPath) => {
  const audio = audioCache[soundPath];
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
};

/**
 * Stop all sounds that are currently playing
 */
export const stopAllSounds = () => {
  Object.values(audioCache).forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });
};

// Call-specific sound paths
export const CALL_SOUNDS = {
  RINGTONE: '/sounds/ringtone.mp3',
  CALL_CONNECT: '/sounds/call-connect.mp3',
  CALL_END: '/sounds/call-end.mp3',
};

// Preload call sounds for better performance
preloadSounds([
  CALL_SOUNDS.RINGTONE,
  CALL_SOUNDS.CALL_CONNECT,
  CALL_SOUNDS.CALL_END
]);
