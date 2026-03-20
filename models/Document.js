'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Document = sequelize.define('Document', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  user_id: { type: DataTypes.CHAR(36), allowNull: false },

  // ── File metadata ────────────────────────────────────────────────────────────
  original_name: { type: DataTypes.STRING(255), allowNull: false,  comment: 'Filename as uploaded' },
  file_path:     { type: DataTypes.TEXT,        allowNull: false,  comment: 'DO Spaces storage key / cloud path' },
  file_size:     { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null, comment: 'Size in bytes' },
  mime_type:     { type: DataTypes.STRING(100), allowNull: false,  comment: 'application/pdf | image/jpeg | image/png' },
  image_uri:     { type: DataTypes.TEXT,        allowNull: true,   defaultValue: null, comment: 'URI for displaying the original scan in-app' },

  // ── Processing state ─────────────────────────────────────────────────────────
  status: {
    type: DataTypes.ENUM('pending', 'processing', 'done', 'failed'),
    allowNull: false,
    defaultValue: 'pending',
  },
  document_type: {
    type: DataTypes.ENUM('HMRC', 'Council Tax', 'NHS', 'DWP', 'Universal Credit', 'Legal', 'Utilities', 'Other'),
    allowNull: false,
    defaultValue: 'Other',
    comment: 'Classified by AI during analysis',
  },

  // ── Language ─────────────────────────────────────────────────────────────────
  source_language: { type: DataTypes.STRING(10), allowNull: true, defaultValue: null, comment: 'ISO code — auto-detected by AI' },
  target_language: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'en' },

  // ── Extracted content ────────────────────────────────────────────────────────
  extracted_text:  { type: DataTypes.TEXT('long'), allowNull: true, defaultValue: null, comment: 'Raw OCR / vision output' },
  translated_text: { type: DataTypes.TEXT('long'), allowNull: true, defaultValue: null, comment: 'AI translated full text' },

}, {
  tableName: 'documents',
  underscored: true,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['status'] },
    { fields: ['document_type'] },
    { fields: ['created_at'] },
  ],
});

module.exports = { Document };
