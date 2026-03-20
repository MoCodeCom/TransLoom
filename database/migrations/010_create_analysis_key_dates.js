'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('analysis_key_dates', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      analysis_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'analyses', key: 'id' }, onDelete: 'CASCADE',
      },
      label:      { type: Sequelize.STRING(255), allowNull: false },
      value:      { type: Sequelize.STRING(255), allowNull: false },
      sort_order: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 0 },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('analysis_key_dates', ['analysis_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('analysis_key_dates');
  },
};
