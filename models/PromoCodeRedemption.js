'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PromoCodeRedemption = sequelize.define('PromoCodeRedemption', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  promo_code_id: { type: DataTypes.CHAR(36), allowNull: false },
  user_id:       { type: DataTypes.CHAR(36), allowNull: false },
  redeemed_at:   { type: DataTypes.DATE,     allowNull: false, defaultValue: DataTypes.NOW },

}, {
  tableName: 'promo_code_redemptions',
  underscored: true,
  createdAt: 'redeemed_at',
  updatedAt: false,
  indexes: [
    { unique: true, fields: ['user_id', 'promo_code_id'], name: 'uq_pcr_user_code' },
    { fields: ['promo_code_id'] },
    { fields: ['user_id'] },
  ],
});

module.exports = { PromoCodeRedemption };
