'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('documents', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      user_id:       { type: Sequelize.CHAR(36), allowNull: false,
                       references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      original_name: { type: Sequelize.STRING(255), allowNull: false },
      mime_type:     { type: Sequelize.STRING(100), allowNull: false },
      file_size:     { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      file_path:     { type: Sequelize.STRING(500), allowNull: false, comment: 'Storage key / path' },
      image_uri:     { type: Sequelize.STRING(500), allowNull: true },

      // ── Processing state ────────────────────────────────────────────────
      status: {
        type:         Sequelize.ENUM('pending', 'processing', 'done', 'failed'),
        allowNull:    false,
        defaultValue: 'pending',
      },

      // ── Language ────────────────────────────────────────────────────────
      source_language: { type: Sequelize.STRING(10), allowNull: true, defaultValue: 'auto' },
      target_language: { type: Sequelize.STRING(10), allowNull: true, defaultValue: 'en'   },

      // ── Document classification ─────────────────────────────────────────
      document_type: {
        type: Sequelize.ENUM('HMRC', 'Council Tax', 'NHS', 'DWP', 'Universal Credit', 'Legal', 'Utilities', 'Other'),
        allowNull: true, defaultValue: null,
      },

      // ── Content ─────────────────────────────────────────────────────────
      extracted_text:  { type: Sequelize.TEXT('long'), allowNull: true, defaultValue: null },
      translated_text: { type: Sequelize.TEXT('long'), allowNull: true, defaultValue: null },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('documents', ['user_id']);
    await queryInterface.addIndex('documents', ['status']);
    await queryInterface.addIndex('documents', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('documents');
  },
};
