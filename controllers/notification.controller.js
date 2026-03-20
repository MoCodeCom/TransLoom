'use strict';

const { PushToken }              = require('../models/PushToken');
const { Notification }           = require('../models/Notification');
const { NotificationPreference } = require('../models/NotificationPreference');
const notificationService        = require('../services/notification.service');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ─────────────────────────────────────────────────────────────────────────────
// PUSH TOKENS
// ─────────────────────────────────────────────────────────────────────────────

// POST /notifications/token
// Register or refresh the device's Expo push token.
// Body: { token, platform, device_name }
const registerToken = async (req, res, next) => {
  try {
    const { token, platform = 'android', device_name = null } = req.body;
    if (!token) return sendError(res, 400, 'token is required');

    // Upsert: if this (user, token) pair already exists just re-activate it.
    const [pushToken, created] = await PushToken.findOrCreate({
      where:    { user_id: req.user.id, token },
      defaults: { platform, device_name, is_active: true },
    });

    if (!created && !pushToken.is_active) {
      await pushToken.update({ is_active: true, platform, device_name });
    }

    return sendSuccess(res, created ? 201 : 200, 'Token registered', { id: pushToken.id });
  } catch (err) { next(err); }
};

// DELETE /notifications/token
// Deactivate the token when the user logs out (so they stop receiving pushes).
// Body: { token }
const deactivateToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return sendError(res, 400, 'token is required');

    await PushToken.update(
      { is_active: false },
      { where: { user_id: req.user.id, token } }
    );

    return sendSuccess(res, 200, 'Token deactivated');
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATIONS LIST
// ─────────────────────────────────────────────────────────────────────────────

// GET /notifications
// Returns the user's notification inbox (newest first, paginated).
const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, unread_only = false } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { user_id: req.user.id };
    if (unread_only === 'true' || unread_only === true) where.is_read = false;

    const { rows: notifications, count } = await Notification.findAndCountAll({
      where,
      order:  [['created_at', 'DESC']],
      limit:  parseInt(limit),
      offset,
    });

    // Count total unread — always returned so badge can be updated
    const unreadCount = await Notification.count({
      where: { user_id: req.user.id, is_read: false },
    });

    return sendSuccess(res, 200, 'Notifications retrieved', {
      notifications,
      total:        count,
      unread_count: unreadCount,
      page:         parseInt(page),
      limit:        parseInt(limit),
    });
  } catch (err) { next(err); }
};

// PATCH /notifications/:id/read
// Mark a single notification as read.
const markRead = async (req, res, next) => {
  try {
    const notif = await Notification.findByPk(req.params.id);
    if (!notif)                         return sendError(res, 404, 'Notification not found');
    if (notif.user_id !== req.user.id)  return sendError(res, 403, 'Forbidden');

    await notif.update({ is_read: true });
    return sendSuccess(res, 200, 'Marked as read');
  } catch (err) { next(err); }
};

// PATCH /notifications/read-all
// Mark ALL of the user's notifications as read.
const markAllRead = async (req, res, next) => {
  try {
    await Notification.update(
      { is_read: true },
      { where: { user_id: req.user.id, is_read: false } }
    );
    return sendSuccess(res, 200, 'All notifications marked as read');
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATION PREFERENCES
// ─────────────────────────────────────────────────────────────────────────────

// GET /notifications/preferences
// Returns the user's notification settings (creates defaults if missing).
const getPreferences = async (req, res, next) => {
  try {
    const [prefs] = await NotificationPreference.findOrCreate({
      where:    { user_id: req.user.id },
      defaults: { user_id: req.user.id },
    });
    return sendSuccess(res, 200, 'Preferences retrieved', prefs);
  } catch (err) { next(err); }
};

// PUT /notifications/preferences
// Update the user's notification settings.
// Body: any subset of the preference fields.
const updatePreferences = async (req, res, next) => {
  try {
    const ALLOWED = [
      'push_enabled',
      'document_ready',
      'analysis_failed',
      'deadline_reminders',
      'reminder_days_before',
      'quiet_hours_enabled',
      'quiet_hours_start',
      'quiet_hours_end',
    ];

    const updates = {};
    ALLOWED.forEach(key => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    if (Object.keys(updates).length === 0) {
      return sendError(res, 400, 'No valid preference fields provided');
    }

    const [prefs] = await NotificationPreference.findOrCreate({
      where:    { user_id: req.user.id },
      defaults: { user_id: req.user.id },
    });

    await prefs.update(updates);
    return sendSuccess(res, 200, 'Preferences updated', prefs);
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────────────────────────
// DEADLINE CHECK  (called by the app on startup)
// ─────────────────────────────────────────────────────────────────────────────

// POST /notifications/check-deadlines
// Checks today's key dates for this user and creates deadline_reminder
// notifications where needed.  Safe to call repeatedly — deduplication is
// handled inside notificationService.checkTodayDeadlines().
const checkDeadlines = async (req, res, next) => {
  try {
    const count = await notificationService.checkTodayDeadlines(req.user.id);
    return sendSuccess(res, 200, 'Deadline check complete', { notifications_created: count });
  } catch (err) { next(err); }
};

module.exports = {
  registerToken,
  deactivateToken,
  list,
  markRead,
  markAllRead,
  getPreferences,
  updatePreferences,
  checkDeadlines,
};
