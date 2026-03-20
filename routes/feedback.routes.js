'use strict';

const router           = require('express').Router();
const fbCtrl           = require('../controllers/feedback.controller');
const { verifyToken }  = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');

router.use(verifyToken);

// POST /feedback/rating   → submit or update star rating
router.post('/rating',      fbCtrl.submitRating);

// GET  /feedback/rating   → get own rating
router.get('/rating',       fbCtrl.getRating);

// POST /feedback          → submit written feedback
router.post('/',            fbCtrl.submitFeedback);

// ── Admin endpoints ────────────────────────────────────────────────────────
// GET /feedback           → list all written feedback
router.get('/',            requireAdmin, fbCtrl.listFeedback);

// GET /feedback/ratings   → all ratings + average
router.get('/ratings',     requireAdmin, fbCtrl.listRatings);

module.exports = router;
