'use strict';

const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { s3Client } = require('../config/storage');
const env          = require('../config/environment');
const path         = require('path');
const crypto       = require('crypto');
const fs           = require('fs');

// ── Detect whether DO Spaces is properly configured ────────────────────────
// Falls back to local disk when keys are missing or still set to placeholder.
const isSpacesConfigured =
  env.spaces.key &&
  env.spaces.secret &&
  !env.spaces.key.startsWith('your_') &&
  !env.spaces.secret.startsWith('your_');

// Local uploads root: <project>/Bankend/uploads/
const LOCAL_UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// Ensure local uploads directory exists (no-op if already present)
if (!isSpacesConfigured) {
  fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
  console.info('[STORAGE] DigitalOcean Spaces not configured – using local disk storage.');
}

// ── Upload ─────────────────────────────────────────────────────────────────

/**
 * Upload a file buffer to DigitalOcean Spaces (production)
 * or to local disk (development / when Spaces is not configured).
 *
 * @param {Express.Multer.File} file
 * @param {string} userId
 * @returns {Promise<string>} storage key (relative path used as identifier)
 */
const upload = async (file, userId) => {
  const ext = path.extname(file.originalname);
  const key = `documents/${userId}/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

  if (isSpacesConfigured) {
    await s3Client.send(new PutObjectCommand({
      Bucket:      env.spaces.bucket,
      Key:         key,
      Body:        file.buffer,
      ContentType: file.mimetype,
      ACL:         'private',
    }));
  } else {
    // Local disk: create user sub-directory then write the file
    const localDir  = path.join(LOCAL_UPLOADS_DIR, 'documents', userId);
    const localFile = path.join(LOCAL_UPLOADS_DIR, key);
    fs.mkdirSync(localDir, { recursive: true });
    fs.writeFileSync(localFile, file.buffer);
  }

  return key;
};

// ── Remove ─────────────────────────────────────────────────────────────────

/**
 * Delete a file by its storage key.
 * @param {string} key
 */
const remove = async (key) => {
  if (isSpacesConfigured) {
    await s3Client.send(new DeleteObjectCommand({
      Bucket: env.spaces.bucket,
      Key:    key,
    }));
  } else {
    try {
      const localFile = path.join(LOCAL_UPLOADS_DIR, key);
      fs.unlinkSync(localFile);
    } catch (_) {
      // Ignore – file may have already been deleted
    }
  }
};

// ── Get public URL ─────────────────────────────────────────────────────────

/**
 * Build a URL for a stored file.
 * In local mode returns a localhost URL (requires the express static
 * middleware to be mounted at /uploads – handled in server.js).
 * @param {string} key
 * @returns {string}
 */
const getPublicUrl = (key) => {
  if (isSpacesConfigured) {
    return `https://${env.spaces.bucket}.${env.spaces.endpoint}/${key}`;
  }
  // Local dev: serve through express static
  const port = env.port || 4020;
  return `http://localhost:${port}/uploads/${key}`;
};

module.exports = { upload, remove, getPublicUrl, isSpacesConfigured };
