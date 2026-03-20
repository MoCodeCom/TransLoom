'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PushToken = sequelize.define('PushToken', {
  id: {
    type:         DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey:   true,
  },

  user_id: { type: DataTypes.CHAR(36),     allowNull: false },
  token:   { type: DataTypes.STRING(512),  allowNull: false, comment: 'Expo Push Token / FCM / APNs token' },

  platform: {
    type:         DataTypes.ENUM('ios', 'android', 'web'),
    allowNull:    false,
    defaultValue: 'android',
  },

  device_name: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
  is_active:   { type: DataTypes.BOOLEAN,     allowNull: false, defaultValue: true },

}, {
  tableName:  'push_tokens',
  underscored: true,
  indexes: [
    { unique: true, fields: ['user_id', 'token'] },
    { fields: ['user_id'] },
    { fields: ['token'] },
  ],
});

module.exports = { PushToken };
