'use strict';

const bcrypt              = require('bcryptjs');
const { Op }              = require('sequelize');
const { User }            = require('../models/User');
const { Document }        = require('../models/Document');
const { Analysis }        = require('../models/Analysis');
const { AnalysisAction }  = require('../models/AnalysisAction');
const { AnalysisKeyDate } = require('../models/AnalysisKeyDate');
const { AnalysisKeyInfo } = require('../models/AnalysisKeyInfo');
const { Subscription }    = require('../models/Subscription');
const { BillingHistory }  = require('../models/BillingHistory');
const { Plan }            = require('../models/Plan');
const { PromoCodeRedemption } = require('../models/PromoCodeRedemption');
const { UserRating }      = require('../models/UserRating');
const { UserFeedback }    = require('../models/UserFeedback');
const { Notification }    = require('../models/Notification');
const { NotificationPreference } = require('../models/NotificationPreference');
const { PushToken }       = require('../models/PushToken');
const { OtpCode }         = require('../models/OtpCode');
const { RefreshToken }    = require('../models/RefreshToken');
const { UsageLog }        = require('../models/UsageLog');
const storageService      = require('../services/storage.service');
const { signToken, signRefreshToken } = require('../utils/jwt.utils');
const { sendSuccess, sendError }      = require('../utils/response.utils');
const twilioService       = require('../services/twilio.service');

// ── Helpers ────────────────────────────────────────────────────────────────

const sanitize = (user) => ({
  id:               user.id,
  firstname:        user.firstname,
  lastname:         user.lastname,
  name:             user.name,
  email:            user.email,
  phone:            user.phone,
  role:             user.role,
  is_verified:      user.is_verified,
  language:         user.language,
  expo_push_token:  user.expo_push_token,
  terms_accepted:   user.terms_accepted,
  privacy_accepted: user.privacy_accepted,
  marketing_consent: user.marketing_consent,
  created_at:       user.createdAt,
});

const createFreeSubscription = async (userId) => {
  const freePlan = await Plan.findOne({ where: { plan_key: 'free', is_active: true } });
  if (freePlan) {
    await Subscription.create({
      user_id:    userId,
      plan_id:    freePlan.id,
      status:     'active',
      started_at: new Date(),
    });
  }
};

const issueTokens = async (user, ip) => {
  const accessToken  = signToken({ id: user.id, role: user.role });
  const refreshToken = signRefreshToken({ id: user.id });

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await RefreshToken.create({ user_id: user.id, token: refreshToken, expires_at: expiresAt });
  await UsageLog.create({ user_id: user.id, action: 'login', ip_address: ip });

  return { accessToken, refreshToken };
};

// ── Register ───────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const {
      firstname, lastname, email, phone, password,
      language          = 'en',
      terms_accepted    = true,   // auto-accepted — user agrees by registering
      privacy_accepted  = true,   // auto-accepted — user agrees by registering
      marketing_consent = false,
    } = req.body;

    if (!firstname || !lastname || !email || !phone || !password) {
      return sendError(res, 400, 'firstname, lastname, email, phone and password are required');
    }

    const existing = await User.findOne({
      where: { [Op.or]: [{ email }, { phone }] },
    });
    if (existing) {
      return sendError(
        res, 409,
        existing.email === email ? 'Email already registered' : 'Phone already registered'
      );
    }

    const password_hash = await bcrypt.hash(password, 12);
    const user = await User.create({
      firstname, lastname,
      name: `${firstname} ${lastname}`,
      email, phone, password_hash, language,
      terms_accepted, privacy_accepted, marketing_consent,
    });

    await createFreeSubscription(user.id);

    const { accessToken, refreshToken } = await issueTokens(user, req.ip);
    return sendSuccess(res, 201, 'Registered successfully', {
      accessToken, refreshToken, user: sanitize(user),
    });
  } catch (err) { next(err); }
};

// ── Login ──────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return sendError(res, 400, 'email and password are required');

    const user = await User.findOne({ where: { email } });
    if (!user || !user.password_hash) return sendError(res, 401, 'Invalid credentials');

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return sendError(res, 401, 'Invalid credentials');

    const { accessToken, refreshToken } = await issueTokens(user, req.ip);
    return sendSuccess(res, 200, 'Login successful', {
      accessToken, refreshToken, user: sanitize(user),
    });
  } catch (err) { next(err); }
};

