'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('user_subscriptions', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      user_id: {
        type:       Sequelize.CHAR(36), allowNull: false, unique: true,
        references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },
      // FK to plans is added in migration 006 after plans table is created
      plan_id: { type: Sequelize.CHAR(36), allowNull: false },

      // ── Subscription state ──────────────────────────────────────────────
      status: {
        type:         Sequelize.ENUM('active', 'cancelled', 'expired', 'trial'),
        allowNull:    false,
        defaultValue: 'active',
      },
      cancel_at_period_end: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },

      // ── Stripe ──────────────────────────────────────────────────────────
      stripe_customer_id:     { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },
      stripe_subscription_id: { type: Sequelize.STRING(100), allowNull: true, defaultValue: null },

      // ── Usage quota tracking ────────────────────────────────────────────
      docs_used_this_month: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      monthly_reset_date:   { type: Sequelize.DATE, allowNull: true, defaultValue: null },

      // ── Lifecycle dates ─────────────────────────────────────────────────
      started_at:   { type: Sequelize.DATE, allowNull: true, defaultValue: null },
      expires_at:   { type: Sequelize.DATE, allowNull: true, defaultValue: null },
      cancelled_at: { type: Sequelize.DATE, allowNull: true, defaultValue: null },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('user_subscriptions', ['status']);
    await queryInterface.addIndex('user_subscriptions', ['plan_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('user_subscriptions');
  },
};
