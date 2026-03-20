'use strict';

const crypto = require('crypto');
const env = require('../config/environment');

const ALGORITHM = 'aes-256-gcm';
// Key must be a 64-char hex string (32 bytes)
const KEY = Buffer.from(env.encryption.key, 'hex');

/**
 * Encrypt a plaintext string using AES-256-GCM.
 * @param {string} plaintext
 * @returns {string}  iv:authTag:ciphertext  (all hex-encoded, colon-delimited)
 */
const encrypt = (plaintext) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
};

/**
 * Decrypt a value produced by `encrypt`.
 * @param {string} encryptedValue
 * @returns {string} plaintext
 */
const decrypt = (encryptedValue) => {
  const [ivHex, authTagHex, ciphertextHex] = encryptedValue.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const ciphertext = Buffer.from(ciphertextHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
};

module.exports = { encrypt, decrypt };
