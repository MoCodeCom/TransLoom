'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('billing_history', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      user_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },
      subscription_id: {
        type:       Sequelize.CHAR(36), allowNull: true, defaultValue: null,
        references: { model: 'user_subscriptions', key: 'id' }, onDelete: 'SET NULL',
      },
      invoice_id: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      plan_label: { type: Sequelize.STRING(100), allowNull: false },
      amount:     { type: Sequelize.DECIMAL(8, 2), allowNull: false },
      currency:   { type: Sequelize.STRING(3),   allowNull: false, defaultValue: 'GBP' },
      status:     {
        type:         Sequelize.ENUM('paid', 'pending', 'refunded', 'failed'),
        allowNull:    false,
        defaultValue: 'pending',
      },
      paid_at: { type: Sequelize.DATE, allowNull: true, defaultValue: null },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('billing_history', ['user_id']);
    await queryInterface.addIndex('billing_history', ['paid_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('billing_history');
  },
};
