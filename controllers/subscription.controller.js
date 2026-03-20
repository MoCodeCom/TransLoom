'use strict';

const { Op }                   = require('sequelize');
const stripeService            = require('../services/stripe.service');
const { Subscription }         = require('../models/Subscription');
const { Plan }                 = require('../models/Plan');
const { BillingHistory }       = require('../models/BillingHistory');
const { PromoCode }            = require('../models/PromoCode');
const { PromoCodeRedemption }  = require('../models/PromoCodeRedemption');
const { UsageLog }             = require('../models/UsageLog');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ── Subscribe: create Stripe checkout session ──────────────────────────────
const subscribe = async (req, res, next) => {
  try {
    const { plan_key, success_url, cancel_url } = req.body;
    if (!plan_key || !success_url || !cancel_url) {
      return sendError(res, 400, 'plan_key, success_url, and cancel_url are required');
    }

    const plan = await Plan.findOne({ where: { plan_key, is_active: true } });
    if (!plan) return sendError(res, 404, `Plan "${plan_key}" not found`);
    if (!plan.price || plan.price <= 0) {
      return sendError(res, 400, 'Cannot create a Stripe checkout for a free plan');
    }

    const session = await stripeService.createCheckoutSession(req.user.id, plan, success_url, cancel_url);
    return sendSuccess(res, 200, 'Checkout session created', { url: session.url });
  } catch (err) { next(err); }
};

// ── Cancel subscription ────────────────────────────────────────────────────
const cancel = async (req, res, next) => {
  try {
    const sub = await Subscription.findOne({
      where: { user_id: req.user.id, status: 'active' },
    });
    if (!sub?.stripe_subscription_id) {
      return sendError(res, 404, 'No active Stripe subscription found');
    }

    await stripeService.cancelSubscription(sub.stripe_subscription_id);
    await sub.update({ cancel_at_period_end: true });
    return sendSuccess(res, 200, 'Subscription will be cancelled at end of billing period');
  } catch (err) { next(err); }
};

// ── Get current subscription + plan details ────────────────────────────────
const getPlan = async (req, res, next) => {
  try {
    const sub = await Subscription.findOne({
      where:   { user_id: req.user.id },
      include: [{ model: Plan, as: 'plan' }],
      order:   [['created_at', 'DESC']],
    });

    if (!sub) {
      const freePlan = await Plan.findOne({ where: { plan_key: 'free', is_active: true } });
      return sendSuccess(res, 200, 'Subscription plan', { subscription: null, plan: freePlan });
    }

    return sendSuccess(res, 200, 'Subscription plan', { subscription: sub, plan: sub.plan });
  } catch (err) { next(err); }
};

// ── Billing portal ─────────────────────────────────────────────────────────
const billingPortal = async (req, res, next) => {
  try {
    const sub = await Subscription.findOne({
      where: { user_id: req.user.id, status: 'active' },
    });
    if (!sub?.stripe_customer_id) return sendError(res, 404, 'No Stripe customer found');

    const { return_url } = req.query;
    const session = await stripeService.createBillingPortalSession(sub.stripe_customer_id, return_url);
    return sendSuccess(res, 200, 'Billing portal URL', { url: session.url });
  } catch (err) { next(err); }
};

// ── Billing history ────────────────────────────────────────────────────────
const getBillingHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: payments, count } = await BillingHistory.findAndCountAll({
      where:  { user_id: req.user.id },
      order:  [['paid_at', 'DESC']],
      limit:  parseInt(limit),
      offset,
    });

    return sendSuccess(res, 200, 'Billing history', { payments, total: count });
  } catch (err) { next(err); }
};

// ── Redeem promo code ──────────────────────────────────────────────────────
const redeemPromo = async (req, res, next) => {
  try {
    const { code } = req.body;
    if (!code) return sendError(res, 400, 'code is required');

    const promo = await PromoCode.findOne({
      where: {
        code,
        is_active: true,
        [Op.or]: [{ expires_at: null }, { expires_at: { [Op.gt]: new Date() } }],
      },
      include: [{ model: Plan, as: 'plan' }],
    });
    if (!promo) return sendError(res, 404, 'Invalid or expired promo code');

    if (promo.max_uses !== null && promo.uses_count >= promo.max_uses) {
      return sendError(res, 410, 'Promo code has reached its usage limit');
    }

    const alreadyRedeemed = await PromoCodeRedemption.findOne({
      where: { promo_code_id: promo.id, user_id: req.user.id },
    });
    if (alreadyRedeemed) return sendError(res, 409, 'You have already redeemed this promo code');

    // Apply the subscription
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + (promo.duration_months || 1));

    await Subscription.upsert({
      user_id:    req.user.id,
      plan_id:    promo.plan_id,
      status:     'active',
      started_at: new Date(),
      expires_at: expiresAt,
    });

    await PromoCodeRedemption.create({ promo_code_id: promo.id, user_id: req.user.id });
    await promo.increment('uses_count');

    await UsageLog.create({
      user_id:    req.user.id,
      action:     'promo_redeem',
      metadata:   { code, plan_key: promo.plan?.plan_key },
      ip_address: req.ip,
    });

    return sendSuccess(res, 200, 'Promo code redeemed successfully', {
      plan:       promo.plan,
      expires_at: expiresAt,
    });
  } catch (err) { next(err); }
};

// ── Direct plan change (no Stripe — creates/updates subscription in DB) ────
// Used by the mobile app to switch plans without a payment flow.
const changePlan = async (req, res, next) => {
  try {
    const { plan_key } = req.body;
    if (!plan_key) return sendError(res, 400, 'plan_key is required');

    const plan = await Plan.findOne({ where: { plan_key, is_active: true } });
    if (!plan) return sendError(res, 404, `Plan "${plan_key}" not found`);

    // Create or update the user's subscription row.
    // user_id has a UNIQUE constraint so upsert acts as INSERT OR UPDATE.
    await Subscription.upsert({
      user_id:                req.user.id,
      plan_id:                plan.id,
      status:                 'active',
      docs_used_this_month:   0,
      monthly_reset_date:     null,
      stripe_customer_id:     null,
      stripe_subscription_id: null,
      cancel_at_period_end:   false,
      started_at:             new Date(),
      expires_at:             null,
      cancelled_at:           null,
    });

    // Re-fetch so the response includes the full updated row with plan details
    const sub = await Subscription.findOne({
      where:   { user_id: req.user.id },
      include: [{ model: Plan, as: 'plan' }],
    });

    await UsageLog.create({
      user_id:    req.user.id,
      action:     'plan_change',
      metadata:   { to: plan_key },
      ip_address: req.ip,
    });

    return sendSuccess(res, 200, 'Plan changed successfully', {
      subscription: sub,
      plan,
    });
  } catch (err) { next(err); }
};

// ── Stripe Webhook ─────────────────────────────────────────────────────────
const stripeWebhook = async (req, res, next) => {
  try {
    await stripeService.handleWebhook(req.body, req.headers['stripe-signature']);
    return res.json({ received: true });
  } catch (err) {
    console.error('[STRIPE WEBHOOK]', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
};

module.exports = {
  subscribe, cancel, getPlan,
  billingPortal, getBillingHistory,
  redeemPromo, stripeWebhook, changePlan,
};
