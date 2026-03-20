'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/environment');

// Refresh tokens live for 30 days and use the same secret with a suffix
const REFRESH_EXPIRES_IN = '30d';

/**
 * Sign a short-lived access token.
 * @param {object} payload
 * @param {string} [expiresIn]
 * @returns {string}
 */
const signToken = (payload, expiresIn = env.jwt.expiresIn) => {
  return jwt.sign(payload, env.jwt.secret, { expiresIn });
};

/**
 * Sign a long-lived refresh token (30 days).
 * @param {object} payload
 * @returns {string}
 */
const signRefreshToken = (payload) => {
  return jwt.sign(payload, env.jwt.secret + '_refresh', { expiresIn: REFRESH_EXPIRES_IN });
};

/**
 * Verify an access token.
 * @param {string} token
 * @returns {object} decoded payload
 */
const verifyToken = (token) => {
  return jwt.verify(token, env.jwt.secret);
};

/**
 * Verify a refresh token.
 * @param {string} token
 * @returns {object} decoded payload
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, env.jwt.secret + '_refresh');
};

/**
 * Decode without verification (for inspecting expired tokens).
 * @param {string} token
 * @returns {object|null}
 */
const decodeToken = (token) => {
  return jwt.decode(token);
};

module.exports = { signToken, signRefreshToken, verifyToken, verifyRefreshToken, decodeToken };
