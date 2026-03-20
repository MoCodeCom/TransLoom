'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('plans', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      plan_key:       { type: Sequelize.STRING(50),  allowNull: false, unique: true },
      label:          { type: Sequelize.STRING(100), allowNull: false },
      price:          { type: Sequelize.DECIMAL(8, 2), allowNull: false, defaultValue: 0.00 },
      docs_per_month: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true, defaultValue: null,
                        comment: 'NULL = unlimited' },
      features:       { type: Sequelize.JSON, allowNull: true, defaultValue: null },
      is_active:      { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    // ── Seed default plans ────────────────────────────────────────────────
    const { v4: uuidv4 } = require('uuid');
    await queryInterface.bulkInsert('plans', [
      {
        id: uuidv4(), plan_key: 'free',      label: 'Free',
        price: 0.00,  docs_per_month: 1,
        features: JSON.stringify(['1 document/month', 'AI translation', 'Basic summary']),
        is_active: true, created_at: new Date(), updated_at: new Date(),
      },
      {
        id: uuidv4(), plan_key: 'starter',   label: 'Starter',
        price: 3.99,  docs_per_month: 10,
        features: JSON.stringify(['10 documents/month', 'AI translation', 'Full analysis', 'Key dates']),
        is_active: true, created_at: new Date(), updated_at: new Date(),
      },
      {
        id: uuidv4(), plan_key: 'basic',     label: 'Basic',
        price: 4.99,  docs_per_month: 25,
        features: JSON.stringify(['25 documents/month', 'AI translation', 'Full analysis', 'Key dates', 'Priority support']),
        is_active: true, created_at: new Date(), updated_at: new Date(),
      },
      {
        id: uuidv4(), plan_key: 'pro',       label: 'Pro',
        price: 9.99,  docs_per_month: 80,
        features: JSON.stringify(['80 documents/month', 'AI translation', 'Full analysis', 'Key dates', 'Priority support', 'Multi-language']),
        is_active: true, created_at: new Date(), updated_at: new Date(),
      },
      {
        id: uuidv4(), plan_key: 'family',    label: 'Family',
        price: 14.99, docs_per_month: 100,
        features: JSON.stringify(['100 documents/month', 'All Pro features', 'Up to 5 users']),
        is_active: true, created_at: new Date(), updated_at: new Date(),
      },
      {
        id: uuidv4(), plan_key: 'community', label: 'Community',
        price: 29.99, docs_per_month: null,
        features: JSON.stringify(['Unlimited documents', 'All Family features', 'Dedicated support', 'White-label option']),
        is_active: true, created_at: new Date(), updated_at: new Date(),
      },
    ]);

    // ── Add FK from user_subscriptions.plan_id → plans.id ─────────────────
    // (user_subscriptions was created before plans in migration 004,
    //  so we add the constraint here once plans exists)
    await queryInterface.addConstraint('user_subscriptions', {
      fields:     ['plan_id'],
      type:       'foreign key',
      name:       'fk_subscriptions_plan_id',
      references: { table: 'plans', field: 'id' },
      onDelete:   'RESTRICT',
      onUpdate:   'CASCADE',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeConstraint('user_subscriptions', 'fk_subscriptions_plan_id');
    await queryInterface.dropTable('plans');
  },
};
