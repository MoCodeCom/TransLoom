'use strict';

const { User }         = require('../models/User');
const { Document }     = require('../models/Document');
const { Analysis }     = require('../models/Analysis');
const { Subscription } = require('../models/Subscription');
const { Plan }         = require('../models/Plan');
const { PromoCode }    = require('../models/PromoCode');
const { UsageLog }     = require('../models/UsageLog');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ── List all users ─────────────────────────────────────────────────────────
const listUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const { rows: users, count } = await User.findAndCountAll({
      attributes: { exclude: ['password_hash'] },
      order:  [['created_at', 'DESC']],
      limit:  parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    return sendSuccess(res, 200, 'Users retrieved', { users, total: count });
  } catch (err) { next(err); }
};

// ── Get single user ────────────────────────────────────────────────────────
const getUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password_hash'] },
      include:    [{ model: Subscription, as: 'subscription', include: [{ model: Plan, as: 'plan' }] }],
    });
    if (!user) return sendError(res, 404, 'User not found');
    return sendSuccess(res, 200, 'User retrieved', user);
  } catch (err) { next(err); }
};

// ── Update user ────────────────────────────────────────────────────────────
const updateUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');

    const { firstname, lastname, role, is_verified, language } = req.body;
    const updates = {};
    if (firstname !== undefined) updates.firstname = firstname;
    if (lastname  !== undefined) updates.lastname  = lastname;
    if (firstname || lastname) {
      updates.name = `${firstname ?? user.firstname} ${lastname ?? user.lastname}`;
    }
    if (role        !== undefined) updates.role        = role;
    if (is_verified !== undefined) updates.is_verified = is_verified;
    if (language    !== undefined) updates.language    = language;

    await user.update(updates);
    return sendSuccess(res, 200, 'User updated');
  } catch (err) { next(err); }
};

// ── Delete user ────────────────────────────────────────────────────────────
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');
    await user.destroy();
    return sendSuccess(res, 200, 'User deleted');
  } catch (err) { next(err); }
};

// ── Platform stats ─────────────────────────────────────────────────────────
const getStats = async (req, res, next) => {
  try {
    const [totalUsers, totalDocuments, totalAnalyses, activeSubscriptions] = await Promise.all([
      User.count(),
      Document.count(),
      Analysis.count(),
      Subscription.count({ where: { status: 'active' } }),
    ]);

    return sendSuccess(res, 200, 'Platform stats', {
      total_users:          totalUsers,
      total_documents:      totalDocuments,
      total_analyses:       totalAnalyses,
      active_subscriptions: activeSubscriptions,
    });
  } catch (err) { next(err); }
};

// ── List all documents ─────────────────────────────────────────────────────
const listDocuments = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const { rows: documents, count } = await Document.findAndCountAll({
      order:  [['created_at', 'DESC']],
      limit:  parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    return sendSuccess(res, 200, 'Documents retrieved', { documents, total: count });
  } catch (err) { next(err); }
};

// ── List all analyses ──────────────────────────────────────────────────────
const listAnalyses = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const { rows: analyses, count } = await Analysis.findAndCountAll({
      order:  [['created_at', 'DESC']],
      limit:  parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    return sendSuccess(res, 200, 'Analyses retrieved', { analyses, total: count });
  } catch (err) { next(err); }
};

// ── List all plans ─────────────────────────────────────────────────────────
const listPlans = async (req, res, next) => {
  try {
    const plans = await Plan.findAll({ order: [['price', 'ASC']] });
    return sendSuccess(res, 200, 'Plans retrieved', plans);
  } catch (err) { next(err); }
};

// ── Create promo code ──────────────────────────────────────────────────────
const createPromoCode = async (req, res, next) => {
  try {
    const { code, plan_key, duration_months = 1, max_uses, expires_at } = req.body;
    if (!code || !plan_key) return sendError(res, 400, 'code and plan_key are required');

    const plan = await Plan.findOne({ where: { plan_key, is_active: true } });
    if (!plan) return sendError(res, 404, `Plan "${plan_key}" not found`);

    const promo = await PromoCode.create({
      code, plan_id: plan.id, duration_months,
      max_uses: max_uses || null,
      expires_at: expires_at || null,
    });

    return sendSuccess(res, 201, 'Promo code created', promo);
  } catch (err) { next(err); }
};

// ── List promo codes ───────────────────────────────────────────────────────
const listPromoCodes = async (req, res, next) => {
  try {
    const codes = await PromoCode.findAll({
      include: [{ model: Plan, as: 'plan' }],
      order:   [['created_at', 'DESC']],
    });
    return sendSuccess(res, 200, 'Promo codes retrieved', codes);
  } catch (err) { next(err); }
};

module.exports = {
  listUsers, getUser, updateUser, deleteUser,
  getStats, listDocuments, listAnalyses,
  listPlans, createPromoCode, listPromoCodes,
};
