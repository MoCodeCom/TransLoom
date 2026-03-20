'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserRating = sequelize.define('UserRating', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  user_id: { type: DataTypes.CHAR(36),   allowNull: false, unique: true, comment: 'One rating per user' },
  stars:   { type: DataTypes.TINYINT,    allowNull: false, validate: { min: 1, max: 5 }, comment: '1=Terrible … 5=Excellent' },

}, {
  tableName: 'user_ratings',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['stars'] },
  ],
});

module.exports = { UserRating };
