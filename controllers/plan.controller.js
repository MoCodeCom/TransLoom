'use strict';

const { Plan } = require('../models/Plan');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ── List all active plans (public) ────────────────────────────────────────
const list = async (req, res, next) => {
  try {
    const plans = await Plan.findAll({
      where: { is_active: true },
      order: [['price', 'ASC']],
    });
    return sendSuccess(res, 200, 'Plans retrieved', plans);
  } catch (err) { next(err); }
};

// ── Get a single plan by plan_key ─────────────────────────────────────────
const getByKey = async (req, res, next) => {
  try {
    const plan = await Plan.findOne({
      where: { plan_key: req.params.key, is_active: true },
    });
    if (!plan) return sendError(res, 404, 'Plan not found');
    return sendSuccess(res, 200, 'Plan retrieved', plan);
  } catch (err) { next(err); }
};

// ── Admin: create a new plan ──────────────────────────────────────────────
const create = async (req, res, next) => {
  try {
    const { plan_key, label, price, docs_per_month, features } = req.body;
    if (!plan_key || !label || price === undefined) {
      return sendError(res, 400, 'plan_key, label, and price are required');
    }
    const plan = await Plan.create({ plan_key, label, price, docs_per_month, features });
    return sendSuccess(res, 201, 'Plan created', plan);
  } catch (err) { next(err); }
};

// ── Admin: update an existing plan ────────────────────────────────────────
const update = async (req, res, next) => {
  try {
    const plan = await Plan.findByPk(req.params.id);
    if (!plan) return sendError(res, 404, 'Plan not found');

    const { label, price, docs_per_month, features, is_active } = req.body;
    await plan.update({ label, price, docs_per_month, features, is_active });
    return sendSuccess(res, 200, 'Plan updated', plan);
  } catch (err) { next(err); }
};

module.exports = { list, getByKey, create, update };
