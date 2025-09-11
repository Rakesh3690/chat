const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const auth = require('../middlewares/auth.middleware');

// Protected routes
router.post('/', auth, messageController.sendMessage);
router.get('/:sessionId', auth, messageController.getMessages);
router.delete('/:messageId', auth, messageController.deleteMessage);
router.post('/:messageId/reaction', auth, messageController.reactToMessage);

module.exports = router;
