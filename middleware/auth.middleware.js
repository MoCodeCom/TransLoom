'use strict';

const { verifyToken } = require('../utils/jwt.utils');
const { sendError }   = require('../utils/response.utils');

/**
 * Middleware: verify Bearer JWT and attach decoded user to req.user.
 */
const verifyTokenMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 401, 'No token provided');
  }

  const token = authHeader.split(' ')[1];
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Token expired');
    }
    return sendError(res, 401, 'Invalid token');
  }
};

module.exports = { verifyToken: verifyTokenMiddleware };
