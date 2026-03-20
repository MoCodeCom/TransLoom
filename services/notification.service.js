'use strict';

const { Expo }                   = require('expo-server-sdk');
const { User }                   = require('../models/User');
const { PushToken }              = require('../models/PushToken');
const { Notification }           = require('../models/Notification');
const { NotificationPreference } = require('../models/NotificationPreference');
const { AnalysisKeyDate }        = require('../models/AnalysisKeyDate');
const { Analysis }               = require('../models/Analysis');
const { Op }                     = require('sequelize');

const expo = new Expo({ accessToken: process.env.EXPO_ACCESS_TOKEN });

// ─────────────────────────────────────────────────────────────────────────────
// PUSH  (device notifications via Expo)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Send a push notification to a single user via their stored expo_push_token.
 * @param {string} userId
 * @param {string} title
 * @param {string} body
 * @param {object} [data]
 */
const sendToUser = async (userId, title, body, data = {}) => {
  const user = await User.findByPk(userId, { attributes: ['expo_push_token'] });
  if (!user?.expo_push_token) return;
  await sendRaw([user.expo_push_token], title, body, data);
};

/**
 * Send push notifications to an array of raw Expo push tokens.
 * @param {string[]} tokens
 * @param {string} title
 * @param {string} body
 * @param {object} [data]
 */
const sendRaw = async (tokens, title, body, data = {}) => {
  const validTokens = tokens.filter((t) => Expo.isExpoPushToken(t));
  if (!validTokens.length) return;

  const messages  = validTokens.map((to) => ({ to, sound: 'default', title, body, data }));
  const chunks    = expo.chunkPushNotifications(messages);

  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      ticketChunk.forEach((ticket) => {
        if (ticket.status === 'error') {
          console.error('[PUSH]', ticket.message, ticket.details);
        }
      });
    } catch (err) {
      console.error('[PUSH ERROR]', err.message);
    }
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DATABASE NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Insert a Notification row for the given user, respecting their preferences.
 * Also attempts a push notification via any active PushToken records.
 *
 * @param {string} userId
 * @param {{ title:string, body:string, type?:string, data?:object }} payload
 * @returns {Promise<Notification|null>}
 */
const createNotification = async (userId, { title, body, type = 'system', data = null }) => {
  try {
    // ── Check user preferences ────────────────────────────────────────────
    try {
      const prefs = await NotificationPreference.findOne({ where: { user_id: userId } });
      if (prefs) {
        if (!prefs.push_enabled)                                       return null;
        if (type === 'document_ready'    && !prefs.document_ready)     return null;
        if (type === 'analysis_failed'   && !prefs.analysis_failed)    return null;
        if (type === 'deadline_reminder' && !prefs.deadline_reminders) return null;
      }
    } catch (_) { /* non-critical */ }

    // ── Save to inbox DB ──────────────────────────────────────────────────
    const notif = await Notification.create({
      user_id: userId,
      title,
      body,
      type,
      data,
      is_read: false,
      sent_at: new Date(),
    });

    // ── Auto-prune: keep only the 250 most recent notifications per user ──
    // Runs after every insert so the inbox never bloats.
    try {
      const INBOX_CAP = 250;
      const total = await Notification.count({ where: { user_id: userId } });
      if (total > INBOX_CAP) {
        // Find the oldest (total - 250) rows and delete them
        const overflow = await Notification.findAll({
          where:      { user_id: userId },
          order:      [['created_at', 'ASC']],   // oldest first
          limit:      total - INBOX_CAP,
          attributes: ['id'],
        });
        const oldIds = overflow.map((n) => n.id);
        if (oldIds.length) {
          await Notification.destroy({ where: { id: oldIds } });
          console.log(`[NOTIFICATION] Pruned ${oldIds.length} old notification(s) for user ${userId}`);
        }
      }
    } catch (pruneErr) {
      // Pruning is non-critical — log but never block the caller
      console.error('[NOTIFICATION] Prune failed:', pruneErr.message);
    }

    // ── Fire Expo push to all active device tokens ────────────────────────
    try {
      const pushTokens = await PushToken.findAll({
        where:      { user_id: userId, is_active: true },
        attributes: ['token'],
      });
      const tokens = pushTokens.map((t) => t.token);
      if (tokens.length) {
        sendRaw(tokens, title, body, data ?? {}).catch(() => {});
      }
    } catch (_) { /* push is best-effort */ }

    return notif;
  } catch (err) {
    console.error('[NOTIFICATION] createNotification failed:', err.message);
    return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DEADLINE CHECKER
// ─────────────────────────────────────────────────────────────────────────────

// Month-name → 0-based index for English date strings (Claude always writes English)
const MONTHS = {
  january:0, february:1, march:2,     april:3,   may:4,      june:5,
  july:6,    august:7,   september:8, october:9, november:10, december:11,
};

/** Parse English date string → Date (or null). */
const parseEnglishDate = (value) => {
  if (!value) return null;
  try {
    const v = value.trim();

    // "31 January 2026"
    const m1 = v.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
    if (m1) {
      const month = MONTHS[m1[2].toLowerCase()];
      if (month !== undefined) return new Date(parseInt(m1[3]), month, parseInt(m1[1]));
    }

    // "January 2026"
    const m2 = v.match(/^([a-zA-Z]+)\s+(\d{4})$/);
    if (m2) {
      const month = MONTHS[m2[1].toLowerCase()];
      if (month !== undefined) return new Date(parseInt(m2[2]), month, 1);
    }

    // "dd/mm/yyyy"
    const m3 = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m3) return new Date(parseInt(m3[3]), parseInt(m3[2]) - 1, parseInt(m3[1]));

    // ISO / native fallback
    const d = new Date(v);
    return isNaN(d) ? null : d;
  } catch { return null; }
};

/**
 * Scan all AnalysisKeyDate rows whose value is today's date and create
 * deadline_reminder notifications.  Prevents duplicates if called multiple
 * times on the same day.
 *
 * @param {string|null} userId  Limit check to one user (from the frontend call).
 * @returns {Promise<number>}   Count of newly created notifications.
 */
const checkTodayDeadlines = async (userId = null) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const keyDates = await AnalysisKeyDate.findAll({
      include: [{
        model:      Analysis,
        as:         'analysis',
        attributes: ['user_id'],
        where:      userId ? { user_id: userId } : undefined,
        required:   true,
      }],
    });

    let count = 0;

    for (const kd of keyDates) {
      const parsed = parseEnglishDate(kd.value);
      if (!parsed) continue;

      parsed.setHours(0, 0, 0, 0);
      if (parsed.getTime() !== today.getTime()) continue;

      const uid = kd.analysis?.user_id;
      if (!uid) continue;

      // ── Prevent duplicate reminders on repeated app opens today ──────────
      const alreadySent = await Notification.count({
        where: {
          user_id:    uid,
          type:       'deadline_reminder',
          title:      `📅 Deadline Today: ${kd.label}`,
          created_at: { [Op.gte]: today },
        },
      });
      if (alreadySent > 0) continue;

      const notif = await createNotification(uid, {
        title: `📅 Deadline Today: ${kd.label}`,
        body:  `You have an important date today: "${kd.label}" — ${kd.value}. Please take action if needed.`,
        type:  'deadline_reminder',
        data:  { label: kd.label, value: kd.value },
      });

      if (notif) count++;
    }

    return count;
  } catch (err) {
    console.error('[DEADLINE CHECK] Error:', err.message);
    return 0;
  }
};

module.exports = { sendToUser, sendRaw, createNotification, checkTodayDeadlines };
