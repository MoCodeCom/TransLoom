'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BillingHistory = sequelize.define('BillingHistory', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  user_id:         { type: DataTypes.CHAR(36),     allowNull: false },
  subscription_id: { type: DataTypes.CHAR(36),     allowNull: true, defaultValue: null },
  invoice_id:      { type: DataTypes.STRING(50),   allowNull: false, unique: true, comment: 'e.g. INV-2026-003' },
  plan_label:      { type: DataTypes.STRING(100),  allowNull: false, comment: 'Snapshot of plan name at payment time' },
  amount:          { type: DataTypes.DECIMAL(8, 2), allowNull: false },
  currency:        { type: DataTypes.STRING(5),    allowNull: false, defaultValue: 'GBP' },
  status: {
    type: DataTypes.ENUM('paid', 'pending', 'refunded', 'failed'),
    allowNull: false,
    defaultValue: 'pending',
  },
  paid_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },

}, {
  tableName: 'billing_history',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['subscription_id'] },
    { fields: ['status'] },
    { fields: ['created_at'] },
  ],
});

module.exports = { BillingHistory };
