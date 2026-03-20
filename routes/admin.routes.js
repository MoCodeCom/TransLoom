'use strict';

const router          = require('express').Router();
const adminCtrl       = require('../controllers/admin.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');

router.use(verifyToken, requireAdmin);

// ── Users ──────────────────────────────────────────────────────────────────
router.get('/users',         adminCtrl.listUsers);
router.get('/users/:id',     adminCtrl.getUser);
router.put('/users/:id',     adminCtrl.updateUser);
router.delete('/users/:id',  adminCtrl.deleteUser);

// ── Platform stats ─────────────────────────────────────────────────────────
router.get('/stats',         adminCtrl.getStats);

// ── Documents & Analyses ───────────────────────────────────────────────────
router.get('/documents',     adminCtrl.listDocuments);
router.get('/analyses',      adminCtrl.listAnalyses);

// ── Plans ──────────────────────────────────────────────────────────────────
router.get('/plans',         adminCtrl.listPlans);

// ── Promo codes ────────────────────────────────────────────────────────────
router.get('/promo-codes',   adminCtrl.listPromoCodes);
router.post('/promo-codes',  adminCtrl.createPromoCode);

module.exports = router;
