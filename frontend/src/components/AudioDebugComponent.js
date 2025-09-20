import React, { useEffect, useState } from 'react';
import { CALL_SOUNDS } from '../utils/soundService';

/**
 * AudioDebugComponent
 * 
 * This component is used to debug audio playback issues.
 * It displays the status of each required audio file and allows manual testing.
 */
const AudioDebugComponent = () => {
  const [audioStatus, setAudioStatus] = useState({});
  const [playing, setPlaying] = useState({});
  
  useEffect(() => {
    checkAudioFiles();
  }, []);
  
  const checkAudioFiles = async () => {
    const sounds = Object.values(CALL_SOUNDS);
    const status = {};
    
    for (const soundPath of sounds) {
      try {
        const response = await fetch(soundPath);
        status[soundPath] = {
          exists: response.ok,
          status: response.status,
          type: response.headers.get('content-type')
        };
      } catch (error) {
        status[soundPath] = {
          exists: false,
          error: error.message
        };
      }
    }
    
    setAudioStatus(status);
  };
  
  const playSound = (soundPath) => {
    const audio = new Audio(soundPath);
    audio.onplay = () => setPlaying(prev => ({ ...prev, [soundPath]: true }));
    audio.onended = () => setPlaying(prev => ({ ...prev, [soundPath]: false }));
    audio.onerror = (e) => {
      console.error('Error playing sound:', e);
      setPlaying(prev => ({ ...prev, [soundPath]: false }));
    };
    audio.play().catch(error => {
      console.error('Failed to play sound:', error);
      setPlaying(prev => ({ ...prev, [soundPath]: false }));
    });
  };
  
  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2>Audio Debug Tool</h2>
      <p>This tool checks if the required audio files for calls exist and can be played.</p>
      
      <div style={{ marginTop: '20px' }}>
        <h3>Audio Files Status</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #ddd' }}>Sound</th>
              <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #ddd' }}>Path</th>
              <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #ddd' }}>Status</th>
              <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #ddd' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(CALL_SOUNDS).map(([name, path]) => (
              <tr key={path}>
                <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{name}</td>
                <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>{path}</td>
                <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>
                  {!audioStatus[path] ? (
                    'Checking...'
                  ) : audioStatus[path].exists ? (
                    <span style={{ color: 'green' }}>✓ Available</span>
                  ) : (
                    <span style={{ color: 'red' }}>✗ Not found ({audioStatus[path].error || audioStatus[path].status})</span>
                  )}
                </td>
                <td style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>
                  <button
                    onClick={() => playSound(path)}
                    disabled={!audioStatus[path]?.exists || playing[path]}
                  >
                    {playing[path] ? 'Playing...' : 'Test Play'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div style={{ marginTop: '20px' }}>
        <h3>Troubleshooting</h3>
        <ol>
          <li>If files are missing, make sure they exist in the public/sounds directory</li>
          <li>Ensure all MP3 files are valid and not corrupted</li>
          <li>Try clicking a button on the page first to enable audio (browser autoplay policy)</li>
          <li>Check browser console for any errors related to audio playback</li>
        </ol>
      </div>
    </div>
  );
};

export default AudioDebugComponent;
