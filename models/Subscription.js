'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Renamed conceptually to user_subscriptions table — matches updated DB schema
const Subscription = sequelize.define('Subscription', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  user_id: { type: DataTypes.CHAR(36), allowNull: false, unique: true, comment: 'One active subscription per user' },
  plan_id: { type: DataTypes.CHAR(36), allowNull: false, comment: 'FK → plans.id' },

  status: {
    type: DataTypes.ENUM('active', 'cancelled', 'expired', 'trial'),
    allowNull: false,
    defaultValue: 'active',
  },

  // ── Usage tracking ───────────────────────────────────────────────────────────
  docs_used_this_month: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 0 },
  monthly_reset_date:   { type: DataTypes.DATEONLY, allowNull: true, defaultValue: null, comment: 'Day of month usage counter resets' },

  // ── Stripe integration ───────────────────────────────────────────────────────
  stripe_customer_id:     { type: DataTypes.STRING(100), allowNull: true, defaultValue: null },
  stripe_subscription_id: { type: DataTypes.STRING(100), allowNull: true, defaultValue: null },
  cancel_at_period_end:   { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

  // ── Period ───────────────────────────────────────────────────────────────────
  started_at:    { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  expires_at:    { type: DataTypes.DATE, allowNull: true,  defaultValue: null },
  cancelled_at:  { type: DataTypes.DATE, allowNull: true,  defaultValue: null },

}, {
  tableName: 'user_subscriptions',
  underscored: true,
  indexes: [
    { fields: ['plan_id'] },
    { fields: ['status'] },
  ],
});

module.exports = { Subscription };
