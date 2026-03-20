'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('otp_codes', {
      id: { type: Sequelize.CHAR(36), defaultValue: Sequelize.UUIDV4, primaryKey: true },

      phone:      { type: Sequelize.STRING(30),  allowNull: false },
      type:       {
        type:      Sequelize.ENUM('registration', 'password_reset'),
        allowNull: false,
        defaultValue: 'registration',
      },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      used:       { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },

      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
    });

    await queryInterface.addIndex('otp_codes', ['phone']);
    await queryInterface.addIndex('otp_codes', ['expires_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('otp_codes');
  },
};
