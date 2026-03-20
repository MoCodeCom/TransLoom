'use strict';

/** @param {import('sequelize').QueryInterface} queryInterface */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      // ── Auth ───────────────────────────────────────────────────────────
      firstname:     { type: Sequelize.STRING(100), allowNull: false },
      lastname:      { type: Sequelize.STRING(100), allowNull: false },
      name:          { type: Sequelize.STRING(255), allowNull: false },
      email:         { type: Sequelize.STRING(255), allowNull: false, unique: true },
      phone:         { type: Sequelize.STRING(30),  allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: true },
      role:          { type: Sequelize.ENUM('user', 'admin'), allowNull: false, defaultValue: 'user' },
      is_verified:   { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },

      // ── App preferences ────────────────────────────────────────────────
      language:        { type: Sequelize.STRING(5),  allowNull: false, defaultValue: 'en' },
      expo_push_token: { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },

      // ── Personal info ──────────────────────────────────────────────────
      date_of_birth: { type: Sequelize.DATEONLY,    allowNull: true, defaultValue: null },
      occupation:    { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },
      gender:        { type: Sequelize.STRING(20),  allowNull: true, defaultValue: null },
      nationality:   { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },

      // ── Address ────────────────────────────────────────────────────────
      postcode:       { type: Sequelize.STRING(20),  allowNull: true, defaultValue: null },
      address_line_1: { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },
      address_line_2: { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },
      city:           { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },
      state:          { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },
      country:        { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },

      // ── Consents ───────────────────────────────────────────────────────
      terms_accepted:    { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      privacy_accepted:  { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      marketing_consent: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('users', ['role']);
    await queryInterface.addIndex('users', ['language']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
