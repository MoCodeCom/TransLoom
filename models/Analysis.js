'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Analysis = sequelize.define('Analysis', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  document_id: { type: DataTypes.CHAR(36), allowNull: false, unique: true, comment: '1-to-1 with documents' },
  user_id:     { type: DataTypes.CHAR(36), allowNull: false, comment: 'Denormalised for faster queries' },

  // ── Processing state ─────────────────────────────────────────────────────────
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'done', 'failed'),
    allowNull: false,
    defaultValue: 'pending',
  },

  // ── Claude AI structured output ──────────────────────────────────────────────
  ai_summary: { type: DataTypes.TEXT('long'), allowNull: true, defaultValue: null, comment: 'Full translated prose summary from Claude' },
  insight:    { type: DataTypes.TEXT('long'), allowNull: true, defaultValue: null, comment: 'Expert AI insight / advice' },

  // ── Contact info (extracted by AI) ───────────────────────────────────────────
  contact_name:    { type: DataTypes.STRING(255), allowNull: true, defaultValue: null, comment: 'e.g. HMRC Self Assessment' },
  contact_phone:   { type: DataTypes.STRING(50),  allowNull: true, defaultValue: null },
  contact_website: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },

  // ── AI usage tracking ────────────────────────────────────────────────────────
  input_tokens:  { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
  output_tokens: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
  model_used:    { type: DataTypes.STRING(80),       allowNull: true, defaultValue: null },

  // ── Error tracking ───────────────────────────────────────────────────────────
  error_message: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },

}, {
  tableName: 'analyses',
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['status'] },
    { fields: ['created_at'] },
  ],
});

module.exports = { Analysis };
