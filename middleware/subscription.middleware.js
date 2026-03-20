'use strict';

const { Op }           = require('sequelize');
const { Subscription } = require('../models/Subscription');
const { Plan }         = require('../models/Plan');
const { sendError }    = require('../utils/response.utils');

/**
 * Middleware: verify the user has not exceeded their monthly document quota.
 *
 * - Joins the user's active Subscription with the Plan table to get docs_per_month.
 * - NULL docs_per_month = unlimited (e.g. community plan).
 * - Uses subscription.docs_used_this_month as the running counter.
 * - Resets the counter automatically when monthly_reset_date is reached.
 * - Attaches req.subscription and req.planKey for use by downstream controllers.
 */
const checkQuota = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // ── Fetch active subscription with plan details ────────────────────────
    const subscription = await Subscription.findOne({
      where:   { user_id: userId, status: 'active' },
      include: [{ model: Plan, as: 'plan' }],
      order:   [['created_at', 'DESC']],
    });

    // ── No subscription → fall back to free plan limits ───────────────────
    if (!subscription) {
      const freePlan = await Plan.findOne({ where: { plan_key: 'free', is_active: true } });
      const limit    = freePlan?.docs_per_month ?? 1;

      // Without a subscription record we count documents directly
      const { Document } = require('../models/Document');
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const count = await Document.count({
        where: { user_id: userId, created_at: { [Op.gte]: startOfMonth } },
      });

      if (count >= limit) {
        // Include error_code so the frontend can show a localised message
        // instead of displaying the English string from the server.
        return res.status(402).json({
          success:    false,
          message:    `Monthly document limit reached (${count}/${limit}). Please upgrade your plan.`,
          error_code: 'QUOTA_EXCEEDED',
          data:       { used: count, limit },
        });
      }

      req.subscription = null;
      req.planKey      = 'free';
      return next();
    }

    const plan  = subscription.plan;
    const limit = plan?.docs_per_month ?? null; // NULL = unlimited

    // ── Unlimited plan → skip quota check ────────────────────────────────
    if (limit === null) {
      req.subscription = subscription;
      req.planKey      = plan?.plan_key || 'unlimited';
      return next();
    }

    // ── Auto-reset counter if monthly_reset_date has passed ──────────────
    const today     = new Date();
    const resetDate = subscription.monthly_reset_date
      ? new Date(subscription.monthly_reset_date)
      : null;

    if (!resetDate || today >= resetDate) {
      const nextReset = new Date(today);
      nextReset.setMonth(nextReset.getMonth() + 1);
      nextReset.setDate(1);
      nextReset.setHours(0, 0, 0, 0);

      await subscription.update({ docs_used_this_month: 0, monthly_reset_date: nextReset });
    }

    // ── Enforce quota ─────────────────────────────────────────────────────
    if (subscription.docs_used_this_month >= limit) {
      return res.status(402).json({
        success:    false,
        message:    `Monthly document limit reached (${subscription.docs_used_this_month}/${limit}). Please upgrade your plan.`,
        error_code: 'QUOTA_EXCEEDED',
        data:       { used: subscription.docs_used_this_month, limit },
      });
    }

    req.subscription = subscription;
    req.planKey      = plan?.plan_key || 'unknown';
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { checkQuota };