// ── Send OTP ───────────────────────────────────────────────────────────────
const sendOtp = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return sendError(res, 400, 'phone is required');
    await twilioService.sendOtp(phone);
    return sendSuccess(res, 200, 'OTP sent');
  } catch (err) { next(err); }
};

// ── Verify OTP ─────────────────────────────────────────────────────────────
const verifyOtp = async (req, res, next) => {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) return sendError(res, 400, 'phone and code are required');

    const result = await twilioService.verifyOtp(phone, code);
    if (result.status !== 'approved') return sendError(res, 400, 'Invalid or expired OTP');

    let user = await User.findOne({ where: { phone } });
    if (!user) {
      user = await User.create({
        firstname:        'New',
        lastname:         'User',
        name:             phone,
        email:            `${phone.replace(/\D/g, '')}@otp.transloom.app`,
        phone,
        terms_accepted:   true,
        privacy_accepted: true,
      });
      await createFreeSubscription(user.id);
    }

    await user.update({ is_verified: true });
    const { accessToken, refreshToken } = await issueTokens(user, req.ip);
    return sendSuccess(res, 200, 'Phone verified', {
      accessToken, refreshToken, user: sanitize(user),
    });
  } catch (err) { next(err); }
};

// ── Refresh Token ──────────────────────────────────────────────────────────
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return sendError(res, 400, 'refreshToken is required');

    const stored = await RefreshToken.findOne({
      where: { token, revoked_at: null, expires_at: { [Op.gt]: new Date() } },
    });
    if (!stored) return sendError(res, 401, 'Invalid or expired refresh token');

    const user = await User.findByPk(stored.user_id);
    if (!user) return sendError(res, 401, 'User not found');

    await stored.update({ revoked_at: new Date() });

    const newAccessToken  = signToken({ id: user.id, role: user.role });
    const newRefreshToken = signRefreshToken({ id: user.id });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await RefreshToken.create({ user_id: user.id, token: newRefreshToken, expires_at: expiresAt });

    return sendSuccess(res, 200, 'Token refreshed', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (err) { next(err); }
};

// ── Logout ─────────────────────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      await RefreshToken.update({ revoked_at: new Date() }, { where: { token } });
    }
    return sendSuccess(res, 200, 'Logged out');
  } catch (err) { next(err); }
};

// ── Forgot Password ────────────────────────────────────────────────────────
const forgotPassword = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return sendError(res, 400, 'phone is required');
    const user = await User.findOne({ where: { phone } });
    if (user) await twilioService.sendOtp(phone);
    return sendSuccess(res, 200, 'If the number is registered, an OTP was sent');
  } catch (err) { next(err); }
};

// ── Reset Password ─────────────────────────────────────────────────────────
const resetPassword = async (req, res, next) => {
  try {
    const { phone, code, newPassword } = req.body;
    if (!phone || !code || !newPassword) {
      return sendError(res, 400, 'phone, code and newPassword are required');
    }

    const result = await twilioService.verifyOtp(phone, code);
    if (result.status !== 'approved') return sendError(res, 400, 'Invalid or expired OTP');

    const user = await User.findOne({ where: { phone } });
    if (!user) return sendError(res, 404, 'User not found');

    const password_hash = await bcrypt.hash(newPassword, 12);
    await user.update({ password_hash });
    await RefreshToken.update(
      { revoked_at: new Date() },
      { where: { user_id: user.id, revoked_at: null } }
    );

    return sendSuccess(res, 200, 'Password reset successfully');
  } catch (err) { next(err); }
};

// ── Get Profile ────────────────────────────────────────────────────────────
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');
    if (user.id !== req.user.id && req.user.role !== 'admin') return sendError(res, 403, 'Forbidden');
    return sendSuccess(res, 200, 'User profile', sanitize(user));
  } catch (err) { next(err); }
};

