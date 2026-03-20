'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AnalysisKeyDate = sequelize.define('AnalysisKeyDate', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  analysis_id: { type: DataTypes.CHAR(36),    allowNull: false },
  label:       { type: DataTypes.STRING(255), allowNull: false, comment: 'e.g. "Filing Deadline"' },
  value:       { type: DataTypes.STRING(255), allowNull: false, comment: 'e.g. "31 January 2026"' },
  sort_order:  { type: DataTypes.TINYINT.UNSIGNED, allowNull: false, defaultValue: 0 },

}, {
  tableName: 'analysis_key_dates',
  underscored: true,
  updatedAt: false,
  indexes: [
    { fields: ['analysis_id'] },
  ],
});

module.exports = { AnalysisKeyDate };
