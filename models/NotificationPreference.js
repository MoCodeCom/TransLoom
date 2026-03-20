'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const NotificationPreference = sequelize.define('NotificationPreference', {
  id: {
    type:         DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey:   true,
  },

  user_id: { type: DataTypes.CHAR(36), allowNull: false, unique: true },

  // ── Master switches ───────────────────────────────────────────────────────
  push_enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true,
    comment: 'Master on/off — if false nothing is sent' },

  // ── Per-event-type toggles ────────────────────────────────────────────────
  document_ready:     { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  analysis_failed:    { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  deadline_reminders: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },

  // ── Deadline reminder timing ──────────────────────────────────────────────
  reminder_days_before: {
    type:         DataTypes.TINYINT.UNSIGNED,
    allowNull:    false,
    defaultValue: 3,
    comment: 'How many days before the deadline to send the reminder',
  },

  // ── Quiet hours ───────────────────────────────────────────────────────────
  quiet_hours_enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  quiet_hours_start:   { type: DataTypes.TIME,    allowNull: true,  defaultValue: '22:00:00' },
  quiet_hours_end:     { type: DataTypes.TIME,    allowNull: true,  defaultValue: '08:00:00' },

}, {
  tableName:   'notification_preferences',
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
  ],
});

module.exports = { NotificationPreference };
