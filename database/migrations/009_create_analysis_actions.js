'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('analysis_actions', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      analysis_id: {
        type:       Sequelize.CHAR(36), allowNull: false,
        references: { model: 'analyses', key: 'id' }, onDelete: 'CASCADE',
      },
      text:       { type: Sequelize.TEXT,  allowNull: false },
      priority:   {
        type:         Sequelize.ENUM('critical', 'high', 'medium', 'low'),
        allowNull:    false,
        defaultValue: 'medium',
      },
      sort_order: { type: Sequelize.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 0 },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('analysis_actions', ['analysis_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('analysis_actions');
  },
};
