'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type:         DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey:   true,
  },

  // ── Auth ───────────────────────────────────────────────────────────────
  firstname:     { type: DataTypes.STRING(100), allowNull: false },
  lastname:      { type: DataTypes.STRING(100), allowNull: false },
  name:          { type: DataTypes.STRING(255), allowNull: false },
  email:         { type: DataTypes.STRING(255), allowNull: false, unique: true, validate: { isEmail: true } },
  phone:         { type: DataTypes.STRING(30),  allowNull: false, unique: true },
  password_hash: { type: DataTypes.STRING(255), allowNull: true,  comment: 'bcrypt hashed' },
  role:          { type: DataTypes.ENUM('user', 'admin'), allowNull: false, defaultValue: 'user' },
  is_verified:   { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

  // ── App preferences ────────────────────────────────────────────────────
  language:        { type: DataTypes.STRING(5),   allowNull: false, defaultValue: 'en', comment: 'ISO 639-1: en|ar|ku|ur|fa|tr|bn|pl|ro' },
  expo_push_token: { type: DataTypes.STRING(255),  allowNull: true,  defaultValue: null },

  // ── Consents ───────────────────────────────────────────────────────────
  terms_accepted:    { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  privacy_accepted:  { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  marketing_consent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

}, {
  tableName:   'users',
  underscored: true,
  indexes: [
    { fields: ['role'] },
    { fields: ['language'] },
  ],
});

module.exports = { User };
