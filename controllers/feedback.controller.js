'use strict';

const { UserRating }   = require('../models/UserRating');
const { UserFeedback } = require('../models/UserFeedback');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ── Submit or update star rating ───────────────────────────────────────────
const submitRating = async (req, res, next) => {
  try {
    const stars = parseInt(req.body.stars, 10);
    if (!stars || stars < 1 || stars > 5) {
      return sendError(res, 400, 'stars must be an integer between 1 and 5');
    }

    // One rating per user — upsert on user_id unique constraint
    const [rating, created] = await UserRating.upsert(
      { user_id: req.user.id, stars },
      { returning: true }
    );

    return sendSuccess(
      res,
      created ? 201 : 200,
      created ? 'Rating submitted' : 'Rating updated',
      rating
    );
  } catch (err) { next(err); }
};

// ── Get the authenticated user's rating ───────────────────────────────────
const getRating = async (req, res, next) => {
  try {
    const rating = await UserRating.findOne({ where: { user_id: req.user.id } });
    return sendSuccess(res, 200, 'Rating retrieved', rating || null);
  } catch (err) { next(err); }
};

// ── Submit written feedback ────────────────────────────────────────────────
const submitFeedback = async (req, res, next) => {
  try {
    const { comment } = req.body;
    if (!comment || !comment.trim()) return sendError(res, 400, 'comment is required');

    const feedback = await UserFeedback.create({
      user_id: req.user.id,
      comment: comment.trim(),
    });
    return sendSuccess(res, 201, 'Feedback submitted', feedback);
  } catch (err) { next(err); }
};

// ── Admin: list all written feedback ──────────────────────────────────────
const listFeedback = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const { rows: feedback, count } = await UserFeedback.findAndCountAll({
      order:  [['created_at', 'DESC']],
      limit:  parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    return sendSuccess(res, 200, 'Feedback retrieved', { feedback, total: count });
  } catch (err) { next(err); }
};

// ── Admin: list all ratings with average ──────────────────────────────────
const listRatings = async (req, res, next) => {
  try {
    const ratings = await UserRating.findAll({ order: [['created_at', 'DESC']] });
    const avg = ratings.length
      ? (ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(2)
      : null;

    return sendSuccess(res, 200, 'Ratings retrieved', {
      ratings,
      average: avg ? parseFloat(avg) : null,
      total:   ratings.length,
    });
  } catch (err) { next(err); }
};

module.exports = { submitRating, getRating, submitFeedback, listFeedback, listRatings };
