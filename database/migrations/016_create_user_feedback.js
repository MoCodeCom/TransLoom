'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('user_feedback', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      user_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'users', key: 'id' }, onDelete: 'CASCADE',
      },
      comment: { type: Sequelize.TEXT, allowNull: false },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('user_feedback', ['user_id']);
    await queryInterface.addIndex('user_feedback', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('user_feedback');
  },
};
