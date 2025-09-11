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

module.exports = router;
