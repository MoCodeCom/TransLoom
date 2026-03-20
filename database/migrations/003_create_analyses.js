'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('analyses', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      document_id: {
        type:       Sequelize.CHAR(36), allowNull: false, unique: true,
        references: { model: 'documents', key: 'id' }, onDelete: 'CASCADE',
      },
      user_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },

      // ── Processing state ────────────────────────────────────────────────
      status: {
        type:         Sequelize.ENUM('pending', 'processing', 'done', 'failed'),
        allowNull:    false,
        defaultValue: 'pending',
      },

      // ── Claude AI output ────────────────────────────────────────────────
      ai_summary: { type: Sequelize.TEXT('long'), allowNull: true, defaultValue: null },
      insight:    { type: Sequelize.TEXT('long'), allowNull: true, defaultValue: null },

      // ── Contact info extracted by AI ────────────────────────────────────
      contact_name:    { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },
      contact_phone:   { type: Sequelize.STRING(50),  allowNull: true, defaultValue: null },
      contact_website: { type: Sequelize.STRING(255), allowNull: true, defaultValue: null },

      // ── AI usage tracking ───────────────────────────────────────────────
      input_tokens:  { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
      output_tokens: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
      model_used:    { type: Sequelize.STRING(80),       allowNull: true, defaultValue: null },

      // ── Error tracking ──────────────────────────────────────────────────
      error_message: { type: Sequelize.TEXT, allowNull: true, defaultValue: null },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('analyses', ['user_id']);
    await queryInterface.addIndex('analyses', ['status']);
    await queryInterface.addIndex('analyses', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('analyses');
  },
};
