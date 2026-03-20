'use strict';

const Stripe           = require('stripe');
const env              = require('../config/environment');
const { Subscription } = require('../models/Subscription');
const { Plan }         = require('../models/Plan');
const { BillingHistory } = require('../models/BillingHistory');
const { User }         = require('../models/User');

const stripe = new Stripe(env.stripe.secretKey);

/**
 * Maps plan_key to Stripe Price ID from environment variables.
 * e.g. STRIPE_PRICE_STARTER, STRIPE_PRICE_BASIC, STRIPE_PRICE_PRO ...
 */
const getPriceId = (planKey) => {
  const key = `STRIPE_PRICE_${planKey.toUpperCase().replace(/-/g, '_')}`;
  const priceId = process.env[key];
  if (!priceId) throw new Error(`No Stripe Price ID configured for plan "${planKey}" (env var: ${key})`);
  return priceId;
};

/**
 * Create a Stripe Checkout session.
 * @param {string} userId
 * @param {object} plan  - Plan model instance with plan_key and id
 * @param {string} successUrl
 * @param {string} cancelUrl
 */
const createCheckoutSession = async (userId, plan, successUrl, cancelUrl) => {
  const priceId = getPriceId(plan.plan_key);
  const user    = await User.findByPk(userId);

  // Reuse existing Stripe customer if available
  let customerId;
  const sub = await Subscription.findOne({ where: { user_id: userId } });
  if (sub?.stripe_customer_id) {
    customerId = sub.stripe_customer_id;
  } else {
    const customer = await stripe.customers.create({
      email:    user.email,
      name:     user.name,
      metadata: { user_id: userId },
    });
    customerId = customer.id;
  }

  return stripe.checkout.sessions.create({
    customer:   customerId,
    mode:       'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url:  cancelUrl,
    metadata:   { user_id: userId, plan_id: plan.id, plan_key: plan.plan_key },
  });
};

/**
 * Cancel a Stripe subscription at period end.
 */
const cancelSubscription = async (stripeSubscriptionId) => {
  return stripe.subscriptions.update(stripeSubscriptionId, { cancel_at_period_end: true });
};

/**
 * Create a Stripe billing portal session.
 */
const createBillingPortalSession = async (customerId, returnUrl) => {
  return stripe.billingPortal.sessions.create({ customer: customerId, return_url: returnUrl });
};

/**
 * Handle incoming Stripe webhooks and keep the DB in sync.
 */
const handleWebhook = async (rawBody, signature) => {
  const event = stripe.webhooks.constructEvent(rawBody, signature, env.stripe.webhookSecret);

  switch (event.type) {

    // ── Checkout completed → activate subscription ─────────────────────
    case 'checkout.session.completed': {
      const session  = event.data.object;
      const { user_id, plan_id, plan_key } = session.metadata;
      const plan     = plan_id
        ? await Plan.findByPk(plan_id)
        : await Plan.findOne({ where: { plan_key } });

      if (plan) {
        await Subscription.upsert({
          user_id,
          plan_id:                plan.id,
          status:                 'active',
          stripe_customer_id:     session.customer,
          stripe_subscription_id: session.subscription,
          started_at:             new Date(),
          docs_used_this_month:   0,
        });
      }
      break;
    }

    // ── Subscription updated or cancelled ─────────────────────────────
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object;
      await Subscription.update(
        {
          status:                 sub.status === 'active' ? 'active' : 'cancelled',
          cancel_at_period_end:   sub.cancel_at_period_end,
          expires_at:             sub.current_period_end
            ? new Date(sub.current_period_end * 1000)
            : null,
        },
        { where: { stripe_subscription_id: sub.id } }
      );
      break;
    }

    // ── Invoice paid → record billing history ──────────────────────────
    case 'invoice.payment_succeeded': {
      const invoice = event.data.object;
      const dbSub   = await Subscription.findOne({
        where:   { stripe_subscription_id: invoice.subscription },
        include: [{ model: Plan, as: 'plan' }],
      });

      if (dbSub) {
        await BillingHistory.upsert({
          user_id:         dbSub.user_id,
          subscription_id: dbSub.id,
          invoice_id:      invoice.id,
          plan_label:      dbSub.plan?.label || 'Unknown Plan',
          amount:          invoice.amount_paid / 100,
          currency:        invoice.currency.toUpperCase(),
          status:          'paid',
          paid_at:         new Date(invoice.status_transitions.paid_at * 1000),
        });

        // Reset monthly quota on successful renewal
        await dbSub.update({ docs_used_this_month: 0 });
      }
      break;
    }

    // ── Invoice payment failed ─────────────────────────────────────────
    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      const dbSub   = await Subscription.findOne({
        where: { stripe_subscription_id: invoice.subscription },
      });

      if (dbSub) {
        await BillingHistory.upsert({
          user_id:         dbSub.user_id,
          subscription_id: dbSub.id,
          invoice_id:      invoice.id,
          plan_label:      'Payment Failed',
          amount:          invoice.amount_due / 100,
          currency:        invoice.currency.toUpperCase(),
          status:          'failed',
          paid_at:         new Date(),
        });
      }
      break;
    }

    default:
      console.log(`[STRIPE] Unhandled event: ${event.type}`);
  }
};

module.exports = {
  createCheckoutSession,
  cancelSubscription,
  createBillingPortalSession,
  handleWebhook,
};
