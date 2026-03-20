'use strict';

const { sendError } = require('../utils/response.utils');

/**
 * Middleware: allow only users with role === 'admin'.
 * Must be used after verifyToken.
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return sendError(res, 403, 'Forbidden – admin access required');
  }
  next();
};

module.exports = { requireAdmin };
