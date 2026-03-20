'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RefreshToken = sequelize.define('RefreshToken', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  user_id:    { type: DataTypes.CHAR(36), allowNull: false },
  token:      { type: DataTypes.TEXT,     allowNull: false, comment: 'JWT or hashed token value' },
  expires_at: { type: DataTypes.DATE,     allowNull: false },
  revoked_at: { type: DataTypes.DATE,     allowNull: true, defaultValue: null, comment: 'Set on logout' },

}, {
  tableName: 'refresh_tokens',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['expires_at'] },
    { fields: ['revoked_at'] },
  ],
});

module.exports = { RefreshToken };
