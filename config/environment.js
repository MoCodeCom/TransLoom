'use strict';

require('dotenv').config();

// ── Core variables – server cannot start without these ─────────────────────
const required = [
  'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
  'JWT_SECRET', 'JWT_EXPIRES_IN',
  'ANTHROPIC_API_KEY',
  'ENCRYPTION_KEY',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`[ENV] Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

// ── Optional variables – warn but don't crash ──────────────────────────────
const optional = [
  'DO_SPACES_KEY', 'DO_SPACES_SECRET', 'DO_SPACES_ENDPOINT', 'DO_SPACES_BUCKET',
  'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET',
  'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_VERIFY_SID',
  'EXPO_ACCESS_TOKEN',
];

const missingOptional = optional.filter(
  (key) => !process.env[key] || process.env[key].startsWith('your_')
);
if (missingOptional.length > 0) {
  console.warn(`[ENV] Optional variables not configured (some features disabled): ${missingOptional.join(', ')}`);
}

module.exports = {
  port: parseInt(process.env.PORT, 10) || 4020,
  nodeEnv: process.env.NODE_ENV || 'development',

  db: {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  spaces: {
    key: process.env.DO_SPACES_KEY,
    secret: process.env.DO_SPACES_SECRET,
    endpoint: process.env.DO_SPACES_ENDPOINT,
    bucket: process.env.DO_SPACES_BUCKET,
    region: process.env.DO_SPACES_REGION || 'nyc3',
  },

  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-opus-4-6',
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },

  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    verifySid: process.env.TWILIO_VERIFY_SID,
  },

  expo: {
    accessToken: process.env.EXPO_ACCESS_TOKEN,
  },

  encryption: {
    key: process.env.ENCRYPTION_KEY, // must be 32-byte hex string
  },
};
