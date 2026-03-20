'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Notification = sequelize.define('Notification', {
  id: {
    type:         DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey:   true,
  },

  user_id: { type: DataTypes.CHAR(36),     allowNull: false },
  title:   { type: DataTypes.STRING(255),  allowNull: false },
  body:    { type: DataTypes.TEXT,         allowNull: false },

  type: {
    type: DataTypes.ENUM(
      'document_ready',    // AI analysis completed successfully
      'deadline_reminder', // calendar event is approaching
      'analysis_failed',   // document processing failed
      'system'             // general app message
    ),
    allowNull:    false,
    defaultValue: 'system',
  },

  // Extra payload — e.g. { document_id, analysis_id } used for deep-linking
  data: { type: DataTypes.JSON, allowNull: true, defaultValue: null },

  is_read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  sent_at: { type: DataTypes.DATE,    allowNull: true,  defaultValue: null, comment: 'NULL = not yet sent' },

}, {
  tableName:   'notifications',
  underscored: true,
  updatedAt:   false,      // notifications are never edited
  indexes: [
    { fields: ['user_id'] },
    { fields: ['type'] },
    { fields: ['user_id', 'is_read'] },
    { fields: ['created_at'] },
  ],
});

module.exports = { Notification };
