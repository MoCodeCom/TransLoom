'use strict';

const router           = require('express').Router();
const planCtrl         = require('../controllers/plan.controller');
const { verifyToken }  = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');

// GET /plans         → public – no auth required
router.get('/',         planCtrl.list);

// GET /plans/:key    → public – get plan by plan_key
router.get('/:key',     planCtrl.getByKey);

// POST /plans        → admin only
router.post('/',        verifyToken, requireAdmin, planCtrl.create);

// PUT  /plans/:id    → admin only
router.put('/:id',      verifyToken, requireAdmin, planCtrl.update);

module.exports = router;
