'use strict';

const router                 = require('express').Router();
const notificationController = require('../controllers/notification.controller');
const { verifyToken }        = require('../middleware/auth.middleware');

// All notification routes require a valid JWT
router.use(verifyToken);

// ─────────────────────────────────────────────────────────────────────────────
// PUSH TOKENS
// ─────────────────────────────────────────────────────────────────────────────

// POST   /notifications/token   → register / refresh Expo push token
router.post('/token',   notificationController.registerToken);

// DELETE /notifications/token   → deactivate token on logout
router.delete('/token', notificationController.deactivateToken);

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATION INBOX
// ─────────────────────────────────────────────────────────────────────────────

// GET    /notifications           → paginated inbox (?page&limit&unread_only)
router.get('/', notificationController.list);

// POST   /notifications/check-deadlines → check today's key dates & create reminders
router.post('/check-deadlines', notificationController.checkDeadlines);

// PATCH  /notifications/read-all  → mark all as read  (must be before /:id)
router.patch('/read-all', notificationController.markAllRead);

// PATCH  /notifications/:id/read  → mark one as read
router.patch('/:id/read', notificationController.markRead);

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATION PREFERENCES
// ─────────────────────────────────────────────────────────────────────────────

// GET  /notifications/preferences  → fetch user settings
router.get('/preferences', notificationController.getPreferences);

// PUT  /notifications/preferences  → update user settings
router.put('/preferences', notificationController.updatePreferences);

module.exports = router;
