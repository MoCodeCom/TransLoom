'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('promo_code_redemptions', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      promo_code_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'promo_codes', key: 'id' }, onDelete: 'CASCADE',
      },
      user_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },
      redeemed_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    // One redemption per user per code
    await queryInterface.addIndex('promo_code_redemptions', ['user_id', 'promo_code_id'], { unique: true });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('promo_code_redemptions');
  },
};
