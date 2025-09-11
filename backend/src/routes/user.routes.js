const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const auth = require('../middlewares/auth.middleware');

// Protected routes
router.get('/profile/:userId', auth, userController.getUserProfile);
router.put('/profile', auth, userController.updateProfile);
router.get('/search', auth, userController.searchUsers);
router.get('/contacts', auth, userController.getRecentContacts);

module.exports = router;
