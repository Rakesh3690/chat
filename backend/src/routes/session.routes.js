const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/session.controller');
const auth = require('../middlewares/auth.middleware');

// Protected routes
router.post('/', auth, sessionController.createSession);
router.get('/', auth, sessionController.getUserSessions);
router.get('/:sessionId', auth, sessionController.getSession);
router.post('/:sessionId/join', auth, sessionController.joinSession);
router.put('/:sessionId/end', auth, sessionController.endSession);

// Status update
router.put('/:sessionId/status', auth, sessionController.updateSessionStatus);

// Receiver update endpoint for fixing sessions
router.put('/:sessionId/receiver', auth, sessionController.updateReceiverId);

// Debug endpoint to fix session issues
router.post('/:sessionId/debug-update', auth, sessionController.debugUpdateSession);

module.exports = router;
