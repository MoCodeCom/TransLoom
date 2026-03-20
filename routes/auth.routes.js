'use strict';

const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// POST /auth/register
router.post('/register', authController.register);

// POST /auth/login
router.post('/login', authController.login);

// POST /auth/send-otp
router.post('/send-otp', authController.sendOtp);

// POST /auth/verify-otp
router.post('/verify-otp', authController.verifyOtp);

// POST /auth/refresh-token
router.post('/refresh-token', authController.refreshToken);

// POST /auth/logout  (protected)
router.post('/logout', verifyToken, authController.logout);

// POST /auth/forgot-password
router.post('/forgot-password', authController.forgotPassword);

// POST /auth/reset-password
router.post('/reset-password', authController.resetPassword);

// POST /auth/change-password  (protected — requires Bearer token)
router.post('/change-password', verifyToken, authController.changePassword);

module.exports = router;
