const express = require('express');
const router = express.Router();
const reactionController = require('../controllers/reaction.controller');
const auth = require('../middlewares/auth.middleware');

// Add a reaction to a message
router.post('/:messageId', auth, reactionController.addReaction);

// Remove a reaction from a message
router.delete('/:messageId/:emoji', auth, reactionController.removeReaction);

// Get all reactions for a message
router.get('/:messageId', auth, reactionController.getReactions);

module.exports = router;
