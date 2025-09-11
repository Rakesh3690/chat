import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { joinSession } from '../store/slices/sessionSlice';
import styled from 'styled-components';
import { Html5Qrcode } from 'html5-qrcode';
import { FaArrowLeft } from 'react-icons/fa';

const ScannerContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  padding: 2rem;
  background-color: #f5f7fb;
`;

const Header = styled.header`
  width: 100%;
  max-width: 600px;
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
`;

const BackButton = styled.button`
  background: none;
  border: none;
  color: #1a73e8;
  font-size: 1.25rem;
  cursor: pointer;
  margin-right: 1rem;
  display: flex;
  align-items: center;
`;

const Title = styled.h1`
  color: #1a73e8;
  margin-bottom: 0.5rem;
`;

const Instructions = styled.p`
  color: #555;
  margin-bottom: 1.5rem;
`;

const VideoContainer = styled.div`
  width: 100%;
  max-width: 500px;
  background-color: white;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  margin-bottom: 2rem;
`;

const ScannerDiv = styled.div`
  width: 100%;
  border-radius: 4px;
`;

const ErrorMessage = styled.div`
  color: #d32f2f;
  margin-bottom: 1.5rem;
  text-align: center;
`;

const Button = styled.button`
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  margin-top: 1rem;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #0d47a1;
  }
`;

const QrScanner = () => {
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error: sessionError } = useSelector((state) => state.session);
  const scannerRef = useRef(null);
  const scannerDivId = 'qr-reader';
  
  const onScanSuccess = (decodedText) => {
    if (!decodedText) return;
    
    // Stop scanning once we find a QR code
    if (scannerRef.current) {
      scannerRef.current.stop()
        .then(() => {
          console.log('Scanner stopped after successful scan');
          setScanning(false);
          processQrCode(decodedText);
        })
        .catch(err => {
          console.error('Error stopping scanner:', err);
        });
    }
  };
  
  const onScanFailure = (error) => {
    // Don't show errors for normal scan failures
    console.debug('QR scan error:', error);
  };
  
  const processQrCode = (decodedText) => {
    try {
      // Check if the scanned text is a URL
      if (decodedText.startsWith('http')) {
        // Extract the session ID from the URL
        const url = new URL(decodedText);
        const pathParts = url.pathname.split('/');
        const sessionId = pathParts[pathParts.length - 1];
        
        if (sessionId) {
          joinChatSession(sessionId);
        } else {
          setError('Invalid QR code. Session ID not found.');
        }
      } else {
        // If it's not a URL, try to use it directly as a session ID
        joinChatSession(decodedText);
      }
    } catch (err) {
      console.error('Error processing QR code:', err);
      setError('Invalid QR code format. Please try again.');
    }
  };
  
  const joinChatSession = (sessionId) => {
    console.log('Joining chat session with ID:', sessionId);
    dispatch(joinSession(sessionId))
      .unwrap()
      .then((response) => {
        console.log('Join session success:', response);
        // Navigate to chat page with session ID
        navigate(`/chat/${sessionId}`);
      })
      .catch((err) => {
        console.error('Join session error:', err);
        setError(err.message || 'Failed to join session');
        // Restart scanner if joining failed
        startScanner();
      });
  };
  
  const startScanner = async () => {
    try {
      setScanning(true);
      setError(null);
      
      if (scannerRef.current) {
        await scannerRef.current.stop();
      }
      
      const html5QrCode = new Html5Qrcode(scannerDivId);
      
      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        onScanSuccess,
        onScanFailure
      );
      
      scannerRef.current = html5QrCode;
    } catch (err) {
      console.error("Error starting scanner:", err);
      setError("Could not access camera. Please make sure you've granted camera permissions.");
      setScanning(false);
    }
  };
  
  useEffect(() => {
    // Start scanner when component mounts
    startScanner();
    
    // Clean up scanner when component unmounts
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop()
          .catch(err => console.error("Error stopping scanner:", err));
      }
    };
  }, []);
  
  const goBack = () => {
    navigate('/');
  };
  
  return (
    <ScannerContainer>
      <Header>
        <BackButton onClick={goBack}>
          <FaArrowLeft />
        </BackButton>
        <Title>Scan QR Code</Title>
      </Header>
      
      <Instructions>
        Point your camera at a chat session QR code to join
      </Instructions>
      
      {error && <ErrorMessage>{error}</ErrorMessage>}
      
      <VideoContainer>
        <ScannerDiv id={scannerDivId} />
      </VideoContainer>
      
      {!scanning && (
        <Button onClick={startScanner}>
          {error ? "Try Again" : "Start Scanning"}
        </Button>
      )}
    </ScannerContainer>
  );
};

export default QrScanner;
