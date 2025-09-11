import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getMe } from './store/slices/authSlice';
import { initSocket, authenticateSocket, disconnectSocket } from './services/socketService';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

// Import page components
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Chat from './pages/Chat';
import QrScanner from './pages/QrScanner';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import MessageDebug from './pages/MessageDebug';
import TestJoin from './pages/TestJoin';

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);
  const { incomingCall, ongoingCall } = useSelector((state) => state.call);
  const { currentSession } = useSelector((state) => state.session);

  // Initialize authentication
  useEffect(() => {
    dispatch(getMe());
  }, [dispatch]);

  // Initialize socket connection when authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      console.log('Initializing socket connection for user:', user.id);
      const socket = initSocket();
      
      // Clean up socket on unmount
      return () => {
        disconnectSocket();
      };
    }
  }, [isAuthenticated, user]);

  // Authenticate socket when user and session are available
  useEffect(() => {
    if (isAuthenticated && user && currentSession) {
      console.log('Authenticating socket with session:', currentSession.id);
      authenticateSocket(user.id, currentSession.id);
    }
  }, [isAuthenticated, user, currentSession]);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Router>
      <div className="App">
        {/* Call UI components */}
        {incomingCall && <div>Incoming call...</div>}
        {ongoingCall && <div>Ongoing call...</div>}

        <Routes>
          {/* Public routes */}
          <Route 
            path="/login" 
            element={isAuthenticated ? <Navigate to="/" /> : <Login />} 
          />
          <Route 
            path="/register" 
            element={isAuthenticated ? <Navigate to="/" /> : <Register />} 
          />
          
          {/* Protected routes */}
          <Route 
            path="/" 
            element={
              isAuthenticated ? <Home /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/chat/:sessionId" 
            element={
              isAuthenticated ? <Chat /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/scan" 
            element={
              isAuthenticated ? <QrScanner /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/profile" 
            element={
              isAuthenticated ? <Profile /> : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/debug/:sessionId" 
            element={
              isAuthenticated ? <MessageDebug /> : <Navigate to="/login" />
            } 
          />
          
          <Route 
            path="/test-join" 
            element={
              isAuthenticated ? <TestJoin /> : <Navigate to="/login" />
            } 
          />
          
          {/* 404 route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <ToastContainer position="top-right" autoClose={3000} />
    </Router>
  );
}

export default App;
