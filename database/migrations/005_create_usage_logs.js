'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('usage_logs', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      user_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },
      action: {
        type:      Sequelize.ENUM(
          'login', 'register',
          'document_upload', 'analysis_request',
          'plan_change', 'promo_redeem'
        ),
        allowNull: false,
      },
      metadata:   { type: Sequelize.JSON,         allowNull: true, defaultValue: null },
      ip_address: { type: Sequelize.STRING(45),   allowNull: true, defaultValue: null },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('usage_logs', ['user_id']);
    await queryInterface.addIndex('usage_logs', ['action']);
    await queryInterface.addIndex('usage_logs', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('usage_logs');
  },
};