// ── Update Profile ─────────────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');
    if (user.id !== req.user.id && req.user.role !== 'admin') return sendError(res, 403, 'Forbidden');

    const allowed = ['firstname', 'lastname', 'phone', 'language', 'expo_push_token', 'marketing_consent'];
    const updates = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    // If phone is changing, make sure it isn't already taken by another user
    if (updates.phone && updates.phone !== user.phone) {
      const taken = await User.findOne({ where: { phone: updates.phone } });
      if (taken) return sendError(res, 409, 'Phone number is already in use by another account');
    }

    if (updates.firstname || updates.lastname) {
      updates.name = `${updates.firstname ?? user.firstname} ${updates.lastname ?? user.lastname}`;
    }

    await user.update(updates);
    return sendSuccess(res, 200, 'Profile updated', sanitize(user));
  } catch (err) { next(err); }
};

// ── Change Password (authenticated) ────────────────────────────────────────
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return sendError(res, 400, 'currentPassword and newPassword are required');
    }
    if (newPassword.length < 8) {
      return sendError(res, 400, 'New password must be at least 8 characters');
    }

    const user = await User.findByPk(req.user.id);
    if (!user || !user.password_hash) {
      return sendError(res, 400, 'Password change is not available for this account type');
    }

    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) return sendError(res, 401, 'Current password is incorrect');

    const password_hash = await bcrypt.hash(newPassword, 12);
    await user.update({ password_hash });

    // Revoke all existing refresh tokens so other devices are forced to re-login
    await RefreshToken.update(
      { revoked_at: new Date() },
      { where: { user_id: user.id, revoked_at: null } }
    );

    return sendSuccess(res, 200, 'Password changed successfully');
  } catch (err) { next(err); }
};

// ── Delete Account (full cascade) ──────────────────────────────────────────
// Because all associations use `constraints: false`, DB-level CASCADE never
// fires.  We delete every related row manually in dependency order, then
// remove the physical document files from storage before destroying the user.
const deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');
    if (user.id !== req.user.id && req.user.role !== 'admin') return sendError(res, 403, 'Forbidden');

    const userId = user.id;

    // ── 1. Analysis sub-records (deepest children first) ─────────────────
    const analyses = await Analysis.findAll({
      where:      { user_id: userId },
      attributes: ['id'],
    });
    if (analyses.length) {
      const analysisIds = analyses.map((a) => a.id);
      await AnalysisAction.destroy ({ where: { analysis_id: analysisIds } });
      await AnalysisKeyDate.destroy({ where: { analysis_id: analysisIds } });
      await AnalysisKeyInfo.destroy({ where: { analysis_id: analysisIds } });
      await Analysis.destroy       ({ where: { id:          analysisIds } });
    }

    // ── 2. Document files (storage) + document records ───────────────────
    const documents = await Document.findAll({
      where:      { user_id: userId },
      attributes: ['id', 'file_path'],
    });
    for (const doc of documents) {
      await storageService.remove(doc.file_path).catch(() => {});  // best-effort
    }
    await Document.destroy({ where: { user_id: userId } });

    // ── 3. Billing & subscription ─────────────────────────────────────────
    await BillingHistory.destroy({ where: { user_id: userId } });
    await Subscription.destroy  ({ where: { user_id: userId } });

    // ── 4. Promo redemptions, ratings, feedback ───────────────────────────
    await PromoCodeRedemption.destroy({ where: { user_id: userId } });
    await UserRating.destroy         ({ where: { user_id: userId } });
    await UserFeedback.destroy       ({ where: { user_id: userId } });

    // ── 5. Notifications & preferences ───────────────────────────────────
    await Notification.destroy          ({ where: { user_id: userId } });
    await NotificationPreference.destroy({ where: { user_id: userId } });

    // ── 6. Tokens, logs ───────────────────────────────────────────────────
    await PushToken.destroy   ({ where: { user_id: userId } });
    await RefreshToken.destroy({ where: { user_id: userId } });
    await UsageLog.destroy    ({ where: { user_id: userId } });

    // ── 7. OTP codes — keyed by phone, not user_id ────────────────────────
    if (user.phone) {
      await OtpCode.destroy({ where: { phone: user.phone } });
    }

    // ── 8. Finally remove the user row itself ─────────────────────────────
    await user.destroy();

    return sendSuccess(res, 200, 'Account and all associated data permanently deleted');
  } catch (err) { next(err); }
};

module.exports = {
  register, login, sendOtp, verifyOtp,
  refreshToken, logout, forgotPassword, resetPassword,
  getProfile, updateProfile, deleteAccount, changePassword,
};
