'use strict';

const { Sequelize } = require('sequelize');
const env = require('./environment');

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host:    env.db.host,
  port:    env.db.port,
  dialect: 'mysql',
  logging: false,
  pool: {
    max:     10,
    min:     0,
    acquire: 30000,
    idle:    10000,
  },
  define: {
    underscored: true,
    timestamps:  true,
  },
});

const connectDB = async () => {
  await sequelize.authenticate();
  console.log('[DB] Connection established.');

  // FORCE_SYNC=true  → drops & recreates all tables (use once to reset schema)
  // default          → creates new tables only; never alters existing ones
  //                    (alter:true was removed — it caused ER_TOO_MANY_KEYS by
  //                     adding duplicate indexes to `users` on every restart)
  const forceSync = process.env.FORCE_SYNC === 'true';
  if (forceSync) {
    console.warn('[DB] ⚠️  FORCE_SYNC=true — dropping and recreating all tables...');
  }

  await sequelize.sync({ force: forceSync });
  console.log('[DB] Models synced.');
};

module.exports = { sequelize, connectDB };
