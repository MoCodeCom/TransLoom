'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const OtpCode = sequelize.define('OtpCode', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  phone:      { type: DataTypes.STRING(30), allowNull: false },
  type: {
    type: DataTypes.ENUM('registration', 'password_reset'),
    allowNull: false,
  },
  expires_at: { type: DataTypes.DATE,    allowNull: false },
  used:       { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

}, {
  tableName: 'otp_codes',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['phone'] },
    { fields: ['type'] },
    { fields: ['expires_at'] },
  ],
});

module.exports = { OtpCode };
