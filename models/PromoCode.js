'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PromoCode = sequelize.define('PromoCode', {
  id: {
    type: DataTypes.CHAR(36),
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },

  code:             { type: DataTypes.STRING(50),         allowNull: false, unique: true, comment: 'e.g. TRANSLOOM2026' },
  plan_id:          { type: DataTypes.CHAR(36),           allowNull: false, comment: 'Which plan it unlocks' },
  duration_months:  { type: DataTypes.TINYINT.UNSIGNED,   allowNull: true,  defaultValue: null, comment: 'NULL = permanent' },
  max_uses:         { type: DataTypes.SMALLINT.UNSIGNED,  allowNull: true,  defaultValue: null, comment: 'NULL = unlimited' },
  uses_count:       { type: DataTypes.SMALLINT.UNSIGNED,  allowNull: false, defaultValue: 0 },
  is_active:        { type: DataTypes.BOOLEAN,            allowNull: false, defaultValue: true },
  expires_at:       { type: DataTypes.DATE,               allowNull: true,  defaultValue: null },

}, {
  tableName: 'promo_codes',
  underscored: true,
  indexes: [
    { fields: ['plan_id'] },
    { fields: ['is_active'] },
    { fields: ['expires_at'] },
  ],
});

module.exports = { PromoCode };
