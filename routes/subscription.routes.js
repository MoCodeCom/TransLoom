'use strict';

const express  = require('express');
const router   = express.Router();
const subCtrl  = require('../controllers/subscription.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// ── Stripe webhook – raw body, no auth ────────────────────────────────────
router.post('/webhook', express.raw({ type: 'application/json' }), subCtrl.stripeWebhook);

router.use(verifyToken);

// POST /subscriptions/subscribe    → create Stripe checkout session
router.post('/subscribe',     subCtrl.subscribe);

// POST /subscriptions/change-plan  → directly switch plan (saves to DB, no Stripe)
router.post('/change-plan',   subCtrl.changePlan);

// POST /subscriptions/cancel       → cancel at period end
router.post('/cancel',        subCtrl.cancel);

// GET  /subscriptions/plan         → current subscription + plan details
router.get('/plan',           subCtrl.getPlan);

// GET  /subscriptions/billing      → paginated billing history
router.get('/billing',        subCtrl.getBillingHistory);

// POST /subscriptions/redeem-promo → apply a promo/gift code
router.post('/redeem-promo',  subCtrl.redeemPromo);

// GET  /subscriptions/portal       → Stripe billing portal redirect
router.get('/portal',         subCtrl.billingPortal);

module.exports = router;
