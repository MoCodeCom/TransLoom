'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('promo_codes', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      code:    { type: Sequelize.STRING(50), allowNull: false, unique: true },
      plan_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'plans', key: 'id' }, onDelete: 'CASCADE',
      },
      duration_months: { type: Sequelize.TINYINT.UNSIGNED, allowNull: false, defaultValue: 1 },
      max_uses:        { type: Sequelize.INTEGER.UNSIGNED,  allowNull: true, defaultValue: null,
                         comment: 'NULL = unlimited' },
      uses_count:      { type: Sequelize.INTEGER.UNSIGNED,  allowNull: false, defaultValue: 0 },
      is_active:       { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      expires_at:      { type: Sequelize.DATE, allowNull: true, defaultValue: null },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('promo_codes', ['code']);
    await queryInterface.addIndex('promo_codes', ['is_active']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('promo_codes');
  },
};
