'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserFeedback = sequelize.define('UserFeedback', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  user_id: { type: DataTypes.CHAR(36), allowNull: false },
  comment: { type: DataTypes.TEXT,     allowNull: false },

}, {
  tableName: 'user_feedback',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['created_at'] },
  ],
});

module.exports = { UserFeedback };
