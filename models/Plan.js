'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Plan = sequelize.define('Plan', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  plan_key:       { type: DataTypes.STRING(50),  allowNull: false, unique: true, comment: 'free|starter|basic|pro|family|community' },
  label:          { type: DataTypes.STRING(100), allowNull: false, comment: 'Display name' },
  price:          { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 0.00, comment: 'Monthly price in GBP' },
  docs_per_month: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true, defaultValue: null, comment: 'NULL = unlimited' },
  features:       { type: DataTypes.JSON, allowNull: true, defaultValue: null, comment: 'Array of feature strings' },
  is_active:      { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },

}, {
  tableName: 'plans',
  underscored: true,
  indexes: [
    { fields: ['is_active'] },
  ],
});

module.exports = { Plan };
