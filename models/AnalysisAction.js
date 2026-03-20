'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AnalysisAction = sequelize.define('AnalysisAction', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  analysis_id: { type: DataTypes.CHAR(36), allowNull: false },
  text:        { type: DataTypes.TEXT,     allowNull: false, comment: 'Action description' },
  priority: {
    type: DataTypes.ENUM('critical', 'high', 'medium', 'low'),
    allowNull: false,
    defaultValue: 'medium',
  },
  sort_order: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },

}, {
  tableName: 'analysis_actions',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['analysis_id'] },
    { fields: ['priority'] },
  ],
});

module.exports = { AnalysisAction };
