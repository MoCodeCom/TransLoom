'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UsageLog = sequelize.define('UsageLog', {
  id: {
    type:          DataTypes.BIGINT.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // Must match users.id type exactly (DataTypes.UUID = CHAR(36) in MySQL)
  user_id:    { type: DataTypes.UUID, allowNull: false },
  action: {
    type:      DataTypes.ENUM(
      'document_upload', 'analysis_request',
      'otp_send', 'login',
      'plan_change', 'promo_redeem'
    ),
    allowNull: false,
  },
  metadata:   { type: DataTypes.JSON,       allowNull: true, defaultValue: null, comment: 'Arbitrary event data' },
  ip_address: { type: DataTypes.STRING(45), allowNull: true, defaultValue: null },

}, {
  tableName:  'usage_logs',
  underscored: true,
  updatedAt:  false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['action'] },
    { fields: ['created_at'] },
  ],
});

module.exports = { UsageLog };
