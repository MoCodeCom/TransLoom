'use strict';

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { sendError } = require('../utils/response.utils');

/**
 * General API rate limiter: 100 requests per 15 minutes per IP.
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req),
  handler: (_req, res) => sendError(res, 429, 'Too many requests, please try again later.'),
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Strict limiter for auth endpoints: 10 requests per 15 minutes per IP.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  handler: (_req, res) => sendError(res, 429, 'Too many authentication attempts.'),
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { apiLimiter, authLimiter };
